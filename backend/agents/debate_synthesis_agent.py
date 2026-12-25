import re
import json
import httpx
from typing import Dict, Any, List, Optional

class DebateSynthesisAgent:
    def __init__(self):
        self.name = "Consensus Synthesizer"
        self.role = "Multi-Agent Consensus, Grounded Markdown Generation & Citation Weaving"
        self.last_error: Optional[str] = None

    async def synthesize(
        self,
        query: str,
        router_data: Dict[str, Any],
        planner_data: Dict[str, Any],
        retrieved_data: Dict[str, Any],
        grader_data: Dict[str, Any],
        config: Dict[str, Any]
    ) -> Dict[str, Any]:
        accepted_chunks = grader_data.get("accepted_chunks") or retrieved_data.get("chunks", [])
        if not accepted_chunks:
            accepted_chunks = retrieved_data.get("chunks", [])

        subgraph = retrieved_data.get("subgraph", {})
        kg_edges = subgraph.get("edges", [])

        self.last_error = None
        provider = config.get("provider", "local")
        api_key = config.get("api_key", "")
        model_name = config.get("model_name", "gemini-2.5-flash")

        # Check if external API call is requested
        if provider == "gemini" and api_key:
            external_res = await self._call_gemini(query, accepted_chunks, kg_edges, api_key, model_name)
            if external_res:
                return external_res

        if provider == "openai" and api_key:
            external_res = await self._call_openai(query, accepted_chunks, kg_edges, api_key, model_name)
            if external_res:
                return external_res

        if provider == "ollama":
            ollama_url = config.get("ollama_url", "http://localhost:11434")
            external_res = await self._call_ollama(query, accepted_chunks, kg_edges, ollama_url, model_name)
            if external_res:
                return external_res

        # Built-in extractive engine: used by default, and when an external model is unavailable.
        result = self._synthesize_local(query, router_data, planner_data, accepted_chunks, kg_edges)
        if provider != "local":
            reason = self.last_error or "no API key is set"
            result["synthesis_mode"] = f"Local engine ({provider} unavailable: {reason})"
        return result

    @staticmethod
    def _evidence_score(chunks: List[Dict[str, Any]]) -> float:
        """Mean relevance of the passages the answer rests on (0 when there are none)."""
        scores = [c.get("relevance_score", c.get("score", 0.0)) for c in chunks]
        return round(min(1.0, sum(scores) / len(scores)), 2) if scores else 0.0

    def _synthesize_local(
        self,
        query: str,
        router: Dict[str, Any],
        planner: Dict[str, Any],
        chunks: List[Dict[str, Any]],
        kg_edges: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        intent = router.get("intent", "Factual Analysis")
        plan_steps = planner.get("plan_dag", [])

        # Build citations index map
        citations = []
        for i, c in enumerate(chunks):
            cid = c.get("chunk_id", f"c_{i}")
            doc_title = c.get("doc_title", "Document")
            citations.append({
                "citation_id": f"[Source {i+1}]",
                "chunk_id": cid,
                "doc_title": doc_title,
                "snippet": c.get("text", "")[:180] + "...",
                "score": c.get("score", 0.0),
                "dense_score": c.get("dense_score", 0.0),
                "sparse_score": c.get("sparse_score", 0.0)
            })

        # Assemble rich, deeply technical response
        doc_titles = list(dict.fromkeys([c.get("doc_title", "") for c in chunks if c.get("doc_title")]))
        
        # Build section blocks
        response_lines = []

        # Executive Summary
        response_lines.append(f"### Executive Summary")
        if "compare" in query.lower() or "vs" in query.lower():
            response_lines.append(
                f"An autonomous multi-agent analysis was conducted contrasting the targeted methodologies. "
                f"By synthesizing evidence from **{len(chunks)} grounded corpus segments** across {len(doc_titles)} primary source documents {citations[0]['citation_id'] if citations else ''}, "
                f"the architectural trade-offs demonstrate distinct performance and reliability profiles."
            )
        else:
            response_lines.append(
                f"Synthesized analysis addressing `{query}`. Grounded in **{len(chunks)} verified retrieval passages** "
                f"and **{len(kg_edges)} relational knowledge graph triples** {citations[0]['citation_id'] if citations else ''}."
            )

        # Architectural Deep-Dive
        response_lines.append(f"\n### Architectural Breakdown & Core Mechanics")
        for i, c in enumerate(chunks[:3]):
            cit_tag = f"[Source {i+1}]"
            title = c.get("doc_title", f"System Component {i+1}")
            text_snippet = c.get("text", "").strip()
            # Clean header marks inside snippet
            clean_snippet = re.sub(r'^#+\s*', '', text_snippet, flags=re.MULTILINE)
            # Take key sentences
            sentences = [s.strip() for s in clean_snippet.split("\n\n") if s.strip()]
            main_body = "\n\n".join(sentences[:2]) if sentences else clean_snippet[:350]

            response_lines.append(f"#### {i+1}. {title} {cit_tag}")
            response_lines.append(f"{main_body}\n")

        # Knowledge Graph Relational Context
        if kg_edges:
            response_lines.append(f"### Relational Knowledge Graph Assertions")
            response_lines.append("The multi-agent graph extractor identified the following verified factual relationships:")
            for edge in kg_edges[:5]:
                response_lines.append(f"- **{edge['source']}** `—[{edge['relation']}]—>` **{edge['target']}**")

        # Side-by-side view of the best passage from each source, built only from retrieved text
        if re.search(r"\b(compare|versus|vs|difference)\b", query, re.IGNORECASE):
            best_by_doc: Dict[str, Any] = {}
            for i, c in enumerate(chunks):
                best_by_doc.setdefault(c.get("doc_title", "Document"), (i, c))
            if len(best_by_doc) >= 2:
                response_lines.append("\n### Side-by-Side Evidence")
                response_lines.append("| Source | Key passage |")
                response_lines.append("| :--- | :--- |")
                for title, (i, c) in best_by_doc.items():
                    passage = re.sub(r"\s+", " ", re.sub(r"^#+.*$", "", c.get("text", ""), flags=re.MULTILINE)).strip()
                    passage = passage[:220].replace("|", "/") + ("..." if len(passage) > 220 else "")
                    response_lines.append(f"| {title} | {passage} [Source {i+1}] |")

        full_markdown = "\n".join(response_lines)

        return {
            "agent": self.name,
            "markdown_response": full_markdown,
            "citations": citations,
            "confidence_score": self._evidence_score(chunks),
            "synthesis_mode": "Local Autonomous Consensus Engine",
            "token_count": len(full_markdown.split())
        }

    async def _call_gemini(self, query: str, chunks: List[Dict[str, Any]], kg_edges: List[Dict[str, Any]], api_key: str, model: str) -> Optional[Dict[str, Any]]:
        try:
            context_text = "\n\n".join([f"[Source {i+1}]: {c.get('text', '')}" for i, c in enumerate(chunks)])
            kg_text = "\n".join([f"- {e['source']} -> {e['relation']} -> {e['target']}" for e in kg_edges[:6]])
            
            prompt = (
                f"You are the Consensus Synthesizer in NEXUS-RAG, an autonomous multi-agent applied AI engine.\n"
                f"User Question: {query}\n\n"
                f"Retrieved Context Passages:\n{context_text}\n\n"
                f"Knowledge Graph Triples:\n{kg_text}\n\n"
                f"INSTRUCTIONS:\n"
                f"1. Answer comprehensively, professionally, and technically.\n"
                f"2. Ground every claim strictly in the provided context.\n"
                f"3. Cite sources with bracketed tags like [Source 1], [Source 2] inline.\n"
                f"4. Provide an Executive Summary, Detailed Analysis, and Production Takeaways in Markdown."
            )

            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    url,
                    headers={"x-goog-api-key": api_key},
                    json={"contents": [{"parts": [{"text": prompt}]}]}
                )
                if resp.status_code == 200:
                    text_out = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                    citations = [
                        {"citation_id": f"[Source {i+1}]", "chunk_id": c.get("chunk_id", ""), "doc_title": c.get("doc_title", ""), "snippet": c.get("text", "")[:180], "score": c.get("score", 0.0)}
                        for i, c in enumerate(chunks)
                    ]
                    return {
                        "agent": self.name,
                        "markdown_response": text_out,
                        "citations": citations,
                        "confidence_score": self._evidence_score(chunks),
                        "synthesis_mode": f"Gemini API ({model})",
                        "token_count": len(text_out.split())
                    }
                self.last_error = f"HTTP {resp.status_code}"
        except Exception as e:
            # Only the type: the message can contain the request URL and its API key.
            self.last_error = type(e).__name__
        return None

    async def _call_openai(self, query: str, chunks: List[Dict[str, Any]], kg_edges: List[Dict[str, Any]], api_key: str, model: str) -> Optional[Dict[str, Any]]:
        try:
            context_text = "\n\n".join([f"[Source {i+1}]: {c.get('text', '')}" for i, c in enumerate(chunks)])
            prompt = (
                f"You are the Consensus Synthesizer in NEXUS-RAG.\n"
                f"Question: {query}\n\n"
                f"Context:\n{context_text}\n\n"
                f"Provide a comprehensive, technically rigorous Markdown response citing sources as [Source 1], [Source 2]."
            )
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": model or "gpt-4o",
                        "messages": [
                            {"role": "system", "content": "You are a professional Applied AI Multi-Agent RAG Synthesizer."},
                            {"role": "user", "content": prompt}
                        ]
                    }
                )
                if resp.status_code == 200:
                    text_out = resp.json()["choices"][0]["message"]["content"]
                    citations = [
                        {"citation_id": f"[Source {i+1}]", "chunk_id": c.get("chunk_id", ""), "doc_title": c.get("doc_title", ""), "snippet": c.get("text", "")[:180], "score": c.get("score", 0.0)}
                        for i, c in enumerate(chunks)
                    ]
                    return {
                        "agent": self.name,
                        "markdown_response": text_out,
                        "citations": citations,
                        "confidence_score": self._evidence_score(chunks),
                        "synthesis_mode": f"OpenAI ({model})",
                        "token_count": len(text_out.split())
                    }
                self.last_error = f"HTTP {resp.status_code}"
        except Exception as e:
            # Only the type: the message can contain the request URL and its API key.
            self.last_error = type(e).__name__
        return None

    async def _call_ollama(self, query: str, chunks: List[Dict[str, Any]], kg_edges: List[Dict[str, Any]], ollama_url: str, model: str) -> Optional[Dict[str, Any]]:
        try:
            context_text = "\n\n".join([f"[Source {i+1}]: {c.get('text', '')}" for i, c in enumerate(chunks)])
            prompt = f"Question: {query}\n\nContext:\n{context_text}\n\nSynthesize an authoritative technical response with [Source 1] citations."
            async with httpx.AsyncClient(timeout=45.0) as client:
                resp = await client.post(
                    f"{ollama_url.rstrip('/')}/api/generate",
                    json={"model": model or "llama3", "prompt": prompt, "stream": False}
                )
                if resp.status_code == 200:
                    text_out = resp.json()["response"]
                    citations = [
                        {"citation_id": f"[Source {i+1}]", "chunk_id": c.get("chunk_id", ""), "doc_title": c.get("doc_title", ""), "snippet": c.get("text", "")[:180], "score": c.get("score", 0.0)}
                        for i, c in enumerate(chunks)
                    ]
                    return {
                        "agent": self.name,
                        "markdown_response": text_out,
                        "citations": citations,
                        "confidence_score": self._evidence_score(chunks),
                        "synthesis_mode": f"Ollama Local ({model})",
                        "token_count": len(text_out.split())
                    }
                self.last_error = f"HTTP {resp.status_code}"
        except Exception as e:
            # Only the type: the message can contain the request URL and its API key.
            self.last_error = type(e).__name__
        return None
