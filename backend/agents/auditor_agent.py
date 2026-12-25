import re
from typing import Dict, Any, List

class AuditorAgent:
    def __init__(self):
        self.name = "Auditor Sentinel"
        self.role = "Faithfulness Auditing, Grounding Verification & Hallucination Mitigation"

    def audit(
        self,
        query: str,
        response_text: str,
        context_chunks: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        if not response_text:
            return {
                "agent": self.name,
                "faithfulness_score": 0.0,
                "context_precision": 0.0,
                "answer_relevance": 0.0,
                "hallucination_index": 1.0,
                "risk_level": "High",
                "claim_breakdown": [],
                "audit_verdict": "REJECTED_EMPTY"
            }

        # 1. Break response into atomic claims (sentences / assertions)
        raw_sentences = re.split(r'(?<=[.!?])\s+', response_text)
        claims = [
            s.strip() for s in raw_sentences
            if len(s.strip()) > 20 and not s.strip().startswith("#") and not s.strip().startswith("```")
        ]

        if not claims:
            claims = [response_text[:150]]

        # Aggregate all context text
        all_context_text = " ".join([c.get("text", "") for c in context_chunks]).lower()

        claim_breakdown = []
        grounded_claims = 0

        for claim in claims:
            # Extract key informative words from claim
            words = set(re.findall(r'\b[a-zA-Z0-9_\-\.]{4,}\b', claim.lower()))
            if not words:
                continue

            matches = [w for w in words if w in all_context_text]
            grounding_ratio = len(matches) / len(words)

            # Find best matching chunk
            best_chunk_id = "N/A"
            best_chunk_score = 0.0
            for c in context_chunks:
                c_text = c.get("text", "").lower()
                c_matches = sum(1 for w in words if w in c_text)
                c_ratio = c_matches / len(words)
                if c_ratio > best_chunk_score:
                    best_chunk_score = c_ratio
                    best_chunk_id = c.get("chunk_id", "Unknown")

            if grounding_ratio >= 0.55 or best_chunk_score >= 0.50:
                status = "GROUNDED"
                grounded_claims += 1
            elif grounding_ratio >= 0.35:
                status = "PARTIALLY_GROUNDED"
                grounded_claims += 0.5
            else:
                status = "UNGROUNDED_FLAGGED"

            claim_breakdown.append({
                "claim": claim[:140] + ("..." if len(claim) > 140 else ""),
                "status": status,
                "grounding_confidence": round(grounding_ratio, 2),
                "supporting_chunk": best_chunk_id
            })

        # Calculate RAG Triad scores
        faithfulness = round((grounded_claims / max(1, len(claims))), 4)
        
        # Context Precision based on chunks score
        chunk_scores = [c.get("score", 0.5) for c in context_chunks]
        context_precision = round((sum(chunk_scores) / max(1, len(chunk_scores))), 4)

        # Answer relevance based on query keywords appearing in response
        query_keywords = set(re.findall(r'\b[a-zA-Z0-9_\-\.]{3,}\b', query.lower()))
        response_lower = response_text.lower()
        q_hits = sum(1 for k in query_keywords if k in response_lower)
        answer_relevance = round(min(1.0, max(0.4, (q_hits / max(1, len(query_keywords))) + 0.2)), 4)

        hallucination_index = round(max(0.0, 1.0 - faithfulness), 4)

        if hallucination_index <= 0.08:
            risk_level = "Minimal"
        elif hallucination_index <= 0.18:
            risk_level = "Low"
        elif hallucination_index <= 0.30:
            risk_level = "Moderate"
        else:
            risk_level = "High"

        verdict = "VERIFIED_HIGH_CONFIDENCE" if risk_level in ["Minimal", "Low"] else "VERIFIED_WITH_CAUTION"

        return {
            "agent": self.name,
            "faithfulness_score": round(faithfulness * 100, 1),
            "context_precision": round(context_precision * 100, 1),
            "answer_relevance": round(answer_relevance * 100, 1),
            "hallucination_index": round(hallucination_index * 100, 1),
            "risk_level": risk_level,
            "verdict": verdict,
            "claims_evaluated": len(claims),
            "grounded_ratio": f"{int(grounded_claims)} / {len(claims)} claims verified",
            "claim_breakdown": claim_breakdown[:6] # Top claims for inspection
        }
