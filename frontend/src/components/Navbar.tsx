import React from 'react';
import { 
  Bot, 
  Cpu, 
  Database, 
  Share2, 
  Sliders
} from 'lucide-react';
import type { EngineConfig } from '../types';

interface NavbarProps {
  config: EngineConfig;
  chunkCount: number;
  kgNodeCount: number;
  onOpenKG: () => void;
  onOpenDocs: () => void;
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  config,
  chunkCount,
  kgNodeCount,
  onOpenKG,
  onOpenDocs,
  onOpenSettings,
}) => {
  const getProviderBadge = () => {
    switch (config.provider) {
      case 'gemini':
        return { label: 'Gemini 2.5 API', color: 'bg-blue-500/20 text-blue-400 border-blue-500/40' };
      case 'openai':
        return { label: 'OpenAI GPT-4o', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' };
      case 'ollama':
        return { label: 'Ollama Local', color: 'bg-amber-500/20 text-amber-400 border-amber-500/40' };
      default:
        return { label: 'Local Autonomous Neural Engine', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' };
    }
  };

  const badge = getProviderBadge();

  return (
    <header className="glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, padding: '0.75rem 1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: '1440px', margin: '0 auto', flexWrap: 'wrap', gap: '0.75rem' }}>
        
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 16px rgba(6, 182, 212, 0.45)'
          }}>
            <Bot size={24} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', background: 'linear-gradient(90deg, #38bdf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                NEXUS-RAG
              </span>
              <span style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                padding: '0.12rem 0.45rem',
                borderRadius: '4px',
                background: 'rgba(6, 182, 212, 0.15)',
                color: '#38bdf8',
                border: '1px solid rgba(6, 182, 212, 0.3)'
              }}>
                Applied AI
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Autonomous Multi-Agent Directed State Machine & Self-Correction RAG
            </p>
          </div>
        </div>

        {/* Live System Telemetry Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            fontSize: '0.76rem',
            color: '#34d399'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 8px #10b981'
            }} />
            <span>Swarm Ready</span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.76rem',
            color: 'var(--text-secondary)'
          }}>
            <Database size={13} color="#06b6d4" />
            <span><strong>{chunkCount}</strong> Chunks</span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.76rem',
            color: 'var(--text-secondary)'
          }}>
            <Share2 size={13} color="#c084fc" />
            <span><strong>{kgNodeCount}</strong> Graph Entities</span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            background: 'rgba(6, 182, 212, 0.1)',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            fontSize: '0.76rem',
            color: '#38bdf8'
          }}>
            <Cpu size={13} />
            <span>{badge.label}</span>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={onOpenKG}
            title="Inspect Knowledge Graph & Triples"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              background: 'rgba(139, 92, 246, 0.12)',
              border: '1px solid rgba(139, 92, 246, 0.35)',
              color: '#c084fc',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Share2 size={15} />
            <span>Graph RAG</span>
          </button>

          <button
            onClick={onOpenDocs}
            title="Manage Document Knowledge Base & Upload"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              background: 'rgba(6, 182, 212, 0.12)',
              border: '1px solid rgba(6, 182, 212, 0.35)',
              color: '#38bdf8',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Database size={15} />
            <span>Knowledge Base</span>
          </button>

          <button
            onClick={onOpenSettings}
            title="Configure Models, Hybrid Alpha & Retries"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Sliders size={15} />
            <span>Engine Config</span>
          </button>
        </div>

      </div>
    </header>
  );
};
