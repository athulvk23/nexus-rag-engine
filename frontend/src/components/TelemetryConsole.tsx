import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Cpu, Clock, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import type { AgentStepTrace } from '../types';

interface TelemetryConsoleProps {
  logs: AgentStepTrace[];
  isStreaming: boolean;
  totalTokens: number;
  totalLatency: number;
  onClearLogs?: () => void;
}

export const TelemetryConsole: React.FC<TelemetryConsoleProps> = ({
  logs,
  isStreaming,
  totalTokens,
  totalLatency,
  onClearLogs
}) => {
  const [filterAgent, setFilterAgent] = useState<string>('all');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (terminalEndRef.current && isStreaming) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isStreaming]);

  const filteredLogs = filterAgent === 'all' 
    ? logs 
    : logs.filter(l => l.agent.toLowerCase().includes(filterAgent.toLowerCase()));

  const getAgentColor = (agent: string) => {
    const a = agent.toLowerCase();
    if (a.includes('router')) return '#06b6d4';
    if (a.includes('planner')) return '#38bdf8';
    if (a.includes('retriever')) return '#818cf8';
    if (a.includes('grader')) return '#34d399';
    if (a.includes('reformulator')) return '#f59e0b';
    if (a.includes('synthesizer')) return '#c084fc';
    if (a.includes('auditor')) return '#fb7185';
    return '#94a3b8';
  };

  return (
    <div className="glass-panel" style={{ overflow: 'hidden', marginBottom: '1.25rem' }}>
      {/* Terminal Header */}
      <div style={{
        padding: '0.65rem 1rem',
        background: 'rgba(7, 10, 18, 0.8)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Terminal size={14} color="#06b6d4" />
            live-agent-telemetry.stream.sse
          </span>
          {isStreaming && (
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              background: 'rgba(6, 182, 212, 0.2)',
              color: '#38bdf8',
              padding: '0.1rem 0.4rem',
              borderRadius: '4px',
              border: '1px solid rgba(6, 182, 212, 0.4)'
            }}>
              STREAMING
            </span>
          )}
        </div>

        {/* Stats & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem', color: '#cbd5e1' }}>
            <Clock size={13} color="#94a3b8" />
            <span>{totalLatency > 0 ? `${totalLatency}ms` : '0ms'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem', color: '#cbd5e1' }}>
            <Cpu size={13} color="#94a3b8" />
            <span>{totalTokens} tokens</span>
          </div>

          <select
            value={filterAgent}
            onChange={(e) => setFilterAgent(e.target.value)}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              padding: '0.2rem 0.5rem',
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="all">All Agents</option>
            <option value="router">Router</option>
            <option value="planner">Planner</option>
            <option value="retriever">Retriever</option>
            <option value="grader">Grader</option>
            <option value="reformulator">Reformulator</option>
            <option value="synthesizer">Synthesizer</option>
            <option value="auditor">Auditor</option>
          </select>

          {onClearLogs && (
            <button
              onClick={onClearLogs}
              title="Clear telemetry stream"
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Trash2 size={13} />
            </button>
          )}

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      {isExpanded && (
        <div style={{
          maxHeight: '190px',
          overflowY: 'auto',
          padding: '0.75rem 1rem',
          background: '#060911',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
          lineHeight: '1.6'
        }}>
          {filteredLogs.length === 0 ? (
            <div style={{ color: '#475569', fontStyle: 'italic' }}>
              System idle. Enter a prompt below or pick a preset scenario to stream autonomous agent traces...
            </div>
          ) : (
            filteredLogs.map((log, index) => {
              const color = getAgentColor(log.agent);
              const timeStr = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });

              return (
                <div key={index} style={{ marginBottom: '0.35rem', display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <span style={{ color: '#475569', flexShrink: 0, fontSize: '0.72rem' }}>[{timeStr}]</span>
                  <span style={{ color: color, fontWeight: 600, flexShrink: 0 }}>[{log.agent}]</span>
                  <span style={{ color: '#94a3b8', flexShrink: 0, background: 'rgba(255, 255, 255, 0.05)', padding: '0 0.3rem', borderRadius: '3px', fontSize: '0.7rem' }}>
                    {log.state}
                  </span>
                  <span style={{ color: '#e2e8f0', wordBreak: 'break-word', flex: 1 }}>
                    {log.thought || (log.data ? JSON.stringify(log.data).slice(0, 180) + '...' : 'Transition complete')}
                  </span>
                  {log.latency_ms !== undefined && (
                    <span style={{ color: '#10b981', flexShrink: 0, fontSize: '0.7rem' }}>
                      +{log.latency_ms}ms
                    </span>
                  )}
                </div>
              );
            })
          )}
          <div ref={terminalEndRef} />
        </div>
      )}
    </div>
  );
};
