from typing import List, Dict, Any

SAMPLE_DOCUMENTS: List[Dict[str, Any]] = [
    {
        "id": "doc_agent_arch",
        "title": "Autonomous Agent Architectures: State Graphs, Memory Banks, and Tool Reflection",
        "category": "Agentic Systems",
        "content": """
# Autonomous Agent Architectures: State Graphs, Memory Banks, and Tool Reflection

Modern Applied AI systems have transitioned from monolithic single-prompt LLM wrappers to autonomous multi-agent state machines. In an agentic framework, individual agents specialize in specific functional roles: routing, planning, retrieval, grading, verification, and synthesis.

## 1. Directed Acyclic Graphs (DAGs) and State Machines
Unlike naive linear chains, stateful multi-agent architectures operate as Directed Acyclic Graphs (DAGs) or cyclic stategraphs with conditional branching. A central State object holds execution history, token budgets, scratchpads, and intermediate artifacts. Conditional router nodes evaluate execution state to dynamically transition control:
- If a retrieved document chunk fails relevance criteria, the system branches into an adaptive query reformulation node rather than progressing to synthesis.
- If an auditor agent detects an ungrounded hallucination, the stategraph routes back to the synthesizer with explicit negative constraints.

## 2. Memory Tiering and Working Context
Autonomous agents utilize a three-tier memory hierarchy:
1. Working Memory: Immediate context window containing current sub-goal, scratchpad reasoning, and tool observation traces.
2. Episodic Memory: Vector-indexed trace of previous agent actions, failed tool calls, and successful trajectories within the session.
3. Semantic Memory: Long-term enterprise knowledge graph and dense vector index accessed via hybrid retrieval tools.

## 3. Tool Reflection and Self-Correction
Agent autonomy requires self-reflective evaluation loops (often formalized in frameworks like ReAct, Reflexion, and DSPy). When an agent invokes an external tool or retrieval step, an internal Critic Agent evaluates the observation before feeding it back into the generation pipeline. This prevents error cascading and hallucination propagation across multi-agent workflows.
"""
    },
    {
        "id": "doc_self_rag_crag",
        "title": "Next-Generation RAG: Self-RAG, Corrective RAG (CRAG), and Adaptive Routing",
        "category": "RAG Architectures",
        "content": """
# Next-Generation RAG: Self-RAG, Corrective RAG (CRAG), and Adaptive Routing

Standard naive RAG suffers from severe failure modes: retrieval of irrelevant distractors, inability to detect retrieval failures, and generation of hallucinations when the retrieved context lacks sufficient evidence. Next-generation Applied AI RAG architectures solve these challenges through Self-RAG and Corrective RAG (CRAG).

## 1. Self-RAG: Reflection Tokens and Dynamic Retrieval
Self-RAG (Self-Reflective Retrieval-Augmented Generation) introduces self-reflection tokens that allow models to arbitrate when to retrieve, whether retrieved chunks are relevant, and whether the final response is faithful to the context:
- `[Retrieve]`: Predicts whether external grounding is needed or if internal parametric memory suffices.
- `[IsRel]`: Evaluates if retrieved passage $D$ provides relevant evidence for question $Q$.
- `[IsSup]`: Checks if the generated candidate assertion is strictly supported by the retrieved passage.
- `[IsUse]`: Rates the utility and overall informativeness of the generated response.

## 2. Corrective RAG (CRAG): Retrieval Evaluation & Fallbacks
Corrective RAG employs an autonomous retrieval evaluator that computes a confidence score for retrieved documents. Based on this score, CRAG triggers one of three deterministic actions:
1. Correct: If the retrieved documents exceed the high-confidence threshold ($\ge 0.70$), the documents are stripped of noise via knowledge refinement and passed to the generator.
2. Incorrect: If all documents fall below the threshold ($< 0.35$), the entire retrieval set is discarded, and an autonomous web search or fallback knowledge tool is triggered.
3. Ambiguous: If confidence lies in an intermediate range, CRAG combines filtered internal documents with supplementary reformulated queries.

## 3. Query Reformulation & HyDE
When retrieval confidence is low, the Query Reformulator Agent applies Hypothetical Document Embeddings (HyDE). HyDE instructs the model to draft an ungrounded hypothetical answer. While factually unverified, this hypothetical document possesses identical semantic vector geometry to the target corpus, dramatically improving dense vector cosine similarity and retrieval recall.
"""
    },
    {
        "id": "doc_hybrid_search",
        "title": "Hybrid Search Engineering: Vector HNSW, BM25 Tokenization, and Reciprocal Rank Fusion",
        "category": "Search Engineering",
        "content": """
# Hybrid Search Engineering: Vector HNSW, BM25 Tokenization, and Reciprocal Rank Fusion

Production RAG systems in enterprise Applied AI cannot rely solely on dense vector search or lexical keyword search. Dense semantic vectors excel at conceptual paraphrasing and cross-lingual meaning, but fail notoriously on exact keyword matching, SKU IDs, part numbers, and novel technical terms. BM25 excels at exact keyword matching, but fails on semantic synonymy. Hybrid search bridges this gap.

## 1. Dense Vector Embeddings and HNSW Indexing
Dense vector retrieval maps textual passages into $d$-dimensional continuous vector space. The standard indexing algorithm for low-latency similarity search is Hierarchical Navigable Small World (HNSW). HNSW builds multi-layer graphs where upper layers have long-range skip connections (logarithmic complexity) and lower layers provide fine-grained nearest neighbor clustering, yielding sub-10ms query latencies at millions of vectors.

## 2. Sparse Lexical Search: Okapi BM25
Okapi BM25 is a non-linear term frequency ranking function. Given a query $Q$ with terms $q_1, \dots, q_n$, the score for document $D$ is:
$$\text{Score}(D, Q) = \sum_{i=1}^n \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot (1 - b + b \cdot \frac{|D|}{\text{avgdl}})}$$
The parameter $k_1$ controls term frequency saturation (typically $1.2 - 2.0$), preventing repetitive words from dominating, while $b$ controls document length normalization (typically $0.75$).

## 3. Reciprocal Rank Fusion (RRF)
To combine dense vector distance rankings and sparse BM25 scores without requiring calibration of vastly different numerical scales, Applied AI systems employ Reciprocal Rank Fusion (RRF):
$$RRF(d) = \sum_{m \in M} \frac{w_m}{k + \text{rank}_m(d)}$$
where $k \approx 60$ is a smoothing constant that dampens high-ranking outliers, and $w_m$ represents modality weights. RRF produces a monotonic, scale-invariant consensus ranking superior to raw score addition.
"""
    },
    {
        "id": "doc_graph_rag",
        "title": "Graph RAG and Relational Context: Entity-Relation Subgraph Extraction for LLMs",
        "category": "Knowledge Graphs",
        "content": """
# Graph RAG and Relational Context: Entity-Relation Subgraph Extraction for LLMs

While vector databases retrieve isolated text chunks, they struggle with global multi-hop queries such as "What are the common design principles across all RAG optimization techniques discussed?" Graph RAG integrates structured Knowledge Graphs with unstructured vector stores.

## 1. Knowledge Graph Construction from Corpus
Graph RAG processes text by extracting named entities (Nodes) and semantic relationships (Directed Edges):
- Nodes: Concepts, algorithms, architectures, metrics, authors, systems.
- Edges: Triples of the form `(Subject, Predicate, Object)` with confidence weights and source chunk provenance.
For example: `(Self-RAG, evaluates, Generation Faithfulness)` and `(HNSW, provides, Sub-linear Nearest Neighbor Search)`.

## 2. Subgraph Extraction and Community Summarization
During retrieval, the query entity router identifies key entities in the user prompt and extracts a $k$-hop subgraph from the Knowledge Graph. By traversing relational edges, the agent retrieves not just isolated text chunks, but the entire relational context web. Community clustering algorithms (e.g., Leiden algorithm) group tightly connected entity clusters to generate hierarchical high-level summaries.

## 3. Vector-Graph Dual Retrieval
The Hybrid Graph-Vector Retriever queries the vector index for semantic proximity while simultaneously traversing the knowledge graph for relational integrity. This dual retrieval architecture guarantees both local factual specificity and global architectural context.
"""
    },
    {
        "id": "doc_eval_rag_triad",
        "title": "Agentic Evaluation: RAG Triad, Faithfulness Auditing, and Hallucination Mitigation",
        "category": "Evaluation & Safety",
        "content": """
# Agentic Evaluation: RAG Triad, Faithfulness Auditing, and Hallucination Mitigation

Deploying Applied AI systems in production demands automated, non-negotiable evaluation frameworks. The industry benchmark for evaluating RAG architectures is the RAG Triad, popularized by TruLens and Ragas.

## 1. The RAG Triad Dimensions
The RAG Triad evaluates three orthogonal vectors of pipeline quality:
1. Context Relevance / Precision: Are the retrieved context chunks directly relevant to the user query? Measures the signal-to-noise ratio in the retrieval stage.
2. Faithfulness / Groundedness: Is the generated answer strictly derived from the retrieved context without introducing external, ungrounded parametric hallucinations?
3. Answer Relevance: Does the synthesized response directly address all facets of the user's initial question without wandering off-topic?

## 2. Autonomous Hallucination Sentinel Agent
An Auditor Agent acts as an impartial judge prior to returning the final output to the user. The Auditor breaks the candidate answer down into atomic claims (claim decomposition). Each claim is individually verified against the retrieved context:
- Supported: The claim has direct textual backing in retrieved passages.
- Contradicted: The claim conflicts with retrieved evidence.
- Ungrounded (Hallucination): The claim introduces facts not present in the retrieved context.

If the Faithfulness score drops below the acceptance threshold (typically $0.85$), the Auditor rejects the draft and instructs the Synthesis Agent to re-generate with strict citation constraints.
"""
    },
    {
        "id": "doc_prod_latency",
        "title": "Enterprise Applied AI Deployment: Latency Optimization, Chunking Strategies, and Streaming Telemetry",
        "category": "Production Engineering",
        "content": """
# Enterprise Applied AI Deployment: Latency Optimization, Chunking Strategies, and Streaming Telemetry

Running multi-agent RAG pipelines introduces compounding latency if agents run sequentially in naive blocking loops. Enterprise Applied AI engineering requires parallel speculative execution, smart chunking, and streaming telemetry.

## 1. Chunking Trade-offs: Granularity vs Context Loss
- Small Chunks (100 - 250 tokens): Superior vector embedding resolution and high cosine similarity precision, but loses broader narrative context and paragraph flow.
- Large Chunks (800 - 1500 tokens): Retains rich explanatory context, but dilutes vector embeddings with multiple distinct topics, causing retrieval dilution.
- Semantic & Window-based Chunking: A proven enterprise strategy pairs small retrieval chunks with sliding parent context windows. Retrieval searches 200-token chunks, but returns the surrounding 600-token parent passage to the LLM.

## 2. Speculative & Parallel Agent Orchestration
To maintain low time-to-first-token (TTFT), independent agent tasks must run concurrently:
- While the Sentinel Router classifies query intent, the Hybrid Retriever can speculatively execute pre-filtered vector similarity.
- BM25 and Dense Embeddings run in parallel worker threads.
- Server-Sent Events (SSE) stream agent thought logs to the frontend in real time, transforming perceptual latency from dead waiting time into transparent, engaging observability.
"""
    }
]

# Initial Knowledge Graph Triples
INITIAL_KG_TRIPLES = [
    # Architectures & Agents
    ("Autonomous Agents", "utilizes", "Directed Acyclic Graphs (DAGs)"),
    ("Autonomous Agents", "implements", "Memory Hierarchy"),
    ("Memory Hierarchy", "consists_of", "Working Context"),
    ("Memory Hierarchy", "consists_of", "Episodic Memory"),
    ("Memory Hierarchy", "consists_of", "Semantic Memory"),
    ("Sentinel Router", "selects", "Retrieval Strategy"),
    ("Strategist Planner", "performs", "Query Decomposition"),
    ("Critic Grader", "evaluates", "Document Relevance"),
    ("Critic Grader", "triggers", "Adaptive Reformulator"),
    ("Auditor Sentinel", "measures", "RAG Triad"),
    ("Auditor Sentinel", "detects", "Hallucinations"),
    ("Consensus Synthesizer", "produces", "Grounded Citations"),
    # RAG Innovations
    ("Self-RAG", "introduces", "Reflection Tokens"),
    ("Reflection Tokens", "includes", "[Retrieve]"),
    ("Reflection Tokens", "includes", "[IsRel]"),
    ("Reflection Tokens", "includes", "[IsSup]"),
    ("Self-RAG", "improves", "Faithfulness"),
    ("Corrective RAG (CRAG)", "evaluates", "Retrieval Confidence"),
    ("Corrective RAG (CRAG)", "mitigates", "Distractor Chunks"),
    ("Corrective RAG (CRAG)", "triggers", "Query Reformulator"),
    ("Query Reformulator", "generates", "HyDE Passages"),
    ("HyDE", "optimizes", "Vector Cosine Similarity"),
    # Hybrid Search
    ("Hybrid Search", "combines", "Dense Vector Search"),
    ("Hybrid Search", "combines", "Okapi BM25"),
    ("Hybrid Search", "uses", "Reciprocal Rank Fusion (RRF)"),
    ("Dense Vector Search", "accelerated_by", "HNSW Index"),
    ("Okapi BM25", "normalizes", "Document Length"),
    ("Reciprocal Rank Fusion (RRF)", "provides", "Scale Invariant Merging"),
    # Graph RAG
    ("Graph RAG", "constructs", "Knowledge Graph"),
    ("Knowledge Graph", "contains", "Entity Triples"),
    ("Graph RAG", "executes", "Subgraph Extraction"),
    ("Graph RAG", "solves", "Global Multi-Hop Queries"),
    # Evaluation & Safety
    ("RAG Triad", "measures", "Context Relevance"),
    ("RAG Triad", "measures", "Faithfulness"),
    ("RAG Triad", "measures", "Answer Relevance"),
    ("Auditor Sentinel", "mitigates", "Hallucinations"),
    ("Speculative Orchestration", "reduces", "Time to First Token (TTFT)"),
    ("Semantic Chunking", "preserves", "Parent Context Windows")
]
