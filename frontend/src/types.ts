export interface DocumentChunk {
  chunk_id: string;
  doc_id: string;
  doc_title: string;
  text: string;
  index: number;
  metadata?: Record<string, any>;
  token_count?: number;
  char_count?: number;
  dense_score?: number;
  sparse_score?: number;
  rrf_score?: number;
  score?: number;
  relevance_score?: number;
  grade?: 'ACCEPTED' | 'PARTIALLY_RELEVANT' | 'REJECTED';
  reflection_token?: string;
  grader_rationale?: string;
}

export interface Citation {
  citation_id: string;
  chunk_id: string;
  doc_title: string;
  snippet: string;
  score: number;
  dense_score?: number;
  sparse_score?: number;
}

export interface KGNode {
  id: string;
  label: string;
  type: string;
  description?: string;
  degree?: number;
}

export interface KGEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  weight?: number;
  chunk_id?: string;
}

export interface KnowledgeGraphData {
  nodes: KGNode[];
  edges: KGEdge[];
  total_nodes?: number;
  total_edges?: number;
  fact_count?: number;
}

export interface RagTriadMetrics {
  faithfulness: number; // 0 - 100
  context_precision: number; // 0 - 100
  answer_relevance: number; // 0 - 100
  hallucination_index: number; // 0 - 100
  risk_level: 'Minimal' | 'Low' | 'Moderate' | 'High';
  verdict: string;
}

export interface ClaimAudit {
  claim: string;
  status: 'GROUNDED' | 'PARTIALLY_GROUNDED' | 'UNGROUNDED_FLAGGED';
  grounding_confidence: number;
  supporting_chunk: string;
}

export interface AgentStepTrace {
  agent: string;
  state: string;
  thought?: string;
  data?: any;
  latency_ms?: number;
  timestamp: number;
}

export interface QueryExecutionResult {
  query: string;
  response: string;
  citations: Citation[];
  rag_triad: RagTriadMetrics;
  router: {
    agent: string;
    intent: string;
    complexity: number;
    strategy: string;
    retrieval_mode: string;
    detected_entities: string[];
    confidence: number;
  };
  planner: {
    agent: string;
    original_query: string;
    total_sub_queries: number;
    plan_dag: Array<{
      id: string;
      query: string;
      focus_entity: string;
      target: string;
      dependencies: string[];
    }>;
  };
  grader: {
    acceptance_ratio: number;
    average_quality_score: number;
    crag_action: string;
  };
  reformulation_applied: boolean;
  knowledge_graph: KnowledgeGraphData;
  retrieved_chunks: DocumentChunk[];
  claim_breakdown: ClaimAudit[];
  telemetry: {
    total_latency_ms: number;
    latencies_by_agent: Record<string, number>;
    total_tokens: number;
    engine_mode: string;
  };
}

export interface EngineConfig {
  provider: 'local' | 'gemini' | 'openai' | 'ollama';
  api_key: string;
  model_name: string;
  ollama_url: string;
  top_k: number;
  alpha: number;
  relevance_threshold: number;
  chunk_size: number;
  chunk_overlap: number;
  chunking_strategy: string;
}

export interface IngestedDocument {
  doc_id: string;
  doc_title: string;
  chunk_count: number;
  total_tokens: number;
  chunks: Array<{
    chunk_id: string;
    index: number;
    token_count: number;
    snippet: string;
  }>;
}

export interface SampleQuery {
  id: string;
  title: string;
  query: string;
  category: string;
  tag: string;
}
