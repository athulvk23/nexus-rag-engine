# NEXUS-RAG: Autonomous Multi-Agent RAG Engine (Applied AI)

An enterprise-grade, autonomous multi-agent Retrieval-Augmented Generation (RAG) engine built for production Applied AI workloads. NEXUS-RAG features dynamic Directed Acyclic Graph (DAG) state machine orchestration, hybrid search (Dense cosine + Okapi BM25 + Reciprocal Rank Fusion), Knowledge Graph entity extraction, Self-RAG reflection tokens, Corrective RAG (CRAG) fallback loops, and RAG Triad hallucination auditing.

---

## Architecture Overview

```
                      +-----------------------------+
                      |         User Query          |
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |   Agent 1: Sentinel Router  |
                      |   (Intent & Classification) |
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      | Agent 2: Strategist Planner |
                      |    (DAG Query Decomposition)|
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |  Agent 3: Hybrid Retriever  |
                      | Dense + BM25 + Graph RAG RRF|
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |    Agent 4: Critic Grader   |
                      |   (Self-RAG [IsRel] CRAG)   |
                      +--------------+--------------+
                                     |
               +---------------------+---------------------+
               | Relevance < Threshold                     | Relevance >= Threshold
               v                                           v
+-------------------------------+             +-----------------------------+
| Agent 5: Adaptive Reformulator|             | Agent 6: Consensus Synth    |
| (HyDE + Keyword Disambiguate) |             | (Multi-Agent Grounded Cit.) |
+---------------+---------------+             +--------------+--------------+
                |                                            |
                +-----> (Secondary Retrieval Loop) --------->+
                                                             |
                                                             v
                                              +-----------------------------+
                                              |   Agent 7: Auditor Sentinel |
                                              |   (RAG Triad & Hallucinations)
                                              +--------------+--------------+
                                                             |
                                                             v
                                              +-----------------------------+
                                              | Final Answer with Footnotes |
                                              |   & RAG Triad Trust Score   |
                                              +-----------------------------+
```

---

## Key Applied AI Innovations

### 1. 7-Agent Directed Acyclic Swarm
- **Agent 1: Sentinel Router**: Classifies query complexity, extracts domain entities, and determines whether fast hybrid retrieval, graph-augmented retrieval, or multi-hop decomposition is required.
- **Agent 2: Strategist Planner**: Decomposes multi-faceted questions into atomic sub-queries with dependency tracking.
- **Agent 3: Hybrid Retrieval Engine**: Blends vector embeddings with Okapi BM25 lexical matching using Reciprocal Rank Fusion ($k=60$) alongside relational Knowledge Graph traversal.
- **Agent 4: Critic Grader (Self-RAG & CRAG)**: Inspects retrieved passages, tags each with `[IsRel:Yes]` or `[IsRel:No]`, filters out distractors, and flags retrieval deficiencies.
- **Agent 5: Adaptive Reformulator (Self-Correction Loop)**: Generates Hypothetical Document Embeddings (HyDE) and semantic synonyms to trigger secondary corrective retrieval when initial passages fall below threshold.
- **Agent 6: Consensus Synthesizer**: Produces technically exhaustive responses with inline bracketed citations `[Source 1]`, `[Source 2]` referencing exact chunks.
- **Agent 7: Auditor Sentinel (RAG Triad)**: Evaluates the synthesized claims against retrieved passages, calculating Faithfulness, Context Precision, Answer Relevance, and Hallucination Risk.

### 2. Dual-Engine Intelligence
- **Built-in Local Autonomous Neural Engine**: Works 100% offline out-of-the-box with zero API keys required, using vectorized projections, Okapi BM25, and multi-perspective consensus.
- **Frontier LLM Support**: Instant plug-and-play toggle in Settings for Google Gemini (Gemini 2.5 / Gemini 3), OpenAI (GPT-4o), or local Ollama instances.

### 3. Knowledge Graph Engine (Graph RAG)
- Extracts named entities, categories, and relation triples `(Subject, Relation, Object)`.
- Interactive SVG canvas with zoom, pan, and real-time entity inspection.

### 4. Enterprise Document Ingestion
- Upload PDF, Markdown, TXT, CSV, or JSON documents.
- Supports Semantic Paragraph Chunking and Fixed Window with Overlap.
- Live chunk inspector and token counter.

---

## Quick Start

### 1. Launch the Engine
Open a terminal in `nexus-rag-engine` and run:
```bash
run_engine.bat
```
Or manually with:
```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
Open your browser at **`http://localhost:8000`**.

### 2. Development Mode
To run with live hot reloading:
- Backend: `python -m uvicorn backend.main:app --reload --port 8000`
- Frontend: `cd frontend && npm run dev` (runs on `http://localhost:5173`)

### 3. Tests
```bash
pip install -r requirements-dev.txt
python -m pytest
```

## Notes
- The built-in local engine is extractive: it ranks, quotes and cites passages. Choose Gemini, OpenAI or Ollama in Settings for generated prose.
- Documents and settings live in memory and reset when the server restarts.
- The server binds to `127.0.0.1` and has no login. Do not expose it to the internet as is.
