import re
from typing import Dict, Any, List

class PlannerAgent:
    def __init__(self):
        self.name = "Strategist Planner"
        self.role = "Dynamic Query Decomposition & Dependency DAG Formulation"

    def formulate_plan(self, query: str, router_profile: Dict[str, Any]) -> Dict[str, Any]:
        entities = router_profile.get("detected_entities", [])
        intent = router_profile.get("intent", "Factual Retrieval")
        query_lower = query.lower()

        sub_queries: List[Dict[str, Any]] = []

        if "compare" in query_lower or "vs" in query_lower or "difference" in query_lower:
            # E.g. Compare Self-RAG vs Corrective RAG
            if len(entities) >= 2:
                e1, e2 = entities[0], entities[1]
                sub_queries.append({
                    "id": "sub_1",
                    "query": f"Core architecture, reflection tokens, and mechanics of {e1}",
                    "focus_entity": e1,
                    "target": f"Detailed specifications of {e1}",
                    "dependencies": []
                })
                sub_queries.append({
                    "id": "sub_2",
                    "query": f"Core architecture, confidence thresholds, and mechanics of {e2}",
                    "focus_entity": e2,
                    "target": f"Detailed specifications of {e2}",
                    "dependencies": []
                })
                sub_queries.append({
                    "id": "sub_3",
                    "query": f"Comparative evaluation, trade-offs, and synthesis between {e1} and {e2}",
                    "focus_entity": f"{e1} vs {e2}",
                    "target": "Architectural trade-off synthesis",
                    "dependencies": ["sub_1", "sub_2"]
                })
            else:
                # Split along vs or compare
                parts = re.split(r'\b(?:vs|versus|compare|and)\b', query, flags=re.IGNORECASE)
                parts = [p.strip() for p in parts if len(p.strip()) > 3]
                if len(parts) >= 2:
                    sub_queries.append({
                        "id": "sub_1",
                        "query": parts[0],
                        "focus_entity": parts[0][:20],
                        "target": "First dimension breakdown",
                        "dependencies": []
                    })
                    sub_queries.append({
                        "id": "sub_2",
                        "query": parts[1],
                        "focus_entity": parts[1][:20],
                        "target": "Second dimension breakdown",
                        "dependencies": []
                    })
                    sub_queries.append({
                        "id": "sub_3",
                        "query": f"Comparative synthesis of {parts[0]} and {parts[1]}",
                        "focus_entity": "Comparative Synthesis",
                        "target": "Trade-offs and synergy",
                        "dependencies": ["sub_1", "sub_2"]
                    })
        elif "how" in query_lower or "architecture" in query_lower or len(entities) >= 2:
            # Multi-hop technical breakdown
            primary_entity = entities[0] if entities else "System Architecture"
            sub_queries.append({
                "id": "sub_1",
                "query": f"Underlying principles, data structures, and core mechanics of {primary_entity}",
                "focus_entity": primary_entity,
                "target": "Foundational mechanics",
                "dependencies": []
            })
            sub_queries.append({
                "id": "sub_2",
                "query": f"Inter-component interactions, state transitions, and integration with {query}",
                "focus_entity": primary_entity,
                "target": "Operational workflows",
                "dependencies": ["sub_1"]
            })
            sub_queries.append({
                "id": "sub_3",
                "query": f"Production trade-offs, performance implications, and failure mode mitigation",
                "focus_entity": "Production Engineering",
                "target": "Production synthesis",
                "dependencies": ["sub_2"]
            })
        else:
            # Single-focus deep dive
            sub_queries.append({
                "id": "sub_1",
                "query": query,
                "focus_entity": entities[0] if entities else "Query Topic",
                "target": "Comprehensive factual retrieval & verification",
                "dependencies": []
            })

        return {
            "agent": self.name,
            "original_query": query,
            "total_sub_queries": len(sub_queries),
            "execution_mode": "Parallel Fetch + Sequential Consensus" if len(sub_queries) > 1 else "Direct Single-Pass",
            "plan_dag": sub_queries
        }
