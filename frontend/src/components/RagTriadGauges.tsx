import React from 'react';
import { 
  ShieldCheck, 
  Target, 
  CheckCircle, 
  AlertTriangle, 
  Shield,
  FileCheck
} from 'lucide-react';
import type { RagTriadMetrics, ClaimAudit } from '../types';

interface RagTriadGaugesProps {
  metrics: RagTriadMetrics;
  claims: ClaimAudit[];
  onSelectChunk?: (chunkId: string) => void;
}

const CircularMetric: React.FC<{ label: string; score: number; color: string; subtitle: string; icon: React.ReactNode }> = ({
  label,
  score,
  color,
  subtitle,
  icon
}) => {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      background: 'rgba(13, 18, 33, 0.6)',
      border: '1px solid var(--border-subtle)',
      borderRadius: '12px',
      padding: '1rem',
      flex: '1 1 200px'
    }}>
      <div style={{ position: 'relative', width: '90px', height: '90px', marginBottom: '0.6rem' }}>
        <svg width="90" height="90" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="45"
            cy="45"
            r={radius}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="7"
            fill="transparent"
          />
          <circle
            cx="45"
            cy="45"
            r={radius}
            stroke={color}
            strokeWidth="7"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {Math.round(score)}%
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.2rem' }}>
        <span style={{ color }}>{icon}</span>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          {label}
        </span>
      </div>
      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        {subtitle}
      </span>
    </div>
  );
};

export const RagTriadGauges: React.FC<RagTriadGaugesProps> = ({
  metrics,
  claims,
  onSelectChunk
}) => {
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Minimal':
        return '#10b981';
      case 'Low':
        return '#06b6d4';
      case 'Moderate':
        return '#f59e0b';
      default:
        return '#ef4444';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#06b6d4';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <ShieldCheck size={20} color="#10b981" />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            RAG Triad & Hallucination Sentinel Audit
          </h3>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.3rem 0.75rem',
          borderRadius: '20px',
          background: `${getRiskColor(metrics.risk_level)}18`,
          border: `1px solid ${getRiskColor(metrics.risk_level)}40`,
          fontSize: '0.76rem',
          fontWeight: 700,
          color: getRiskColor(metrics.risk_level)
        }}>
          <Shield size={13} />
          <span>Hallucination Risk: {metrics.risk_level} ({metrics.hallucination_index}%)</span>
        </div>
      </div>

      {/* 4 Metric Rings */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <CircularMetric
          label="Faithfulness"
          score={metrics.faithfulness}
          color={getScoreColor(metrics.faithfulness)}
          subtitle="Grounded claims in context"
          icon={<ShieldCheck size={14} />}
        />
        <CircularMetric
          label="Context Precision"
          score={metrics.context_precision}
          color={getScoreColor(metrics.context_precision)}
          subtitle="Signal vs noise retrieval ratio"
          icon={<Target size={14} />}
        />
        <CircularMetric
          label="Answer Relevance"
          score={metrics.answer_relevance}
          color={getScoreColor(metrics.answer_relevance)}
          subtitle="Alignment with user intent"
          icon={<CheckCircle size={14} />}
        />
        <CircularMetric
          label="Safety Verdict"
          score={100 - metrics.hallucination_index}
          color={getRiskColor(metrics.risk_level)}
          subtitle={metrics.verdict}
          icon={<FileCheck size={14} />}
        />
      </div>

      {/* Claim Breakdown Inspection Table */}
      {claims.length > 0 && (
        <div>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.6rem' }}>
            Atomic Claim Verification Breakdown:
          </h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ width: '60%' }}>Synthesized Claim Statement</th>
                  <th>Verification Status</th>
                  <th>Grounding Confidence</th>
                  <th>Source Provenance</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim, idx) => {
                  let statusBadge = (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#10b981', fontSize: '0.74rem', fontWeight: 600 }}>
                      <CheckCircle size={12} /> Grounded
                    </span>
                  );
                  if (claim.status === 'PARTIALLY_GROUNDED') {
                    statusBadge = (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#f59e0b', fontSize: '0.74rem', fontWeight: 600 }}>
                        <AlertTriangle size={12} /> Partial
                      </span>
                    );
                  } else if (claim.status === 'UNGROUNDED_FLAGGED') {
                    statusBadge = (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#ef4444', fontSize: '0.74rem', fontWeight: 600 }}>
                        <AlertTriangle size={12} /> Ungrounded
                      </span>
                    );
                  }

                  return (
                    <tr key={idx}>
                      <td style={{ color: 'var(--text-primary)', fontSize: '0.82rem' }}>
                        "{claim.claim}"
                      </td>
                      <td>{statusBadge}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#38bdf8' }}>
                        {Math.round(claim.grounding_confidence * 100)}%
                      </td>
                      <td>
                        {claim.supporting_chunk !== 'N/A' && onSelectChunk ? (
                          <button
                            onClick={() => onSelectChunk(claim.supporting_chunk)}
                            style={{
                              background: 'rgba(6, 182, 212, 0.1)',
                              border: '1px solid rgba(6, 182, 212, 0.3)',
                              color: '#38bdf8',
                              padding: '0.15rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              cursor: 'pointer'
                            }}
                          >
                            {claim.supporting_chunk.slice(0, 18)}...
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{claim.supporting_chunk}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
