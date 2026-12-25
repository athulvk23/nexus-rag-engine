import re
from typing import Dict, Any, List

class GraderAgent:
    def __init__(self):
        self.name = "Critic Grader"
        self.role = "Self-RAG Document Relevance Verification & Noise Filtration"

    def grade_documents(
        self,
        query: str,
        chunks: List[Dict[str, Any]],
        threshold: float = 0.50
    ) -> Dict[str, Any]:
        graded_chunks = []
        accepted_count = 0
        total_score = 0.0

        query_words = set(re.findall(r'\b[a-zA-Z0-9_\-\.]{3,}\b', query.lower()))

        for chunk in chunks:
            text = chunk.get("text", "")
            text_lower = text.lower()
            text_words = set(re.findall(r'\b[a-zA-Z0-9_\-\.]{3,}\b', text_lower))

            # Calculate word intersection ratio
            overlap = query_words.intersection(text_words)
            overlap_ratio = len(overlap) / max(1, len(query_words))

            # Combine with retriever score
            base_score = chunk.get("score", 0.0)
            dense_score = chunk.get("dense_score", 0.0)
            sparse_score = chunk.get("sparse_score", 0.0)

            # Heuristic relevance evaluation (CRAG / Self-RAG [IsRel])
            computed_relevance = (0.45 * base_score) + (0.35 * overlap_ratio) + (0.20 * dense_score)
            computed_relevance = min(1.0, max(0.0, computed_relevance))
            total_score += computed_relevance

            if computed_relevance >= threshold:
                grade = "ACCEPTED"
                token = "[IsRel:Yes]"
                rationale = f"Passage contains substantive conceptual and lexical overlap ({len(overlap)} key terms) with query intent."
                accepted_count += 1
            elif computed_relevance >= 0.30:
                grade = "PARTIALLY_RELEVANT"
                token = "[IsRel:Marginal]"
                rationale = "Passage provides secondary background context but lacks direct mechanistic answer."
            else:
                grade = "REJECTED"
                token = "[IsRel:No]"
                rationale = "Distractor noise detected; context falls below semantic grounding threshold."

            graded_chunk = dict(chunk)
            graded_chunk["relevance_score"] = round(computed_relevance, 4)
            graded_chunk["grade"] = grade
            graded_chunk["reflection_token"] = token
            graded_chunk["grader_rationale"] = rationale
            graded_chunks.append(graded_chunk)

        avg_quality = (total_score / len(chunks)) if chunks else 0.0
        accepted_ratio = (accepted_count / len(chunks)) if chunks else 0.0

        # CRAG decision threshold
        # If accepted_ratio < 0.4 or avg_quality < 0.40, trigger query reformulation
        needs_reformulation = (accepted_count == 0) or (avg_quality < 0.40) or (accepted_ratio < 0.34)

        if needs_reformulation:
            crag_action = "INCORRECT_OR_AMBIGUOUS -> TRIGGER_REFORMULATION"
        else:
            crag_action = "CORRECT -> PROCEED_TO_SYNTHESIS"

        return {
            "agent": self.name,
            "total_evaluated": len(chunks),
            "accepted_chunks": [c for c in graded_chunks if c["grade"] == "ACCEPTED"],
            "all_graded_chunks": graded_chunks,
            "acceptance_ratio": round(accepted_ratio, 2),
            "average_quality_score": round(avg_quality, 4),
            "crag_action": crag_action,
            "needs_reformulation": needs_reformulation
        }
