import hashlib
import os
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .rag_core.embeddings import DenseEmbedder
from .rag_core.document_processor import DocumentProcessor
from .rag_core.vector_store import VectorStore
from .rag_core.knowledge_graph import KnowledgeGraph
from .data.sample_corpus import SAMPLE_DOCUMENTS, INITIAL_KG_TRIPLES
from .orchestrator import AgenticRAGOrchestrator

app = FastAPI(
    title="NEXUS-RAG: Autonomous Multi-Agent RAG Engine",
    description="Production-grade Applied AI Multi-Agent RAG Engine with DAG Orchestration, Self-Correction & Graph RAG",
    version="2.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Core Services
embedder = DenseEmbedder(dim=192)
vector_store = VectorStore(embedder)
knowledge_graph = KnowledgeGraph()

# Bootstrap Knowledge Graph
for src, rel, tgt in INITIAL_KG_TRIPLES:
    knowledge_graph.add_node(src, src, "Entity")
    knowledge_graph.add_node(tgt, tgt, "Concept")
    knowledge_graph.add_edge(src, tgt, rel)

# Bootstrap Corpus
initial_chunks = []
for doc in SAMPLE_DOCUMENTS:
    chunks = DocumentProcessor.chunk_by_paragraphs(
        text=doc["content"],
        max_chunk_chars=700,
        min_chunk_chars=120,
        doc_id=doc["id"],
        doc_title=doc["title"]
    )
    initial_chunks.extend(chunks)
    for c in chunks:
        knowledge_graph.extract_triples_heuristic(c.text, c.chunk_id)

vector_store.add_chunks(initial_chunks)

# Initialize Orchestrator
orchestrator = AgenticRAGOrchestrator(vector_store, knowledge_graph)

# Global Runtime Configuration
runtime_config: Dict[str, Any] = {
    "provider": "local", # "local", "gemini", "openai", "ollama"
    "api_key": "",
    "model_name": "gemini-2.5-flash",
    "ollama_url": "http://localhost:11434",
    "top_k": 5,
    "alpha": 0.65, # Hybrid search weight (Dense vs Sparse)
    "relevance_threshold": 0.45,
    "chunk_size": 600,
    "chunk_overlap": 100,
    "chunking_strategy": "paragraph_semantic"
}

class QueryRequest(BaseModel):
    query: str
    top_k: Optional[int] = None
    alpha: Optional[float] = None
    relevance_threshold: Optional[float] = None
    provider: Optional[str] = None
    api_key: Optional[str] = None
    model_name: Optional[str] = None

class ConfigUpdateRequest(BaseModel):
    provider: Optional[str] = None
    api_key: Optional[str] = None
    model_name: Optional[str] = None
    ollama_url: Optional[str] = None
    top_k: Optional[int] = None
    alpha: Optional[float] = None
    relevance_threshold: Optional[float] = None
    chunk_size: Optional[int] = None
    chunk_overlap: Optional[int] = None
    chunking_strategy: Optional[str] = None

@app.get("/api/status")
def get_status():
    stats = vector_store.get_stats()
    kg_dict = knowledge_graph.to_dict()
    return {
        "status": "online",
        "engine": "NEXUS-RAG Autonomous Multi-Agent",
        "vector_stats": stats,
        "kg_stats": {
            "total_nodes": kg_dict["total_nodes"],
            "total_edges": kg_dict["total_edges"]
        },
        "config": {k: (v if k != "api_key" else ("***" if v else "")) for k, v in runtime_config.items()}
    }

@app.get("/api/config")
def get_config():
    return {k: (v if k != "api_key" else ("***" if v else "")) for k, v in runtime_config.items()}

@app.post("/api/config")
def update_config(req: ConfigUpdateRequest):
    req_dict = req.model_dump(exclude_unset=True)
    for k, v in req_dict.items():
        if v is not None:
            runtime_config[k] = v
    return {"message": "Configuration updated successfully", "current_config": {k: (v if k != "api_key" else ("***" if v else "")) for k, v in runtime_config.items()}}

@app.post("/api/query/stream")
async def stream_query(req: QueryRequest):
    cfg = dict(runtime_config)
    if req.top_k is not None:
        cfg["top_k"] = req.top_k
    if req.alpha is not None:
        cfg["alpha"] = req.alpha
    if req.relevance_threshold is not None:
        cfg["relevance_threshold"] = req.relevance_threshold
    if req.provider is not None:
        cfg["provider"] = req.provider
    if req.api_key is not None:
        cfg["api_key"] = req.api_key
    if req.model_name is not None:
        cfg["model_name"] = req.model_name

    return StreamingResponse(
        orchestrator.stream_query_execution(req.query, cfg),
        media_type="text/event-stream"
    )

@app.post("/api/query")
async def execute_query(req: QueryRequest):
    cfg = dict(runtime_config)
    if req.top_k is not None:
        cfg["top_k"] = req.top_k
    if req.alpha is not None:
        cfg["alpha"] = req.alpha
    if req.relevance_threshold is not None:
        cfg["relevance_threshold"] = req.relevance_threshold
    if req.provider is not None:
        cfg["provider"] = req.provider
    if req.api_key is not None:
        cfg["api_key"] = req.api_key
    if req.model_name is not None:
        cfg["model_name"] = req.model_name

    res = await orchestrator.execute_query(req.query, cfg)
    return res

@app.get("/api/documents")
def list_documents():
    docs_map: Dict[str, Dict[str, Any]] = {}
    for cid, chunk in vector_store.chunks.items():
        did = chunk.doc_id
        if did not in docs_map:
            docs_map[did] = {
                "doc_id": did,
                "doc_title": chunk.doc_title,
                "chunk_count": 0,
                "total_tokens": 0,
                "chunks": []
            }
        docs_map[did]["chunk_count"] += 1
        docs_map[did]["total_tokens"] += chunk.token_count
        docs_map[did]["chunks"].append({
            "chunk_id": cid,
            "index": chunk.index,
            "token_count": chunk.token_count,
            "snippet": chunk.text[:140] + "..."
        })
    return {"documents": list(docs_map.values()), "total_documents": len(docs_map)}

@app.post("/api/upload")
async def upload_document(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    strategy: Optional[str] = Form("paragraph_semantic")
):
    try:
        content_bytes = await file.read()
        filename = file.filename or "uploaded_doc.txt"
        doc_title = title or filename.rsplit(".", 1)[0]
        # hash() is salted per process, so use a stable digest: re-uploading replaces the document.
        doc_id = f"doc_{hashlib.sha256(filename.encode()).hexdigest()[:10]}"

        if filename.lower().endswith(".pdf"):
            text = DocumentProcessor.extract_text_from_pdf(content_bytes)
        else:
            text = content_bytes.decode("utf-8", errors="replace")

        if strategy == "fixed_overlap":
            chunks = DocumentProcessor.chunk_fixed_size(
                text=text,
                chunk_size=runtime_config.get("chunk_size", 500),
                chunk_overlap=runtime_config.get("chunk_overlap", 80),
                doc_id=doc_id,
                doc_title=doc_title
            )
        else:
            chunks = DocumentProcessor.chunk_by_paragraphs(
                text=text,
                max_chunk_chars=runtime_config.get("chunk_size", 700),
                doc_id=doc_id,
                doc_title=doc_title
            )

        if not chunks:
            raise HTTPException(status_code=400, detail="Could not extract any chunks from file.")

        vector_store.remove_document(doc_id)
        vector_store.add_chunks(chunks)

        # Extract knowledge triples from new document
        for c in chunks:
            knowledge_graph.extract_triples_heuristic(c.text, c.chunk_id)

        return {
            "message": "Document successfully ingested and indexed",
            "doc_id": doc_id,
            "doc_title": doc_title,
            "chunks_created": len(chunks),
            "total_corpus_chunks": len(vector_store.chunks)
        }
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload error: {str(e)}")

@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str):
    removed = vector_store.remove_document(doc_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"message": "Document removed", "doc_id": doc_id, "chunks_removed": removed}

@app.get("/api/knowledge-graph")
def get_knowledge_graph():
    return knowledge_graph.to_dict()

@app.get("/api/sample-queries")
def get_sample_queries():
    return [
        {
            "id": "q1",
            "title": "Self-RAG vs Corrective RAG (CRAG)",
            "query": "Compare Self-RAG reflection tokens with Corrective RAG (CRAG) confidence evaluation and fallback actions.",
            "category": "Architectural Comparison",
            "tag": "Multi-Hop & Grader"
        },
        {
            "id": "q2",
            "title": "Hybrid Search: HNSW + BM25 + RRF",
            "query": "How does Reciprocal Rank Fusion (RRF) combine dense vector HNSW index rankings with Okapi BM25 lexical scores?",
            "category": "Search Engineering",
            "tag": "Hybrid RRF"
        },
        {
            "id": "q3",
            "title": "Autonomous Agent Memory Hierarchy & DAGs",
            "query": "Explain the three-tier memory hierarchy in autonomous agents and how state graphs handle routing and tool reflection.",
            "category": "Agentic Systems",
            "tag": "DAG State Machine"
        },
        {
            "id": "q4",
            "title": "RAG Triad & Hallucination Auditing",
            "query": "What are the three pillars of the RAG Triad and how does an auditor agent detect ungrounded hallucinations?",
            "category": "Evaluation & Safety",
            "tag": "Faithfulness Audit"
        },
        {
            "id": "q5",
            "title": "Graph RAG Subgraph Extraction",
            "query": "How does Graph RAG construct entity-relation triples and extract subgraphs for global multi-hop context?",
            "category": "Knowledge Graphs",
            "tag": "Entity Triples"
        },
        {
            "id": "q6",
            "title": "Low-Latency Speculative Orchestration",
            "query": "What chunking trade-offs and parallel orchestration strategies optimize time-to-first-token in applied AI RAG pipelines?",
            "category": "Production Engineering",
            "tag": "Low-Latency TTFT"
        }
    ]

# Serve Frontend static build if it exists
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = os.path.realpath(os.path.join(frontend_dist, full_path))
        inside_dist = file_path.startswith(os.path.realpath(frontend_dist) + os.sep)
        if inside_dist and os.path.isfile(file_path):
            return FileResponse(file_path)
        index_file = os.path.join(frontend_dist, "index.html")
        if os.path.isfile(index_file):
            return FileResponse(index_file)
        return {"message": "NEXUS-RAG Backend Running. Build frontend to view UI."}
