import re
from typing import Dict, Any, List

class ReformulationAgent:
    def __init__(self):
        self.name = "Adaptive Reformulator"
        self.role = "HyDE Query Generation & Semantic Expansion Loop"

    def reformulate(self, query: str, detected_entities: List[str]) -> Dict[str, Any]:
        # 1. Clean query of conversational stop-phrases
        clean_q = re.sub(
            r'\b(?:what is|how do i|tell me about|explain|describe|give me|can you|show me)\b',
            '',
            query,
            flags=re.IGNORECASE
        ).strip()

        # 2. Extract technical terms
        tokens = re.findall(r'\b[a-zA-Z0-9_\-\.]{3,}\b', clean_q)
        
        # 3. Generate HyDE (Hypothetical Document Embedding) Passage
        entity_str = ", ".join(detected_entities) if detected_entities else "applied AI and retrieval systems"
        hyde_passage = (
            f"In modern multi-agent RAG architectures and applied AI engineering, {clean_q} "
            f"is characterized by specialized state graph routing, vector embeddings, and reflection tokens. "
            f"Specifically regarding {entity_str}, the mechanism leverages reciprocal rank fusion, "
            f"knowledge graph extraction, and strict hallucination mitigation to maintain high faithfulness."
        )

        # 4. Generate Keyword Expanded Query
        domain_synonyms = {
            "rag": "retrieval augmented generation dense vector sparse bm25",
            "agent": "autonomous state graph multi-agent orchestrator dag",
            "eval": "ragas rag triad faithfulness groundedness precision",
            "search": "hnsw vector similarity cosine bm25 rrf",
            "graph": "knowledge graph triples subgraph relations entities",
            "latency": "ttft streaming chunking speculative execution"
        }
        expanded_keywords = list(tokens)
        for key, exp in domain_synonyms.items():
            if any(key in t.lower() for t in tokens):
                expanded_keywords.extend(exp.split())

        expanded_query_str = " ".join(list(dict.fromkeys(expanded_keywords)))

        return {
            "agent": self.name,
            "original_query": query,
            "hyde_passage": hyde_passage,
            "expanded_query": expanded_query_str,
            "targeted_query": f"{clean_q} architecture principles mechanics",
            "strategy": "Dual HyDE + Lexical Domain Expansion",
            "rationale": "Secondary retrieval augmented with hypothetical document geometry to maximize cosine similarity and recall."
        }
