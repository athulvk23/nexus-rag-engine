import re
import hashlib
from typing import List, Dict, Any, Optional

class DocumentChunk:
    def __init__(
        self,
        chunk_id: str,
        doc_id: str,
        doc_title: str,
        text: str,
        index: int,
        metadata: Optional[Dict[str, Any]] = None
    ):
        self.chunk_id = chunk_id
        self.doc_id = doc_id
        self.doc_title = doc_title
        self.text = text
        self.index = index
        self.metadata = metadata or {}
        self.token_count = len(text.split())
        self.char_count = len(text)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "chunk_id": self.chunk_id,
            "doc_id": self.doc_id,
            "doc_title": self.doc_title,
            "text": self.text,
            "index": self.index,
            "metadata": self.metadata,
            "token_count": self.token_count,
            "char_count": self.char_count
        }

class DocumentProcessor:
    @staticmethod
    def clean_text(text: str) -> str:
        # Normalize whitespace and clean unprintable chars
        text = re.sub(r'\r\n|\r', '\n', text)
        text = re.sub(r'[ \t]+', ' ', text)
        text = re.sub(r'\n{3,}', '\n\n', text)
        return text.strip()

    @staticmethod
    def chunk_fixed_size(
        text: str,
        chunk_size: int = 500,
        chunk_overlap: int = 80,
        doc_id: str = "doc",
        doc_title: str = "Document"
    ) -> List[DocumentChunk]:
        text = DocumentProcessor.clean_text(text)
        if not text:
            return []

        chunks: List[DocumentChunk] = []
        words = text.split()
        if not words:
            return []

        # Convert chunk_size from approximate characters to words (approx 5 chars/word)
        word_chunk_size = max(20, chunk_size // 5)
        word_overlap = max(5, chunk_overlap // 5)
        step = max(1, word_chunk_size - word_overlap)

        idx = 0
        for i in range(0, len(words), step):
            chunk_words = words[i : i + word_chunk_size]
            chunk_text = " ".join(chunk_words)
            if not chunk_text.strip():
                continue
            chunk_hash = hashlib.md5(f"{doc_id}_{idx}_{chunk_text[:30]}".encode()).hexdigest()[:8]
            chunk_id = f"{doc_id}_c{idx}_{chunk_hash}"
            chunks.append(
                DocumentChunk(
                    chunk_id=chunk_id,
                    doc_id=doc_id,
                    doc_title=doc_title,
                    text=chunk_text,
                    index=idx,
                    metadata={"strategy": "fixed_overlap", "start_word": i, "end_word": i + len(chunk_words)}
                )
            )
            idx += 1
            if i + word_chunk_size >= len(words):
                break

        return chunks

    @staticmethod
    def chunk_by_paragraphs(
        text: str,
        max_chunk_chars: int = 800,
        min_chunk_chars: int = 150,
        doc_id: str = "doc",
        doc_title: str = "Document"
    ) -> List[DocumentChunk]:
        text = DocumentProcessor.clean_text(text)
        if not text:
            return []

        raw_paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
        chunks: List[DocumentChunk] = []
        current_chunk: List[str] = []
        current_len = 0
        idx = 0

        for p in raw_paragraphs:
            p_len = len(p)
            if current_len + p_len > max_chunk_chars and current_len >= min_chunk_chars:
                chunk_text = "\n\n".join(current_chunk)
                chunk_hash = hashlib.md5(f"{doc_id}_{idx}_{chunk_text[:30]}".encode()).hexdigest()[:8]
                chunks.append(
                    DocumentChunk(
                        chunk_id=f"{doc_id}_c{idx}_{chunk_hash}",
                        doc_id=doc_id,
                        doc_title=doc_title,
                        text=chunk_text,
                        index=idx,
                        metadata={"strategy": "paragraph_semantic", "para_count": len(current_chunk)}
                    )
                )
                idx += 1
                current_chunk = [p]
                current_len = p_len
            else:
                current_chunk.append(p)
                current_len += p_len + 2

        if current_chunk:
            chunk_text = "\n\n".join(current_chunk)
            chunk_hash = hashlib.md5(f"{doc_id}_{idx}_{chunk_text[:30]}".encode()).hexdigest()[:8]
            chunks.append(
                DocumentChunk(
                    chunk_id=f"{doc_id}_c{idx}_{chunk_hash}",
                    doc_id=doc_id,
                    doc_title=doc_title,
                    text=chunk_text,
                    index=idx,
                    metadata={"strategy": "paragraph_semantic", "para_count": len(current_chunk)}
                )
            )

        return chunks

    @staticmethod
    def extract_text_from_pdf(pdf_bytes: bytes) -> str:
        try:
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(pdf_bytes))
            pages = []
            for i, page in enumerate(reader.pages):
                page_text = page.extract_text()
                if page_text:
                    pages.append(f"--- Page {i+1} ---\n{page_text}")
            return "\n\n".join(pages)
        except Exception as e:
            raise ValueError(f"Could not read this PDF: {e}") from e
