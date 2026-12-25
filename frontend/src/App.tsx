import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  Send, 
  Sparkles, 
  RefreshCw, 
  Layers,
  Share2
} from 'lucide-react';

import type { 
  EngineConfig, 
  QueryExecutionResult, 
  AgentStepTrace, 
  Citation, 
  DocumentChunk, 
  KnowledgeGraphData,
  SampleQuery 
} from './types';

import { Navbar } from './components/Navbar';
import { AgentDagView } from './components/AgentDagView';
import { TelemetryConsole } from './components/TelemetryConsole';
import { ResponseViewer } from './components/ResponseViewer';
import { RagTriadGauges } from './components/RagTriadGauges';
import { KnowledgeGraphModal } from './components/KnowledgeGraphModal';
import { DocumentManagerModal } from './components/DocumentManagerModal';
import { SettingsModal } from './components/SettingsModal';
import { SourceCitationModal } from './components/SourceCitationModal';

export const App: React.FC = () => {
  // Config & System State
  const [config, setConfig] = useState<EngineConfig>({
    provider: 'local',
    api_key: '',
    model_name: 'gemini-2.5-flash',
    ollama_url: 'http://localhost:11434',
    top_k: 5,
    alpha: 0.65,
    relevance_threshold: 0.45,
    chunk_size: 600,
    chunk_overlap: 100,
    chunking_strategy: 'paragraph_semantic'
  });

  const [chunkCount, setChunkCount] = useState<number>(0);
  const [kgData, setKgData] = useState<KnowledgeGraphData>({ nodes: [], edges: [] });
  const [sampleQueries, setSampleQueries] = useState<SampleQuery[]>([]);

  // Query & Execution State
  const [query, setQuery] = useState<string>('Compare Self-RAG reflection tokens with Corrective RAG (CRAG) confidence evaluation and fallback actions.');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [currentState, setCurrentState] = useState<string>('IDLE');
  const [activeAgent, setActiveAgent] = useState<string>('');
  const [agentLatencies, setAgentLatencies] = useState<Record<string, number>>({});
  const [telemetryLogs, setTelemetryLogs] = useState<AgentStepTrace[]>([]);
  const [result, setResult] = useState<QueryExecutionResult | null>(null);

  // Modals & Inspectors
  const [isKGOpen, setIsKGOpen] = useState<boolean>(false);
  const [isDocsOpen, setIsDocsOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const [activeChunk, setActiveChunk] = useState<DocumentChunk | null>(null);
  const [, setSelectedAgentName] = useState<string | null>(null);

  // Fetch initial system status, KG, and samples
  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const data = await res.json();
        setChunkCount(data.vector_stats?.total_chunks || 0);
      }
      const kgRes = await fetch('/api/knowledge-graph');
      if (kgRes.ok) {
        const data = await kgRes.json();
        setKgData(data);
      }
      const samplesRes = await fetch('/api/sample-queries');
      if (samplesRes.ok) {
        const data = await samplesRes.json();
        setSampleQueries(data);
      }
    } catch (e) {
      console.error('Error fetching initial status', e);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Handle SSE streaming execution
  const executeAutonomousRAG = async (queryText?: string) => {
    const q = (queryText || query).trim();
    if (!q || isStreaming) return;

    setIsStreaming(true);
    setCurrentState('ROUTING');
    setActiveAgent('Sentinel Router');
    setAgentLatencies({});
    setResult(null);
    setTelemetryLogs([]);

    try {
      const response = await fetch('/api/query/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          top_k: config.top_k,
          alpha: config.alpha,
          relevance_threshold: config.relevance_threshold,
          provider: config.provider,
          api_key: config.api_key,
          model_name: config.model_name
        })
      });

      if (!response.body) {
        throw new Error('No readable stream available in response.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const eventStr of events) {
          if (!eventStr.trim()) continue;

          let eventName = 'message';
          let dataStr = '';

          const lines = eventStr.split('\n');
          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventName = line.slice(7).trim();
            } else if (line.startsWith('data: ')) {
              dataStr = line.slice(6).trim();
            }
          }

          if (!dataStr) continue;

          try {
            const parsed = JSON.parse(dataStr);

            if (eventName === 'state_transition') {
              setCurrentState(parsed.state);
              setActiveAgent(parsed.active_agent || '');
            } else if (eventName === 'agent_thought') {
              setTelemetryLogs(prev => [
                ...prev,
                {
                  agent: parsed.agent,
                  state: 'THINKING',
                  thought: parsed.thought,
                  timestamp: Date.now()
                }
              ]);
            } else if (eventName === 'agent_complete') {
              if (parsed.latency_ms !== undefined) {
                setAgentLatencies(prev => ({
                  ...prev,
                  [parsed.agent]: parsed.latency_ms
                }));
              }
              setTelemetryLogs(prev => [
                ...prev,
                {
                  agent: parsed.agent,
                  state: 'DONE',
                  data: parsed.data,
                  latency_ms: parsed.latency_ms,
                  timestamp: Date.now()
                }
              ]);
            } else if (eventName === 'final_result') {
              setResult(parsed);
              setCurrentState('COMPLETED');
              setActiveAgent('');
              // Trigger slight celebration
              try {
                confetti({
                  particleCount: 45,
                  spread: 60,
                  origin: { y: 0.8 },
                  colors: ['#06b6d4', '#8b5cf6', '#10b981']
                });
              } catch (e) {}
            }
          } catch (err) {
            console.error('Error parsing SSE event payload', err);
          }
        }
      }
    } catch (e: any) {
      console.error('Error during execution stream', e);
      setTelemetryLogs(prev => [
        ...prev,
        {
          agent: 'System',
          state: 'ERROR',
          thought: `Stream error: ${e.message}`,
          timestamp: Date.now()
        }
      ]);
      setCurrentState('ERROR');
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSelectChunk = (chunkId: string) => {
    if (!result) return;
    const found = result.retrieved_chunks.find(c => c.chunk_id === chunkId);
    if (found) {
      setActiveChunk(found);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <Navbar
        config={config}
        chunkCount={chunkCount}
        kgNodeCount={kgData.nodes?.length || 0}
        onOpenKG={() => setIsKGOpen(true)}
        onOpenDocs={() => setIsDocsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Container */}
      <main style={{ maxWidth: '1440px', width: '100%', margin: '0 auto', padding: '1.5rem', flex: 1 }}>
        
        {/* Search Hero Box */}
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.25rem', position: 'relative', overflow: 'hidden' }}>
          {isStreaming && <div className="scan-beam" />}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} color="#06b6d4" />
              <span style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#38bdf8' }}>
                Applied AI Multi-Agent RAG Prompt Interface
              </span>
            </div>

            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Press <strong>Enter</strong> to trigger autonomous execution swarm
            </div>
          </div>

          {/* Input Box */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: 'rgba(7, 10, 18, 0.7)',
            border: isStreaming ? '1px solid #06b6d4' : '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '0.65rem 1rem',
            boxShadow: isStreaming ? '0 0 25px rgba(6, 182, 212, 0.25)' : 'none',
            transition: 'all 0.2s ease'
          }}>
            <textarea
              rows={2}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  executeAutonomousRAG();
                }
              }}
              placeholder="Ask anything on autonomous agent architectures, hybrid search, self-RAG, or upload your documents..."
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: '0.95rem',
                outline: 'none',
                width: '100%',
                resize: 'none',
                fontFamily: 'inherit',
                lineHeight: '1.5'
              }}
            />

            <button
              onClick={() => executeAutonomousRAG()}
              disabled={isStreaming || !query.trim()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.7rem 1.4rem',
                borderRadius: '8px',
                background: isStreaming ? 'rgba(255, 255, 255, 0.1)' : 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                border: 'none',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: isStreaming || !query.trim() ? 'not-allowed' : 'pointer',
                boxShadow: isStreaming ? 'none' : '0 0 20px rgba(6, 182, 212, 0.4)',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
            >
              {isStreaming ? (
                <>
                  <RefreshCw size={16} className="spin" />
                  <span>Swarm Active</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Execute RAG</span>
                </>
              )}
            </button>
          </div>

          {/* Preset Scenarios */}
          <div style={{ marginTop: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Scenarios:
            </span>
            {sampleQueries.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setQuery(s.query);
                  executeAutonomousRAG(s.query);
                }}
                disabled={isStreaming}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '0.25rem 0.65rem',
                  fontSize: '0.74rem',
                  color: '#cbd5e1',
                  cursor: isStreaming ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <strong>{s.title}</strong>
              </button>
            ))}
          </div>
        </div>

        {/* Live Multi-Agent Directed Acyclic Execution Graph */}
        <AgentDagView
          currentState={currentState}
          activeAgent={activeAgent}
          result={result}
          agentLatencies={agentLatencies}
          onSelectAgent={(name) => setSelectedAgentName(name)}
          selectedAgent={null}
        />

        {/* Real-Time Agent Telemetry Stream */}
        <TelemetryConsole
          logs={telemetryLogs}
          isStreaming={isStreaming}
          totalTokens={result?.telemetry?.total_tokens || 0}
          totalLatency={result?.telemetry?.total_latency_ms || 0}
          onClearLogs={() => setTelemetryLogs([])}
        />

        {/* Results Area */}
        {result && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.2fr)', gap: '1.25rem', alignItems: 'start' }}>
            
            {/* Left Column: Synthesis & Citations */}
            <div>
              <ResponseViewer
                markdown={result.response}
                citations={result.citations}
                engineMode={result.telemetry.engine_mode}
                confidenceScore={result.router.confidence}
                onSelectCitation={(c) => setActiveCitation(c)}
              />
            </div>

            {/* Right Column: RAG Triad, Claims & Execution Plan */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* RAG Triad Gauges */}
              <RagTriadGauges
                metrics={result.rag_triad}
                claims={result.claim_breakdown}
                onSelectChunk={handleSelectChunk}
              />

              {/* Multi-Hop Planner DAG Inspector */}
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                  <Layers size={18} color="#38bdf8" />
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, textTransform: 'uppercase' }}>
                    Strategist Planner Execution Sub-Queries ({result.planner.total_sub_queries})
                  </h4>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {result.planner.plan_dag.map((sq, i) => (
                    <div
                      key={sq.id}
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600 }}>
                          Sub-Query {i + 1} &bull; Focus: {sq.focus_entity}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
                          Resolved
                        </span>
                      </div>
                      <p style={{ fontSize: '0.78rem', color: '#cbd5e1', margin: 0 }}>
                        {sq.query}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Knowledge Graph Grounded Subgraph */}
              {result.knowledge_graph?.edges && result.knowledge_graph.edges.length > 0 && (
                <div className="glass-panel" style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Share2 size={18} color="#c084fc" />
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, textTransform: 'uppercase' }}>
                        Grounded Relational Graph Context
                      </h4>
                    </div>
                    <button
                      onClick={() => setIsKGOpen(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#38bdf8',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      View Full Graph
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {result.knowledge_graph.edges.slice(0, 4).map((e, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '0.5rem 0.75rem',
                          background: 'rgba(139, 92, 246, 0.08)',
                          border: '1px solid rgba(139, 92, 246, 0.25)',
                          borderRadius: '6px',
                          fontSize: '0.75rem'
                        }}
                      >
                        <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{e.source}</span>
                        <span style={{ color: '#c084fc', margin: '0 0.35rem' }}>—[{e.relation}]—&gt;</span>
                        <span style={{ color: '#38bdf8', fontWeight: 600 }}>{e.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

          </div>
        )}

      </main>

      {/* Modals */}
      <KnowledgeGraphModal
        isOpen={isKGOpen}
        onClose={() => setIsKGOpen(false)}
        graphData={kgData}
      />

      <DocumentManagerModal
        isOpen={isDocsOpen}
        onClose={() => setIsDocsOpen(false)}
        onDocumentUploaded={() => fetchStatus()}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={config}
        onSaveConfig={async (newCfg) => {
          setConfig(newCfg);
          try {
            await fetch('/api/config', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newCfg)
            });
          } catch (e) {}
        }}
      />

      <SourceCitationModal
        citation={activeCitation}
        chunk={activeChunk}
        onClose={() => {
          setActiveCitation(null);
          setActiveChunk(null);
        }}
      />

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-subtle)', padding: '1rem 1.5rem', textAlign: 'center', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
        NEXUS-RAG &bull; Autonomous Multi-Agent Directed State Machine &bull; Self-Reflective Corrective RAG &bull; Applied AI 2026
      </footer>

    </div>
  );
};
export default App;
