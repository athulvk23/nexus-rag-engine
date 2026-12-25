import React, { useState, useMemo } from 'react';
import { X, Search, Share2, Info } from 'lucide-react';
import type { KnowledgeGraphData, KGNode } from '../types';

interface KnowledgeGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
  graphData: KnowledgeGraphData;
}

export const KnowledgeGraphModal: React.FC<KnowledgeGraphModalProps> = ({
  isOpen,
  onClose,
  graphData
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNode, setSelectedNode] = useState<KGNode | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  const nodes = useMemo(() => graphData.nodes || [], [graphData.nodes]);
  const edges = graphData.edges || [];

  const filteredNodes = useMemo(() => {
    return nodes.filter(n => {
      const matchesSearch = n.label.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || n.type.toLowerCase() === filterType.toLowerCase();
      return matchesSearch && matchesType;
    });
  }, [nodes, searchTerm, filterType]);

  const nodePositions = useMemo(() => {
    const positions: Record<string, { x: number; y: number }> = {};
    const count = filteredNodes.length;
    const centerX = 400;
    const centerY = 280;
    const radius = 220;

    filteredNodes.forEach((node, i) => {
      const angle = (i / Math.max(1, count)) * 2 * Math.PI;
      const r = radius + ((i % 3) - 1) * 35;
      positions[node.id] = {
        x: centerX + r * Math.cos(angle),
        y: centerY + r * Math.sin(angle)
      };
    });
    return positions;
  }, [filteredNodes]);

  if (!isOpen) return null;

  const getNodeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'entity':
        return '#06b6d4';
      case 'concept':
        return '#8b5cf6';
      case 'extractedconcept':
        return '#38bdf8';
      case 'extractedentity':
        return '#34d399';
      default:
        return '#c084fc';
    }
  };

  const selectedConnections = selectedNode ? edges.filter(
    e => e.source === selectedNode.id || e.target === selectedNode.id
  ) : [];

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
        maxWidth: '1100px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid rgba(139, 92, 246, 0.3)',
        boxShadow: '0 0 40px rgba(139, 92, 246, 0.15)'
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
              background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Share2 size={18} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Knowledge Graph Explorer (Graph RAG)
              </h3>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {nodes.length} Grounded Entities &bull; {edges.length} Semantic Relationship Triples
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

        {/* Toolbar */}
        <div style={{
          padding: '0.75rem 1.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          background: 'rgba(7, 10, 18, 0.6)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '0.35rem 0.75rem',
            flex: '1 1 200px',
            maxWidth: '300px'
          }}>
            <Search size={14} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search entity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Type:</span>
            {['all', 'entity', 'concept'].map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                style={{
                  background: filterType === t ? 'rgba(139, 92, 246, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                  border: filterType === t ? '1px solid #a855f7' : '1px solid var(--border-subtle)',
                  color: filterType === t ? '#c084fc' : 'var(--text-muted)',
                  borderRadius: '4px',
                  padding: '0.2rem 0.6rem',
                  cursor: 'pointer',
                  fontSize: '0.74rem',
                  textTransform: 'capitalize'
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Graph Canvas & Inspector */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: '450px' }}>
          
          <div style={{ flex: 1, background: '#070a12', overflow: 'hidden', position: 'relative' }}>
            <svg width="100%" height="100%" viewBox="0 0 800 560" style={{ cursor: 'grab' }}>
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(148, 163, 184, 0.4)" />
                </marker>
              </defs>

              {edges.map((edge, i) => {
                const srcPos = nodePositions[edge.source];
                const tgtPos = nodePositions[edge.target];
                if (!srcPos || !tgtPos) return null;

                const isConnectedToSelected = selectedNode && (edge.source === selectedNode.id || edge.target === selectedNode.id);
                const strokeColor = isConnectedToSelected ? '#c084fc' : 'rgba(255, 255, 255, 0.12)';
                const strokeWidth = isConnectedToSelected ? 2.5 : 1;

                const midX = (srcPos.x + tgtPos.x) / 2;
                const midY = (srcPos.y + tgtPos.y) / 2;

                return (
                  <g key={i}>
                    <line
                      x1={srcPos.x}
                      y1={srcPos.y}
                      x2={tgtPos.x}
                      y2={tgtPos.y}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      markerEnd="url(#arrow)"
                    />
                    {isConnectedToSelected && (
                      <text
                        x={midX}
                        y={midY - 4}
                        fill="#c084fc"
                        fontSize="9"
                        textAnchor="middle"
                        fontFamily="var(--font-mono)"
                      >
                        {edge.relation}
                      </text>
                    )}
                  </g>
                );
              })}

              {filteredNodes.map(node => {
                const pos = nodePositions[node.id];
                if (!pos) return null;

                const isSelected = selectedNode?.id === node.id;
                const color = getNodeColor(node.type);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNode(node)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r={isSelected ? 16 : 11}
                      fill={color}
                      opacity={isSelected ? 1 : 0.85}
                      stroke={isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.3)'}
                      strokeWidth={isSelected ? 3 : 1.5}
                      style={{ transition: 'all 0.2s ease' }}
                    />
                    <text
                      y={isSelected ? 26 : 20}
                      fill={isSelected ? '#ffffff' : '#cbd5e1'}
                      fontSize={isSelected ? '11' : '9.5'}
                      fontWeight={isSelected ? 700 : 500}
                      textAnchor="middle"
                      fontFamily="var(--font-sans)"
                    >
                      {node.label.length > 20 ? node.label.slice(0, 18) + '...' : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div style={{
            width: '320px',
            borderLeft: '1px solid var(--border-subtle)',
            background: 'rgba(13, 18, 33, 0.7)',
            padding: '1.25rem',
            overflowY: 'auto'
          }}>
            {selectedNode ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  <span style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: getNodeColor(selectedNode.type)
                  }} />
                  <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {selectedNode.type}
                  </span>
                </div>

                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                  {selectedNode.label}
                </h4>

                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: '1.5' }}>
                  Connected in Knowledge Graph with {selectedConnections.length} relational assertion triples.
                </div>

                <h5 style={{ fontSize: '0.8rem', fontWeight: 600, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '0.6rem' }}>
                  Relational Triples:
                </h5>

                {selectedConnections.length === 0 ? (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No direct relations extracted.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {selectedConnections.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '0.5rem',
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '6px',
                          fontSize: '0.75rem'
                        }}
                      >
                        <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{c.source}</span>
                        <span style={{ color: '#c084fc', fontStyle: 'italic', margin: '0 0.35rem' }}>
                          —[{c.relation}]—&gt;
                        </span>
                        <span style={{ color: '#38bdf8', fontWeight: 600 }}>{c.target}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Info size={28} style={{ marginBottom: '0.5rem', opacity: 0.6 }} />
                <p style={{ fontSize: '0.82rem' }}>Click any entity node in the graph to inspect its relationships and factual triples.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
