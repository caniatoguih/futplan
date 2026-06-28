'use client';

import { useState, useEffect } from 'react';
import { X, Calendar, MapPin, Clock, AlertCircle } from 'lucide-react';

interface Props {
  competitionId: string;
  matchId: string; // CompetitionMatch id
  teamA: string;
  teamB: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function ScheduleModal({ competitionId, matchId, teamA, teamB, onClose, onSaved }: Props) {
  const [venues, setVenues] = useState<{ id: string; name: string }[]>([]);
  const [venueId, setVenueId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/venues').then(r => r.json()).then(d => setVenues(Array.isArray(d) ? d : []));
  }, []);

  const handleSave = async () => {
    setError('');
    if (!venueId || !date || !time) { setError('Preencha todos os campos'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/competitions/${competitionId}/matches/${matchId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: new Date(`${date}T${time}`).toISOString(), venueId }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message); }
      onSaved();
    } catch (e: any) {
      setError(e.message || 'Erro ao agendar');
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 201,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', padding: '1rem',
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="animate-fade-in" style={{
        background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
        borderRadius: '1.25rem', padding: '2rem', width: '100%', maxWidth: '400px',
        boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={18} style={{ color: 'var(--accent)' }} /> Agendar Partida
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '0.25rem' }}>
              {teamA} × {teamB}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)' }}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.75rem', borderRadius: '0.6rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Data</label>
              <div style={{ position: 'relative' }}>
                <Calendar size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                <input type="date" className="input-field" style={{ paddingLeft: '2.25rem' }}
                  value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Horário</label>
              <div style={{ position: 'relative' }}>
                <Clock size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                <input type="time" className="input-field" style={{ paddingLeft: '2.25rem' }}
                  value={time} onChange={e => setTime(e.target.value)} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Local</label>
            <div style={{ position: 'relative' }}>
              <MapPin size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <select className="input-field" style={{ paddingLeft: '2.25rem' }}
                value={venueId} onChange={e => setVenueId(e.target.value)}>
                <option value="">Selecione o local...</option>
                {venues.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
            <button onClick={onClose} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
            <button onClick={handleSave} disabled={loading} className="btn-primary" style={{ flex: 2 }}>
              {loading ? 'Agendando...' : <><Calendar size={16} /> Agendar</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
