import React from 'react';
import { 
  Compass, 
  GitBranch, 
  Search, 
  CheckCircle2, 
  RotateCw, 
  MessageSquareCheck, 
  ShieldAlert, 
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import type { QueryExecutionResult } from '../types';

interface AgentDagViewProps {
  currentState: string;
  activeAgent: string;
  result: QueryExecutionResult | null;
  agentLatencies: Record<string, number>;
  onSelectAgent: (agentName: string) => void;
  selectedAgent: string | null;
}

interface AgentNodeDef {
  id: string;
  name: string;
  role: string;
  icon: React.ReactNode;
  stepState: string;
  color: string;
}

export const AgentDagView: React.FC<AgentDagViewProps> = ({
  currentState,
  activeAgent,
  result,
  agentLatencies,
  onSelectAgent,
  selectedAgent
}) => {
  const agents: AgentNodeDef[] = [
    {
      id: 'router',
      name: 'Sentinel Router',
      role: 'Intent & Path Arbitration',
      icon: <Compass size={18} />,
      stepState: 'ROUTING',
      color: '#06b6d4'
    },
    {
      id: 'planner',
      name: 'Strategist Planner',
      role: 'DAG Query Decomposition',
      icon: <GitBranch size={18} />,
      stepState: 'PLANNING',
      color: '#38bdf8'
    },
    {
      id: 'retriever',
      name: 'Hybrid Retriever',
      role: 'Dense + BM25 + Graph RAG',
      icon: <Search size={18} />,
      stepState: 'RETRIEVING',
      color: '#818cf8'
    },
    {
      id: 'grader',
      name: 'Critic Grader',
      role: 'Self-RAG [IsRel] Scoring',
      icon: <CheckCircle2 size={18} />,
      stepState: 'GRADING',
      color: '#34d399'
    },
    {
      id: 'reformulator',
      name: 'Adaptive Reformulator',
      role: 'HyDE & Semantic Expansion',
      icon: <RotateCw size={18} />,
      stepState: 'REFORMULATING',
      color: '#f59e0b'
    },
    {
      id: 'synthesizer',
      name: 'Consensus Synthesizer',
      role: 'Consensus & Grounded Citing',
      icon: <MessageSquareCheck size={18} />,
      stepState: 'SYNTHESIZING',
      color: '#c084fc'
    },
    {
      id: 'auditor',
      name: 'Auditor Sentinel',
      role: 'RAG Triad & Hallucinations',
      icon: <ShieldAlert size={18} />,
      stepState: 'AUDITING',
      color: '#fb7185'
    }
  ];

  const getNodeStatus = (agent: AgentNodeDef) => {
    if (activeAgent === agent.name || currentState === agent.stepState) {
      return 'active';
    }

    const latency = agentLatencies[agent.name];
    if (latency !== undefined) {
      return 'completed';
    }

    if (currentState === 'COMPLETED') {
      if (agent.id === 'reformulator' && !result?.reformulation_applied) {
        return 'bypassed';
      }
      return 'completed';
    }

    return 'idle';
  };

  const getMetricBadge = (agentId: string) => {
    if (!result) return null;

    switch (agentId) {
      case 'router':
        return `${result.router.intent} (C:${result.router.complexity})`;
      case 'planner':
        return `${result.planner.total_sub_queries} Sub-Queries`;
      case 'retriever':
        return `${result.retrieved_chunks.length} Chunks | ${result.knowledge_graph.edges?.length || 0} KG`;
      case 'grader':
        return `${Math.round(result.grader.acceptance_ratio * 100)}% Pass`;
      case 'reformulator':
        return result.reformulation_applied ? 'HyDE Triggered' : 'Bypassed (High Quality)';
      case 'synthesizer':
        return `${result.citations.length} Citations | ${result.telemetry.total_tokens} Tok`;
      case 'auditor':
        return `${result.rag_triad.faithfulness}% Faithful`;
      default:
        return null;
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Sparkles size={18} color="#38bdf8" />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            Autonomous Multi-Agent Directed Acyclic Execution Graph (DAG)
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#06b6d4' }} /> Active
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} /> Verified
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} /> Self-Correcting
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#475569' }} /> Standby
          </span>
        </div>
      </div>

      {/* Nodes Track */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'stretch', 
        gap: '0.5rem', 
        overflowX: 'auto', 
        paddingBottom: '0.5rem',
        scrollbarWidth: 'thin'
      }}>
        {agents.map((agent, idx) => {
          const status = getNodeStatus(agent);
          const isSelected = selectedAgent === agent.name;
          const latency = agentLatencies[agent.name];
          const metric = getMetricBadge(agent.id);

          let borderColor = 'var(--border-subtle)';
          let bgColor = 'rgba(13, 18, 33, 0.6)';
          let iconColor = 'var(--text-muted)';
          let isPulse = false;

          if (status === 'active') {
            borderColor = agent.color;
            bgColor = 'rgba(6, 182, 212, 0.12)';
            iconColor = agent.color;
            isPulse = true;
          } else if (status === 'completed') {
            borderColor = 'rgba(16, 185, 129, 0.4)';
            bgColor = 'rgba(16, 185, 129, 0.08)';
            iconColor = '#34d399';
          } else if (status === 'bypassed') {
            borderColor = 'rgba(255, 255, 255, 0.05)';
            bgColor = 'rgba(10, 14, 26, 0.4)';
            iconColor = '#475569';
          }

          if (isSelected) {
            borderColor = '#ffffff';
            bgColor = 'rgba(255, 255, 255, 0.12)';
          }

          return (
            <React.Fragment key={agent.id}>
              <div 
                onClick={() => onSelectAgent(agent.name)}
                className={isPulse ? 'animate-pulse-glow' : ''}
                style={{
                  flex: '1 0 170px',
                  minWidth: '160px',
                  maxWidth: '210px',
                  background: bgColor,
                  border: `1px solid ${borderColor}`,
                  borderRadius: '10px',
                  padding: '0.85rem 0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                    <div style={{ 
                      width: '28px', 
                      height: '28px', 
                      borderRadius: '6px', 
                      background: 'rgba(255, 255, 255, 0.06)',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: iconColor 
                    }}>
                      {agent.icon}
                    </div>

                    {status === 'active' && (
                      <span style={{
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        color: agent.color,
                        background: 'rgba(6, 182, 212, 0.15)',
                        padding: '0.1rem 0.4rem',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem'
                      }}>
                        <RefreshCw size={10} style={{ animation: 'spin 1s linear infinite' }} />
                        RUNNING
                      </span>
                    )}

                    {status === 'completed' && latency !== undefined && (
                      <span style={{
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        color: '#34d399',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem'
                      }}>
                        <Clock size={10} />
                        {latency}ms
                      </span>
                    )}

                    {status === 'bypassed' && (
                      <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
                        BYPASS
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                    {agent.name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: '1.2' }}>
                    {agent.role}
                  </div>
                </div>

                {metric && (
                  <div style={{ 
                    marginTop: '0.6rem',
                    padding: '0.2rem 0.4rem', 
                    borderRadius: '4px', 
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    fontSize: '0.68rem',
                    color: '#94a3b8',
                    textAlign: 'center',
                    textOverflow: 'ellipsis',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap'
                  }}>
                    {metric}
                  </div>
                )}
              </div>

              {idx < agents.length - 1 && (
                <div style={{ display: 'flex', alignItems: 'center', color: 'rgba(255, 255, 255, 0.2)' }}>
                  <ArrowRight size={14} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
