import React, { useState, useEffect } from 'react';
import { X, Upload, FileText, CheckCircle, Database, RefreshCw, AlertCircle } from 'lucide-react';
import type { IngestedDocument } from '../types';

interface DocumentManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDocumentUploaded: () => void;
}

export const DocumentManagerModal: React.FC<DocumentManagerModalProps> = ({
  isOpen,
  onClose,
  onDocumentUploaded
}) => {
  const [documents, setDocuments] = useState<IngestedDocument[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [strategy, setStrategy] = useState<'paragraph_semantic' | 'fixed_overlap'>('paragraph_semantic');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<IngestedDocument | null>(null);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
        if (data.documents?.length > 0 && !selectedDoc) {
          setSelectedDoc(data.documents[0]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch documents', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDocuments();
    }
  }, [isOpen]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadMsg(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', docTitle || selectedFile.name);
    formData.append('strategy', strategy);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        setUploadMsg({ text: `Ingested successfully! Created ${data.chunks_created} vector chunks.` });
        setSelectedFile(null);
        setDocTitle('');
        await fetchDocuments();
        onDocumentUploaded();
      } else {
        const err = await res.json();
        setUploadMsg({ text: `Upload failed: ${err.detail || 'Unknown error'}`, error: true });
      }
    } catch (e: any) {
      setUploadMsg({ text: `Upload error: ${e.message}`, error: true });
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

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
        maxWidth: '1000px',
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
              background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Database size={18} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Corpus & Vector Index Manager
              </h3>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {documents.length} Ingested Documents &bull; Full-Text BM25 & Dense Semantic Chunks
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

        {/* Upload Form Box */}
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'rgba(7, 10, 18, 0.5)'
        }}>
          <form onSubmit={handleFileUpload} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.78rem',
              color: '#38bdf8'
            }}>
              <Upload size={14} />
              <span>{selectedFile ? selectedFile.name : 'Choose File (PDF, TXT, MD, CSV)'}</span>
              <input
                type="file"
                accept=".txt,.md,.pdf,.json,.csv"
                onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                style={{ display: 'none' }}
              />
            </label>

            <input
              type="text"
              placeholder="Document Title (optional)"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.78rem',
                color: 'var(--text-primary)',
                outline: 'none',
                flex: '1 1 180px'
              }}
            />

            <select
              value={strategy}
              onChange={(e: any) => setStrategy(e.target.value)}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="paragraph_semantic">Paragraph Semantic Chunking</option>
              <option value="fixed_overlap">Fixed Window (500 chars / 80 overlap)</option>
            </select>

            <button
              type="submit"
              disabled={!selectedFile || isUploading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 1rem',
                borderRadius: '6px',
                background: selectedFile ? 'linear-gradient(135deg, #06b6d4, #3b82f6)' : 'rgba(255, 255, 255, 0.1)',
                color: '#fff',
                fontSize: '0.8rem',
                fontWeight: 600,
                border: 'none',
                cursor: selectedFile && !isUploading ? 'pointer' : 'not-allowed',
                opacity: selectedFile && !isUploading ? 1 : 0.5
              }}
            >
              {isUploading ? <RefreshCw size={14} className="spin" /> : <Upload size={14} />}
              <span>{isUploading ? 'Ingesting...' : 'Ingest Document'}</span>
            </button>
          </form>

          {uploadMsg && (
            <div style={{
              marginTop: '0.6rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.78rem',
              color: uploadMsg.error ? '#ef4444' : '#10b981'
            }}>
              {uploadMsg.error ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
              <span>{uploadMsg.text}</span>
            </div>
          )}
        </div>

        {/* Content Explorer: Left Docs List, Right Chunks Viewer */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          
          {/* Docs List */}
          <div style={{
            width: '320px',
            borderRight: '1px solid var(--border-subtle)',
            background: 'rgba(10, 14, 26, 0.5)',
            overflowY: 'auto',
            padding: '0.75rem'
          }}>
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.04em', display: 'block', marginBottom: '0.5rem' }}>
              Indexed Documents ({documents.length})
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {documents.map((doc) => {
                const isSel = selectedDoc?.doc_id === doc.doc_id;
                return (
                  <div
                    key={doc.doc_id}
                    onClick={() => setSelectedDoc(doc)}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      background: isSel ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      border: isSel ? '1px solid #06b6d4' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                      <FileText size={14} color={isSel ? '#38bdf8' : '#94a3b8'} />
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {doc.doc_title}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      <span>{doc.chunk_count} chunks</span>
                      <span>&bull;</span>
                      <span>{doc.total_tokens} tokens</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chunks Inspector */}
          <div style={{ flex: 1, padding: '1.25rem', overflowY: 'auto', background: 'rgba(13, 18, 33, 0.6)' }}>
            {selectedDoc ? (
              <div>
                <div style={{ marginBottom: '1rem' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedDoc.doc_title}
                  </h4>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Doc ID: <code>{selectedDoc.doc_id}</code> &bull; Total Chunks: {selectedDoc.chunk_count}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedDoc.chunks.map((c) => (
                    <div
                      key={c.chunk_id}
                      style={{
                        padding: '0.85rem',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#38bdf8' }}>
                          Chunk #{c.index} &bull; {c.chunk_id}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {c.token_count} words
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.5' }}>
                        {c.snippet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                Select a document to inspect its vector chunks.
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
