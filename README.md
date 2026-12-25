# NEXUS-RAG: Autonomous Multi-Agent RAG Engine (Applied AI)

A multi-agent Retrieval-Augmented Generation (RAG) engine that answers questions from your own documents, cites its sources and checks its own answer. NEXUS-RAG features dynamic Directed Acyclic Graph (DAG) state machine orchestration, hybrid search (Dense cosine + Okapi BM25 + Reciprocal Rank Fusion), Knowledge Graph entity extraction, Self-RAG reflection tokens, Corrective RAG (CRAG) fallback loops, and RAG Triad hallucination auditing.

---

## What it is for

Language models can sound sure while being wrong. NEXUS-RAG answers only from the documents you give it, shows which passage supports each claim, and scores how well the answer is grounded. It is a learning and demonstration project for how modern RAG systems work, and it runs offline with no API key.

## Screenshots

**Asking a question and watching each agent work**

![Asking a question and watching each agent work](docs/screenshots/nexus-rag-1-query.png)

**Cited answer with its grounding check**

![Cited answer with its grounding check](docs/screenshots/nexus-rag-2-answer-check.png)

**Knowledge graph**

![Knowledge graph](docs/screenshots/nexus-rag-3-graph-rag.png)

**Document manager**

![Document manager](docs/screenshots/nexus-rag-4-knowledge-base.png)

**Engine settings**

![Engine settings](docs/screenshots/nexus-rag-5-engine-config.png)

All names and figures in the screenshots are made up.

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

### 1. Install
You need Python 3.11+ and Node.js 20+.
```bash
pip install -r requirements.txt
cd frontend && npm install && npm run build && cd ..
```

### 2. Launch the Engine
Open a terminal in `nexus-rag-engine` and run:
```bash
run_engine.bat
```
Or manually with:
```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
Open your browser at **`http://localhost:8000`**.

### 3. Development Mode
To run with live hot reloading:
- Backend: `python -m uvicorn backend.main:app --reload --port 8000`
- Frontend: `cd frontend && npm run dev` (runs on `http://localhost:5173`)

### 4. Tests
```bash
pip install -r requirements-dev.txt
python -m pytest
```

## How to use it

1. Type a question, or pick one of the scenarios, and press **Execute RAG**.
2. Watch the agents run, then read the answer. Each `[Source n]` links to its passage.
3. Check the audit panel for faithfulness, precision, relevance and hallucination risk.
4. Open **Knowledge Base** to add your own PDF, Markdown, TXT, CSV or JSON files.
5. Open **Engine Config** to change search settings or choose Gemini, OpenAI or Ollama.

## AI used

**Inside the app:** the built-in local engine by default; Google Gemini, OpenAI or a local Ollama model if you choose one.

**To build it:** [Claude Code](https://claude.com/claude-code) with Claude Opus 5.6 was used to review and fix the engine and interface, close security gaps, write the tests and prepare this documentation.

## Notes
- The built-in local engine is extractive: it ranks, quotes and cites passages. Choose Gemini, OpenAI or Ollama in Settings for generated prose.
- Documents and settings live in memory and reset when the server restarts.
- The server binds to `127.0.0.1` and has no login. Do not expose it to the internet as is.
