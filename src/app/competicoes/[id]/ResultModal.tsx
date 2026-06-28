'use client';

import { useState } from 'react';
import { X, Swords, AlertCircle } from 'lucide-react';

interface CMatch {
  id: string;
  teamAName?: string;
  teamBName?: string;
}

interface Props {
  competitionId: string;
  match: CMatch;
  onClose: () => void;
  onSaved: () => void;
}

export default function ResultModal({ competitionId, match, onClose, onSaved }: Props) {
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [penaltyA, setPenaltyA] = useState(0);
  const [penaltyB, setPenaltyB] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isTied = scoreA === scoreB;
  const penaltiesValid = penaltyA !== penaltyB;
  const canConfirm = !isTied || penaltiesValid;

  const handleSave = async () => {
    setError('');
    if (isTied && !penaltiesValid) {
      setError('Os pênaltis precisam ter valores diferentes para definir o vencedor');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/competitions/${competitionId}/matches/${match.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scoreA,
          scoreB,
          penaltyA: isTied ? penaltyA : null,
          penaltyB: isTied ? penaltyB : null,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message); }
      onSaved();
    } catch (e: any) {
      setError(e.message || 'Erro ao salvar resultado');
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      padding: '1rem',
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
        borderRadius: '1.25rem', padding: '2rem', width: '100%', maxWidth: '420px',
        boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
      }}
        className="animate-fade-in"
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Swords size={20} style={{ color: 'var(--accent)' }} />
              Resultado da Partida
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '0.2rem' }}>
              {match.teamAName} × {match.teamBName}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.75rem 1rem', borderRadius: '0.6rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Score inputs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.75rem', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: '0.05em', marginBottom: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {match.teamAName}
            </div>
            <input
              type="number" min={0}
              value={scoreA}
              onChange={e => setScoreA(Math.max(0, parseInt(e.target.value) || 0))}
              style={{
                width: '100%', textAlign: 'center', fontSize: '2.5rem', fontWeight: 900,
                fontFamily: 'Outfit, monospace', border: '2px solid var(--border)',
                borderRadius: '0.75rem', padding: '0.5rem', background: 'var(--bg-primary)',
                color: 'var(--text-primary)', outline: 'none',
              }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
            />
          </div>
          <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-tertiary)', paddingTop: '1.5rem' }}>×</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: '0.05em', marginBottom: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {match.teamBName}
            </div>
            <input
              type="number" min={0}
              value={scoreB}
              onChange={e => setScoreB(Math.max(0, parseInt(e.target.value) || 0))}
              style={{
                width: '100%', textAlign: 'center', fontSize: '2.5rem', fontWeight: 900,
                fontFamily: 'Outfit, monospace', border: '2px solid var(--border)',
                borderRadius: '0.75rem', padding: '0.5rem', background: 'var(--bg-primary)',
                color: 'var(--text-primary)', outline: 'none',
              }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
            />
          </div>
        </div>

        {/* Penalty section — always visible when tied */}
        {isTied && (
          <div style={{
            background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.3)',
            borderRadius: '0.85rem', padding: '1rem 1rem 1.1rem', marginBottom: '1.25rem',
          }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f59e0b', textAlign: 'center', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              🥅 Pênaltis obrigatórios — mata-mata não pode terminar empatado
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.75rem', alignItems: 'center' }}>
              <input
                type="number" min={0}
                value={penaltyA}
                onChange={e => setPenaltyA(Math.max(0, parseInt(e.target.value) || 0))}
                style={{
                  width: '100%', textAlign: 'center', fontSize: '1.75rem', fontWeight: 900,
                  fontFamily: 'Outfit, monospace',
                  border: `2px solid ${penaltiesValid ? 'rgba(245,158,11,0.6)' : 'rgba(245,158,11,0.25)'}`,
                  borderRadius: '0.65rem', padding: '0.4rem', background: 'var(--bg-primary)', color: '#f59e0b',
                  outline: 'none', transition: 'border-color 0.15s',
                }}
              />
              <span style={{ textAlign: 'center', fontWeight: 800, color: 'var(--text-tertiary)' }}>×</span>
              <input
                type="number" min={0}
                value={penaltyB}
                onChange={e => setPenaltyB(Math.max(0, parseInt(e.target.value) || 0))}
                style={{
                  width: '100%', textAlign: 'center', fontSize: '1.75rem', fontWeight: 900,
                  fontFamily: 'Outfit, monospace',
                  border: `2px solid ${penaltiesValid ? 'rgba(245,158,11,0.6)' : 'rgba(245,158,11,0.25)'}`,
                  borderRadius: '0.65rem', padding: '0.4rem', background: 'var(--bg-primary)', color: '#f59e0b',
                  outline: 'none', transition: 'border-color 0.15s',
                }}
              />
            </div>
            {!penaltiesValid && (
              <div style={{ fontSize: '0.73rem', color: '#f59e0b', textAlign: 'center', marginTop: '0.6rem', opacity: 0.8 }}>
                Informe valores diferentes para definir o vencedor
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={onClose} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
          <button
            onClick={handleSave}
            disabled={loading || !canConfirm}
            className="btn-primary"
            style={{ flex: 2, opacity: canConfirm ? 1 : 0.45, cursor: canConfirm ? 'pointer' : 'not-allowed' }}
          >
            {loading ? 'Salvando...' : 'Confirmar Resultado'}
          </button>
        </div>
      </div>
    </div>
  );
}
