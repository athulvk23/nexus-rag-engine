import React from 'react';
import { X, BookOpen } from 'lucide-react';
import type { Citation, DocumentChunk } from '../types';

interface SourceCitationModalProps {
  citation: Citation | null;
  chunk: DocumentChunk | null;
  onClose: () => void;
}

export const SourceCitationModal: React.FC<SourceCitationModalProps> = ({
  citation,
  chunk,
  onClose
}) => {
  if (!citation && !chunk) return null;

  const title = citation?.doc_title || chunk?.doc_title || 'Document Source';
  const chunkId = citation?.chunk_id || chunk?.chunk_id || 'Chunk';
  const text = chunk?.text || citation?.snippet || '';
  const score = citation?.score || chunk?.score || 0.0;
  const dense = citation?.dense_score || chunk?.dense_score || 0.0;
  const sparse = citation?.sparse_score || chunk?.sparse_score || 0.0;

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
        maxWidth: '700px',
        maxHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid rgba(6, 182, 212, 0.4)',
        boxShadow: '0 0 40px rgba(6, 182, 212, 0.2)'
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
              <BookOpen size={18} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {citation?.citation_id ? `Source Verification: ${citation.citation_id}` : 'Source Chunk Details'}
              </h3>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {title}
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

        {/* Retrieval Score Badges */}
        <div style={{
          padding: '0.75rem 1.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          gap: '1rem',
          background: 'rgba(7, 10, 18, 0.5)',
          flexWrap: 'wrap'
        }}>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Combined Score: <strong style={{ color: '#38bdf8' }}>{Math.round(score * 100)}%</strong>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Dense Cosine: <strong style={{ color: '#818cf8' }}>{Math.round(dense * 100)}%</strong>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Sparse BM25: <strong style={{ color: '#34d399' }}>{Math.round(sparse * 100)}%</strong>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Chunk ID: <code>{chunkId}</code>
          </div>
        </div>

        {/* Passage Text */}
        <div style={{
          padding: '1.5rem',
          overflowY: 'auto',
          lineHeight: '1.7',
          color: '#e2e8f0',
          fontSize: '0.9rem',
          background: '#080d1a',
          whiteSpace: 'pre-wrap'
        }}>
          {text}
        </div>

        {/* Footer */}
        <div style={{
          padding: '0.85rem 1.5rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'flex-end',
          background: 'rgba(13, 18, 33, 0.9)'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '0.45rem 1rem',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
