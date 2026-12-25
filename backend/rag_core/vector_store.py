import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from .document_processor import DocumentChunk
from .embeddings import DenseEmbedder
from .bm25 import BM25Index

class VectorStore:
    def __init__(self, embedder: Optional[DenseEmbedder] = None):
        self.embedder = embedder or DenseEmbedder(dim=192)
        self.chunks: Dict[str, DocumentChunk] = {}
        self.chunk_ids: List[str] = []
        self.embeddings_matrix: Optional[np.ndarray] = None
        self.bm25 = BM25Index()

    def add_chunks(self, new_chunks: List[DocumentChunk]):
        if not new_chunks:
            return

        for chunk in new_chunks:
            self.chunks[chunk.chunk_id] = chunk

        self.chunk_ids = list(self.chunks.keys())
        all_texts = [self.chunks[cid].text for cid in self.chunk_ids]

        # 1. Update Dense Embeddings
        self.embeddings_matrix = self.embedder.embed_batch_local(all_texts)

        # 2. Update BM25 Index
        self.bm25.fit(self.chunk_ids, all_texts)

    def remove_document(self, doc_id: str) -> int:
        """Drop a document's chunks and rebuild the indexes. Returns how many were removed."""
        kept = [c for c in self.chunks.values() if c.doc_id != doc_id]
        removed = len(self.chunks) - len(kept)
        if removed:
            self.chunks = {}
            self.chunk_ids = []
            self.embeddings_matrix = None
            self.bm25 = BM25Index()
            self.add_chunks(kept)
        return removed

    def hybrid_search(
        self,
        query: str,
        query_embedding: Optional[np.ndarray] = None,
        top_k: int = 5,
        alpha: float = 0.65, # 0.0 = pure sparse BM25, 1.0 = pure dense vector
        min_score: float = 0.05
    ) -> List[Dict[str, Any]]:
        if not self.chunk_ids or self.embeddings_matrix is None:
            return []

        # 1. Compute Dense Scores
        if query_embedding is None:
            query_embedding = self.embedder.embed_text_local(query)

        # Vectorized cosine similarity: dot product of normalized vectors
        q_norm = np.linalg.norm(query_embedding)
        if q_norm > 1e-9:
            q_normed = query_embedding / q_norm
            dense_scores = np.dot(self.embeddings_matrix, q_normed)
            # Map [-1, 1] to [0, 1]
            dense_scores = (dense_scores + 1.0) / 2.0
        else:
            dense_scores = np.zeros(len(self.chunk_ids), dtype=np.float32)

        # Rank by dense score
        dense_ranks = {cid: rank for rank, cid in enumerate(
            [self.chunk_ids[i] for i in np.argsort(-dense_scores)]
        )}

        # 2. Compute BM25 Scores
        bm25_results = self.bm25.score(query)
        bm25_score_map = {cid: score for cid, score in bm25_results}
        bm25_ranks = {cid: rank for rank, (cid, _) in enumerate(bm25_results)}

        # 3. Reciprocal Rank Fusion (RRF) & Weighted Score Combination
        k_rrf = 60
        fused_results = []

        for idx, cid in enumerate(self.chunk_ids):
            d_score = float(dense_scores[idx])
            s_score = float(bm25_score_map.get(cid, 0.0))

            d_rank = dense_ranks.get(cid, 9999)
            s_rank = bm25_ranks.get(cid, 9999)

            # RRF Score
            rrf_score = (alpha / (k_rrf + d_rank + 1)) + ((1.0 - alpha) / (k_rrf + s_rank + 1))
            # Blended Linear Score
            blended_score = (alpha * d_score) + ((1.0 - alpha) * s_score)

            # Combined confidence metric
            combined_metric = (0.6 * blended_score) + (0.4 * (rrf_score * 30.0))

            if combined_metric >= min_score or d_score >= min_score:
                chunk = self.chunks[cid]
                fused_results.append({
                    "chunk_id": cid,
                    "doc_id": chunk.doc_id,
                    "doc_title": chunk.doc_title,
                    "text": chunk.text,
                    "index": chunk.index,
                    "metadata": chunk.metadata,
                    "dense_score": round(d_score, 4),
                    "sparse_score": round(s_score, 4),
                    "rrf_score": round(rrf_score, 5),
                    "score": round(float(combined_metric), 4)
                })

        # Sort by combined score descending
        fused_results.sort(key=lambda x: x["score"], reverse=True)
        return fused_results[:top_k]

    def get_stats(self) -> Dict[str, Any]:
        unique_docs = len(set(c.doc_id for c in self.chunks.values()))
        total_tokens = sum(c.token_count for c in self.chunks.values())
        return {
            "total_chunks": len(self.chunks),
            "total_documents": unique_docs,
            "total_tokens": total_tokens,
            "vector_dimension": self.embedder.dim,
            "index_type": "Exact cosine Dense + Okapi BM25 Sparse"
        }
