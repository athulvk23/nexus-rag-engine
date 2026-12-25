import re
from typing import Dict, Any, List

class RouterAgent:
    def __init__(self):
        self.name = "Sentinel Router"
        self.role = "Query Intent Classification & Retrieval Path Arbitration"

    def analyze_query(self, query: str) -> Dict[str, Any]:
        query_clean = query.strip()
        query_lower = query_clean.lower()

        # Detect intent type
        is_comparative = any(w in query_lower for w in ["compare", "vs", "versus", "difference", "trade-off", "tradeoff", "better"])
        is_multihop = any(w in query_lower for w in ["how do", "why does", "explain how", "architecture", "orchestrat", "relationship", "connect"])
        is_graph_centric = any(w in query_lower for w in ["graph", "triples", "entity", "nodes", "relationship", "subgraph", "kg"])
        is_evaluation = any(w in query_lower for w in ["evaluat", "metric", "triad", "hallucinat", "faithfulness", "grounded"])

        # Determine complexity score (1-5)
        words = query_clean.split()
        word_count = len(words)
        complexity = 1
        if word_count > 7:
            complexity += 1
        if is_comparative or is_multihop:
            complexity += 2
        if is_graph_centric or is_evaluation:
            complexity += 1
        complexity = min(5, complexity)

        # Strategy selection
        if is_comparative or (is_multihop and complexity >= 4):
            strategy = "decomposed_multi_hop"
            retrieval_mode = "Graph-Augmented Hybrid RRF"
        elif is_graph_centric:
            strategy = "graph_augmented_hybrid"
            retrieval_mode = "Knowledge Graph + Dense Vector"
        elif word_count <= 4 and not is_comparative:
            strategy = "direct_hybrid"
            retrieval_mode = "Fast Hybrid (BM25 + Dense)"
        else:
            strategy = "adaptive_hybrid"
            retrieval_mode = "Adaptive Self-RAG Hybrid"

        # Extract primary technical entities
        detected_entities = []
        known_concepts = [
            "Self-RAG", "Corrective RAG", "CRAG", "HNSW", "BM25", "Reciprocal Rank Fusion",
            "RRF", "Knowledge Graph", "Graph RAG", "RAG Triad", "Hallucination",
            "Faithfulness", "Autonomous Agents", "DAG", "State Graph", "Memory Hierarchy",
            "HyDE", "Speculative Orchestration", "Chunking", "Vector Store"
        ]
        for c in known_concepts:
            if re.search(r'\b' + re.escape(c) + r'\b', query, re.IGNORECASE):
                detected_entities.append(c)

        return {
            "agent": self.name,
            "query": query_clean,
            "intent": "Comparative Analysis" if is_comparative else ("Multi-Hop Synthesis" if is_multihop else ("Safety & Evaluation" if is_evaluation else "Factual Retrieval")),
            "complexity": complexity,
            "strategy": strategy,
            "retrieval_mode": retrieval_mode,
            "detected_entities": detected_entities,
            "requires_decomposition": (strategy == "decomposed_multi_hop"),
            "confidence": 0.94 if detected_entities else 0.82
        }
