import time
import json
import asyncio
from typing import Dict, Any, List, Optional, AsyncGenerator

from .rag_core.vector_store import VectorStore
from .rag_core.knowledge_graph import KnowledgeGraph
from .agents.router_agent import RouterAgent
from .agents.planner_agent import PlannerAgent
from .agents.retriever_agent import RetrieverAgent
from .agents.grader_agent import GraderAgent
from .agents.reformulation_agent import ReformulationAgent
from .agents.debate_synthesis_agent import DebateSynthesisAgent
from .agents.auditor_agent import AuditorAgent

class AgenticRAGOrchestrator:
    def __init__(self, vector_store: VectorStore, knowledge_graph: KnowledgeGraph):
        self.vector_store = vector_store
        self.knowledge_graph = knowledge_graph

        self.router = RouterAgent()
        self.planner = PlannerAgent()
        self.retriever = RetrieverAgent(vector_store, knowledge_graph)
        self.grader = GraderAgent()
        self.reformulator = ReformulationAgent()
        self.synthesizer = DebateSynthesisAgent()
        self.auditor = AuditorAgent()

        self.execution_history: List[Dict[str, Any]] = []

    async def stream_query_execution(
        self,
        query: str,
        config: Optional[Dict[str, Any]] = None
    ) -> AsyncGenerator[str, None]:
        config = config or {}
        top_k = config.get("top_k", 5)
        alpha = config.get("alpha", 0.65)
        relevance_threshold = config.get("relevance_threshold", 0.45)

        start_time = time.time()
        telemetry = {
            "query": query,
            "steps": [],
            "total_tokens": 0,
            "agent_latencies": {},
            "state": "INITIALIZING"
        }

        def format_sse(event_name: str, payload: Dict[str, Any]) -> str:
            return f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"

        # -------------------------------------------------------------
        # STEP 1: ROUTER AGENT
        # -------------------------------------------------------------
        telemetry["state"] = "ROUTING"
        yield format_sse("state_transition", {"state": "ROUTING", "active_agent": self.router.name})
        yield format_sse("agent_thought", {
            "agent": self.router.name,
            "thought": f"Analyzing query semantics, intent taxonomy, and entity structures for: '{query}'..."
        })
        t0 = time.time()
        await asyncio.sleep(0.12) # Simulating slight async dispatch
        router_res = self.router.analyze_query(query)
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.router.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.router.name,
            "data": router_res,
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # STEP 2: PLANNER AGENT
        # -------------------------------------------------------------
        telemetry["state"] = "PLANNING"
        yield format_sse("state_transition", {"state": "PLANNING", "active_agent": self.planner.name})
        yield format_sse("agent_thought", {
            "agent": self.planner.name,
            "thought": f"Constructing execution DAG. Strategy selected: '{router_res['strategy']}'. Evaluating multi-hop sub-queries..."
        })
        t0 = time.time()
        await asyncio.sleep(0.15)
        planner_res = self.planner.formulate_plan(query, router_res)
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.planner.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.planner.name,
            "data": planner_res,
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # STEP 3: HYBRID RETRIEVAL AGENT
        # -------------------------------------------------------------
        telemetry["state"] = "RETRIEVING"
        yield format_sse("state_transition", {"state": "RETRIEVING", "active_agent": self.retriever.name})
        yield format_sse("agent_thought", {
            "agent": self.retriever.name,
            "thought": f"Executing Hybrid Retrieval across {self.vector_store.get_stats()['total_chunks']} chunks. Blending Dense Cosine + Okapi BM25 (alpha={alpha}) and extracting Knowledge Graph subgraphs..."
        })
        t0 = time.time()
        await asyncio.sleep(0.18)
        retrieved_res = self.retriever.retrieve(
            query=query,
            sub_queries=planner_res.get("plan_dag"),
            top_k=top_k,
            alpha=alpha,
            entities=router_res.get("detected_entities")
        )
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.retriever.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.retriever.name,
            "data": {
                "candidate_count": retrieved_res["total_candidates"],
                "chunks_retrieved": len(retrieved_res["chunks"]),
                "entities_grounded": retrieved_res["entities_grounded"],
                "subgraph_nodes": len(retrieved_res["subgraph"]["nodes"]),
                "subgraph_edges": len(retrieved_res["subgraph"]["edges"]),
                "chunks": retrieved_res["chunks"],
                "subgraph": retrieved_res["subgraph"]
            },
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # STEP 4: CRITIC GRADER AGENT (Self-RAG / CRAG)
        # -------------------------------------------------------------
        telemetry["state"] = "GRADING"
        yield format_sse("state_transition", {"state": "GRADING", "active_agent": self.grader.name})
        yield format_sse("agent_thought", {
            "agent": self.grader.name,
            "thought": f"Evaluating relevance tokens [IsRel] and noise ratios against acceptance threshold ({relevance_threshold})..."
        })
        t0 = time.time()
        await asyncio.sleep(0.15)
        grader_res = self.grader.grade_documents(
            query=query,
            chunks=retrieved_res["chunks"],
            threshold=relevance_threshold
        )
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.grader.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.grader.name,
            "data": {
                "acceptance_ratio": grader_res["acceptance_ratio"],
                "average_quality_score": grader_res["average_quality_score"],
                "crag_action": grader_res["crag_action"],
                "needs_reformulation": grader_res["needs_reformulation"],
                "accepted_count": len(grader_res["accepted_chunks"])
            },
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # CONDITIONAL STEP 5: ADAPTIVE REFORMULATION LOOP
        # -------------------------------------------------------------
        reformulation_applied = False
        if grader_res.get("needs_reformulation", False):
            telemetry["state"] = "REFORMULATING"
            yield format_sse("state_transition", {"state": "REFORMULATING", "active_agent": self.reformulator.name})
            yield format_sse("agent_thought", {
                "agent": self.reformulator.name,
                "thought": "Document relevance below acceptance threshold. Generating Hypothetical Document Embedding (HyDE) and semantic keyword expansion..."
            })
            t0 = time.time()
            await asyncio.sleep(0.2)
            ref_res = self.reformulator.reformulate(query, router_res.get("detected_entities", []))
            latency = round((time.time() - t0) * 1000, 1)
            telemetry["agent_latencies"][self.reformulator.name] = latency
            reformulation_applied = True
            yield format_sse("agent_complete", {
                "agent": self.reformulator.name,
                "data": ref_res,
                "latency_ms": latency
            })

            # Execute Corrective Secondary Retrieval
            yield format_sse("agent_thought", {
                "agent": self.retriever.name,
                "thought": f"Executing corrective retrieval pass using HyDE passage and expanded keywords..."
            })
            corr_retrieval = self.retriever.retrieve(
                query=ref_res["targeted_query"],
                top_k=top_k,
                alpha=alpha,
                entities=router_res.get("detected_entities")
            )
            # Re-grade secondary chunks
            grader_res = self.grader.grade_documents(
                query=query,
                chunks=corr_retrieval["chunks"],
                threshold=0.35 # slightly permissive on fallback
            )
            retrieved_res = corr_retrieval

        # -------------------------------------------------------------
        # STEP 6: CONSENSUS SYNTHESIS AGENT
        # -------------------------------------------------------------
        telemetry["state"] = "SYNTHESIZING"
        yield format_sse("state_transition", {"state": "SYNTHESIZING", "active_agent": self.synthesizer.name})
        yield format_sse("agent_thought", {
            "agent": self.synthesizer.name,
            "thought": "Synthesizing multi-perspective consensus. Weaving grounded Markdown, comparative dimensions, and citation references..."
        })
        t0 = time.time()
        synth_res = await self.synthesizer.synthesize(
            query=query,
            router_data=router_res,
            planner_data=planner_res,
            retrieved_data=retrieved_res,
            grader_data=grader_res,
            config=config
        )
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.synthesizer.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.synthesizer.name,
            "data": {
                "confidence_score": synth_res["confidence_score"],
                "synthesis_mode": synth_res["synthesis_mode"],
                "citations_count": len(synth_res["citations"]),
                "token_count": synth_res["token_count"]
            },
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # STEP 7: AUDITOR SENTINEL AGENT (RAG Triad & Hallucinations)
        # -------------------------------------------------------------
        telemetry["state"] = "AUDITING"
        yield format_sse("state_transition", {"state": "AUDITING", "active_agent": self.auditor.name})
        yield format_sse("agent_thought", {
            "agent": self.auditor.name,
            "thought": "Auditing synthesized assertions. Decomposing into atomic claims, checking grounding against retrieved context, and measuring RAG Triad..."
        })
        t0 = time.time()
        await asyncio.sleep(0.15)
        audit_res = self.auditor.audit(
            query=query,
            response_text=synth_res["markdown_response"],
            context_chunks=retrieved_res["chunks"]
        )
        latency = round((time.time() - t0) * 1000, 1)
        telemetry["agent_latencies"][self.auditor.name] = latency
        yield format_sse("agent_complete", {
            "agent": self.auditor.name,
            "data": audit_res,
            "latency_ms": latency
        })

        # -------------------------------------------------------------
        # FINAL WRAP-UP & TELEMETRY
        # -------------------------------------------------------------
        total_time_ms = round((time.time() - start_time) * 1000, 1)
        telemetry["state"] = "COMPLETED"
        telemetry["total_latency_ms"] = total_time_ms
        telemetry["total_tokens"] = synth_res.get("token_count", 0) + 120

        final_payload = {
            "query": query,
            "response": synth_res["markdown_response"],
            "citations": synth_res["citations"],
            "rag_triad": {
                "faithfulness": audit_res["faithfulness_score"],
                "context_precision": audit_res["context_precision"],
                "answer_relevance": audit_res["answer_relevance"],
                "hallucination_index": audit_res["hallucination_index"],
                "risk_level": audit_res["risk_level"],
                "verdict": audit_res["verdict"]
            },
            "router": router_res,
            "planner": planner_res,
            "grader": {
                "acceptance_ratio": grader_res["acceptance_ratio"],
                "average_quality_score": grader_res["average_quality_score"],
                "crag_action": grader_res["crag_action"]
            },
            "reformulation_applied": reformulation_applied,
            "knowledge_graph": retrieved_res["subgraph"],
            "retrieved_chunks": retrieved_res["chunks"],
            "claim_breakdown": audit_res["claim_breakdown"],
            "telemetry": {
                "total_latency_ms": total_time_ms,
                "latencies_by_agent": telemetry["agent_latencies"],
                "total_tokens": telemetry["total_tokens"],
                "engine_mode": synth_res["synthesis_mode"]
            }
        }

        self.execution_history.append({
            "timestamp": time.time(),
            "query": query,
            "total_latency_ms": total_time_ms,
            "faithfulness": audit_res["faithfulness_score"],
            "risk_level": audit_res["risk_level"]
        })

        yield format_sse("final_result", final_payload)

    async def execute_query(self, query: str, config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        last_result = None
        async for chunk in self.stream_query_execution(query, config):
            if chunk.startswith("event: final_result"):
                # Parse out JSON from data line
                lines = chunk.split("\n")
                for line in lines:
                    if line.startswith("data: "):
                        last_result = json.loads(line[6:])
        return last_result or {}
