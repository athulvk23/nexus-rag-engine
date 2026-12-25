import math
import re
import numpy as np
from typing import List, Dict, Optional, Union
import httpx

class DenseEmbedder:
    def __init__(self, dim: int = 192):
        self.dim = dim
        self._cache: Dict[str, np.ndarray] = {}
        # Pre-seeded random projection matrix for consistent dimensionality reduction
        rng = np.random.RandomState(42)
        # Create a stable projection matrix from large hash bucket space (2048) to target dim
        self.projection_matrix = rng.randn(2048, self.dim).astype(np.float32)
        # Gram-Schmidt or QR decomposition for orthonormal projection
        q, _ = np.linalg.qr(self.projection_matrix)
        self.projection_matrix = q[:, :self.dim]

    def _tokenize(self, text: str) -> List[str]:
        text = text.lower()
        # Extract alphanumeric words and 2-4 character n-grams for typo & morphological tolerance
        words = re.findall(r'\b[a-z0-9_]{2,}\b', text)
        tokens = list(words)
        # Add character tri-grams for critical terms
        for w in words:
            if len(w) >= 4:
                for i in range(len(w) - 2):
                    tokens.append(f"#{w[i:i+3]}")
        return tokens

    def _hash_token(self, token: str) -> int:
        h = 5381
        for char in token:
            h = ((h << 5) + h) + ord(char)
        return abs(h) % 2048

    def embed_text_local(self, text: str) -> np.ndarray:
        if text in self._cache:
            return self._cache[text]

        tokens = self._tokenize(text)
        if not tokens:
            vec = np.zeros(self.dim, dtype=np.float32)
            self._cache[text] = vec
            return vec

        # Bag-of-words count in 2048 hash bins
        bow = np.zeros(2048, dtype=np.float32)
        for t in tokens:
            idx = self._hash_token(t)
            # Log-frequency weighting
            bow[idx] += 1.0

        # Sublinear term frequency scaling
        bow = np.log1p(bow)

        # Dense projection into latent semantic space
        dense_vec = np.dot(bow, self.projection_matrix)

        # L2 Normalization
        norm = np.linalg.norm(dense_vec)
        if norm > 1e-9:
            dense_vec = dense_vec / norm
        else:
            dense_vec = np.zeros(self.dim, dtype=np.float32)

        self._cache[text] = dense_vec
        return dense_vec

    def embed_batch_local(self, texts: List[str]) -> np.ndarray:
        return np.array([self.embed_text_local(t) for t in texts], dtype=np.float32)

    async def embed_text(
        self,
        text: str,
        provider: str = "local",
        api_key: Optional[str] = None
    ) -> np.ndarray:
        if provider == "openai" and api_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        "https://api.openai.com/v1/embeddings",
                        headers={"Authorization": f"Bearer {api_key}"},
                        json={"input": text, "model": "text-embedding-3-small"}
                    )
                    if resp.status_code == 200:
                        vec = np.array(resp.json()["data"][0]["embedding"], dtype=np.float32)
                        norm = np.linalg.norm(vec)
                        return vec / norm if norm > 0 else vec
            except Exception:
                pass

        if provider == "gemini" and api_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key={api_key}"
                    resp = await client.post(
                        url,
                        json={"model": "models/text-embedding-004", "content": {"parts": [{"text": text}]}}
                    )
                    if resp.status_code == 200:
                        vec = np.array(resp.json()["embedding"]["values"], dtype=np.float32)
                        norm = np.linalg.norm(vec)
                        return vec / norm if norm > 0 else vec
            except Exception:
                pass

        return self.embed_text_local(text)

    @staticmethod
    def cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
        norm_a = np.linalg.norm(vec_a)
        norm_b = np.linalg.norm(vec_b)
        if norm_a < 1e-9 or norm_b < 1e-9:
            return 0.0
        return float(np.dot(vec_a, vec_b) / (norm_a * norm_b))
