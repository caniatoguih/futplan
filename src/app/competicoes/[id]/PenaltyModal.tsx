'use client';

import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

interface Props {
  competitionId: string;
  matchId: string; // CompetitionMatch id
  teamAName: string;
  teamBName: string;
  scoreA: number;
  scoreB: number;
  onClose: () => void;
  onSaved: () => void;
}

export default function PenaltyModal({
  competitionId, matchId, teamAName, teamBName,
  scoreA, scoreB, onClose, onSaved,
}: Props) {
  const [penaltyA, setPenaltyA] = useState(0);
  const [penaltyB, setPenaltyB] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const penaltiesValid = penaltyA !== penaltyB;

  const handleSave = async () => {
    setError('');
    if (!penaltiesValid) {
      setError('Os pênaltis precisam ter valores diferentes para definir o vencedor');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/competitions/${competitionId}/matches/${matchId}/sync`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ penaltyA, penaltyB }),
        }
      );
      if (!res.ok) { const d = await res.json(); throw new Error(d.message); }
      onSaved();
    } catch (e: any) {
      setError(e.message || 'Erro ao registrar pênaltis');
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 202,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', padding: '1rem',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="animate-fade-in"
        style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
          borderRadius: '1.25rem', padding: '2rem', width: '100%', maxWidth: '400px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.45)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 800 }}>🥅 Definir Pênaltis</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '0.2rem' }}>
              {teamAName} × {teamBName}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {/* Synced score (read-only) */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.5rem',
          alignItems: 'center', textAlign: 'center', marginBottom: '1.25rem',
          background: 'var(--bg-primary)', borderRadius: '0.75rem', padding: '0.75rem 1rem',
          border: '1px solid var(--border)',
        }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: '0.04em', marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{teamAName}</div>
            <div style={{ fontSize: '2rem', fontWeight: 900, fontFamily: 'Outfit, monospace', color: 'var(--text-primary)' }}>{scoreA}</div>
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-tertiary)' }}>×</div>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: '0.04em', marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{teamBName}</div>
            <div style={{ fontSize: '2rem', fontWeight: 900, fontFamily: 'Outfit, monospace', color: 'var(--text-primary)' }}>{scoreB}</div>
          </div>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#f59e0b', textAlign: 'center', marginBottom: '1.1rem', fontWeight: 600 }}>
          A partida terminou empatada — informe o placar de pênaltis para definir o vencedor
        </div>

        {error && (
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.65rem 0.85rem', borderRadius: '0.6rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        {/* Penalty inputs */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.75rem',
          alignItems: 'center', marginBottom: '1.25rem',
        }}>
          <input
            type="number" min={0}
            value={penaltyA}
            onChange={e => setPenaltyA(Math.max(0, parseInt(e.target.value) || 0))}
            style={{
              width: '100%', textAlign: 'center', fontSize: '2rem', fontWeight: 900,
              fontFamily: 'Outfit, monospace',
              border: `2px solid ${penaltiesValid ? 'rgba(245,158,11,0.65)' : 'rgba(245,158,11,0.25)'}`,
              borderRadius: '0.75rem', padding: '0.5rem', background: 'var(--bg-primary)',
              color: '#f59e0b', outline: 'none', transition: 'border-color 0.15s',
            }}
          />
          <span style={{ textAlign: 'center', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-tertiary)' }}>×</span>
          <input
            type="number" min={0}
            value={penaltyB}
            onChange={e => setPenaltyB(Math.max(0, parseInt(e.target.value) || 0))}
            style={{
              width: '100%', textAlign: 'center', fontSize: '2rem', fontWeight: 900,
              fontFamily: 'Outfit, monospace',
              border: `2px solid ${penaltiesValid ? 'rgba(245,158,11,0.65)' : 'rgba(245,158,11,0.25)'}`,
              borderRadius: '0.75rem', padding: '0.5rem', background: 'var(--bg-primary)',
              color: '#f59e0b', outline: 'none', transition: 'border-color 0.15s',
            }}
          />
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={onClose} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
          <button
            onClick={handleSave}
            disabled={loading || !penaltiesValid}
            className="btn-primary"
            style={{ flex: 2, opacity: penaltiesValid ? 1 : 0.45, cursor: penaltiesValid ? 'pointer' : 'not-allowed' }}
          >
            {loading ? 'Salvando...' : 'Confirmar Pênaltis'}
          </button>
        </div>
      </div>
    </div>
  );
}
