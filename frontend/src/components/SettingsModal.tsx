import React, { useState } from 'react';
import { X, Sliders, Key, Check } from 'lucide-react';
import type { EngineConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: EngineConfig;
  onSaveConfig: (newConfig: EngineConfig) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig
}) => {
  const [localConfig, setLocalConfig] = useState<EngineConfig>({ ...config });
  const [savedMsg, setSavedMsg] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(localConfig);
    setSavedMsg(true);
    setTimeout(() => {
      setSavedMsg(false);
      onClose();
    }, 1000);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      background: 'rgba(5, 8, 16, 0.85)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '650px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid rgba(6, 182, 212, 0.3)',
        boxShadow: '0 0 40px rgba(6, 182, 212, 0.15)'
      }}>
        {/* Header */}
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(13, 18, 33, 0.9)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sliders size={18} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Autonomous Engine Configuration
              </h3>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Fine-tune Multi-Agent Routing, Hybrid Alpha & Inference Backends
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              borderRadius: '6px',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '0.4rem',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} style={{ padding: '1.5rem', overflowY: 'auto' }}>
          
          {/* Provider Selection */}
          <div style={{ marginBottom: '1.4rem' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              LLM Inference Engine:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem' }}>
              {[
                { id: 'local', title: 'Local Autonomous Neural Engine', desc: '100% Offline, Zero Key Required' },
                { id: 'gemini', title: 'Google Gemini API', desc: 'gemini-2.5-flash / gemini-3' },
                { id: 'openai', title: 'OpenAI API', desc: 'gpt-4o / gpt-4o-mini' },
                { id: 'ollama', title: 'Ollama Local LLM', desc: 'localhost:11434 (llama3)' }
              ].map(p => (
                <div
                  key={p.id}
                  onClick={() => setLocalConfig({ ...localConfig, provider: p.id as any })}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: localConfig.provider === p.id ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: localConfig.provider === p.id ? '1px solid #06b6d4' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                    {p.title}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {p.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Conditional API Key Input */}
          {localConfig.provider !== 'local' && (
            <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: 'rgba(6, 182, 212, 0.06)', borderRadius: '8px', border: '1px solid rgba(6, 182, 212, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                <Key size={14} color="#38bdf8" />
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#38bdf8' }}>
                  {localConfig.provider === 'ollama' ? 'Ollama Base URL:' : `${localConfig.provider.toUpperCase()} API Key:`}
                </label>
              </div>

              {localConfig.provider === 'ollama' ? (
                <input
                  type="text"
                  placeholder="http://localhost:11434"
                  value={localConfig.ollama_url}
                  onChange={(e) => setLocalConfig({ ...localConfig, ollama_url: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.82rem',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                />
              ) : (
                <input
                  type="password"
                  placeholder={`Enter your ${localConfig.provider} API key...`}
                  value={localConfig.api_key}
                  onChange={(e) => setLocalConfig({ ...localConfig, api_key: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.82rem',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                />
              )}
            </div>
          )}

          {/* Hybrid Alpha Slider */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Hybrid Search Alpha Balance (&alpha;):
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#38bdf8', fontWeight: 700 }}>
                {localConfig.alpha.toFixed(2)} ({Math.round(localConfig.alpha * 100)}% Dense / {Math.round((1 - localConfig.alpha) * 100)}% BM25)
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={localConfig.alpha}
              onChange={(e) => setLocalConfig({ ...localConfig, alpha: parseFloat(e.target.value) })}
              style={{ width: '100%', accentColor: '#06b6d4', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              <span>Pure BM25 (Exact Keywords)</span>
              <span>Balanced Hybrid (RRF)</span>
              <span>Pure Dense (Cosine Similarity)</span>
            </div>
          </div>

          {/* Top-K Chunks Slider */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Retrieval Top-K Chunks:
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#10b981', fontWeight: 700 }}>
                {localConfig.top_k} Chunks
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              step="1"
              value={localConfig.top_k}
              onChange={(e) => setLocalConfig({ ...localConfig, top_k: parseInt(e.target.value) })}
              style={{ width: '100%', accentColor: '#10b981', cursor: 'pointer' }}
            />
          </div>

          {/* Document Relevance Acceptance Threshold */}
          <div style={{ marginBottom: '1.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Critic Grader Relevance Threshold:
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#f59e0b', fontWeight: 700 }}>
                {Math.round(localConfig.relevance_threshold * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.20"
              max="0.80"
              step="0.05"
              value={localConfig.relevance_threshold}
              onChange={(e) => setLocalConfig({ ...localConfig, relevance_threshold: parseFloat(e.target.value) })}
              style={{ width: '100%', accentColor: '#f59e0b', cursor: 'pointer' }}
            />
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              If retrieved chunks score below this threshold, the Adaptive Reformulator triggers an automated HyDE expansion loop.
            </div>
          </div>

          {/* Save Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
            {savedMsg && (
              <span style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Check size={14} /> Settings Saved
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 1.25rem',
                borderRadius: '6px',
                background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                border: 'none',
                color: '#fff',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Check size={15} />
              <span>Apply Settings</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
