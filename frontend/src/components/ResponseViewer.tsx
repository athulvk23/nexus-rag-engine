import React, { useState } from 'react';
import { 
  Copy, 
  Check, 
  Download, 
  Sparkles, 
  BookOpen
} from 'lucide-react';
import type { Citation } from '../types';

interface ResponseViewerProps {
  markdown: string;
  citations: Citation[];
  engineMode: string;
  confidenceScore: number;
  onSelectCitation: (citation: Citation) => void;
}

export const ResponseViewer: React.FC<ResponseViewerProps> = ({
  markdown,
  citations,
  engineMode,
  confidenceScore,
  onSelectCitation
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus_rag_synthesis_${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const renderFormattedMarkdown = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let inTable = false;
    let tableRows: string[][] = [];
    let tableKey = 0;

    const flushTable = () => {
      if (tableRows.length > 0) {
        const headerRow = tableRows[0];
        const bodyRows = tableRows.slice(1);
        elements.push(
          <div key={`table-${tableKey++}`} style={{ overflowX: 'auto', margin: '1rem 0' }}>
            <table>
              <thead>
                <tr>
                  {headerRow.map((cell, cIdx) => (
                    <th key={cIdx}>{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableRows = [];
      }
      inTable = false;
    };

    const renderTextWithCitations = (lineStr: string) => {
      const parts = lineStr.split(/(\[Source\s+\d+\])/g);
      return parts.map((part, pIdx) => {
        const match = part.match(/\[Source\s+(\d+)\]/);
        if (match) {
          const citNum = parseInt(match[1]);
          const citObj = citations[citNum - 1];
          return (
            <button
              key={pIdx}
              className="citation-chip"
              onClick={() => citObj && onSelectCitation(citObj)}
              title={citObj ? `${citObj.doc_title} (Click to inspect source)` : 'Source'}
            >
              <BookOpen size={11} />
              {part}
            </button>
          );
        }

        return <span key={pIdx} dangerouslySetInnerHTML={{
          __html: part
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
        }} />;
      });
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line.startsWith('|') && line.endsWith('|')) {
        if (line.includes('---')) {
          continue;
        }
        inTable = true;
        const cells = line.split('|').map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      if (line.startsWith('### ')) {
        elements.push(
          <h3 key={i}>
            {renderTextWithCitations(line.replace('### ', ''))}
          </h3>
        );
      } else if (line.startsWith('#### ')) {
        elements.push(
          <h4 key={i}>
            {renderTextWithCitations(line.replace('#### ', ''))}
          </h4>
        );
      } else if (line.startsWith('- ')) {
        elements.push(
          <li key={i} style={{ marginLeft: '1.4rem', marginBottom: '0.4rem' }}>
            {renderTextWithCitations(line.replace('- ', ''))}
          </li>
        );
      } else if (line.match(/^\d+\.\s/)) {
        elements.push(
          <li key={i} style={{ marginLeft: '1.4rem', marginBottom: '0.5rem' }}>
            {renderTextWithCitations(line.replace(/^\d+\.\s/, ''))}
          </li>
        );
      } else if (line.length > 0) {
        elements.push(
          <p key={i} style={{ marginBottom: '0.85rem' }}>
            {renderTextWithCitations(line)}
          </p>
        );
      }
    }

    if (inTable) {
      flushTable();
    }

    return elements;
  };

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
      {/* Header bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '0.9rem',
        borderBottom: '1px solid var(--border-subtle)',
        marginBottom: '1.25rem',
        flexWrap: 'wrap',
        gap: '0.75rem'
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
            <Sparkles size={18} color="#ffffff" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Grounded Consensus Synthesis
            </h3>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Synthesized by <strong>{engineMode}</strong> &bull; Confidence: <strong>{Math.round(confidenceScore * 100)}%</strong>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={handleCopy}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.75rem',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              fontSize: '0.78rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy Response'}</span>
          </button>

          <button
            onClick={handleDownload}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.75rem',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              fontSize: '0.78rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Download size={14} />
            <span>Export .MD</span>
          </button>
        </div>
      </div>

      {/* Citations Quick Bar */}
      {citations.length > 0 && (
        <div style={{
          padding: '0.65rem 0.9rem',
          borderRadius: '8px',
          background: 'rgba(6, 182, 212, 0.06)',
          border: '1px solid rgba(6, 182, 212, 0.2)',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap'
        }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Verified Citations:
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            {citations.map((c, i) => (
              <button
                key={i}
                className="citation-chip"
                onClick={() => onSelectCitation(c)}
              >
                <BookOpen size={11} />
                {c.citation_id}: {c.doc_title.slice(0, 24)}...
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Markdown Body */}
      <div className="markdown-body">
        {renderFormattedMarkdown(markdown)}
      </div>
    </div>
  );
};
