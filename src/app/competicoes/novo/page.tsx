'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { ArrowLeft, Swords, Users, ChevronRight, Plus, Trash2 } from 'lucide-react';

const FORMATS = [
  { value: 2,  label: '2 Times',  desc: 'Final direta', rounds: '1 rodada' },
  { value: 4,  label: '4 Times',  desc: 'Semi + Final', rounds: '2 rodadas' },
  { value: 8,  label: '8 Times',  desc: 'Quartas + Semi + Final', rounds: '3 rodadas' },
  { value: 16, label: '16 Times', desc: 'Oitavas + Quartas + Semi + Final', rounds: '4 rodadas' },
];

export default function NovaCompeticaoPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [format, setFormat] = useState<number>(4);
  const [teams, setTeams] = useState<string[]>(['', '', '', '']);
  const [availableTeams, setAvailableTeams] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/login');
    fetch('/api/teams').then(r => r.json()).then(d => setAvailableTeams(Array.isArray(d) ? d : []));
  }, [status, router]);

  // Adjust teams array when format changes
  const handleFormatChange = (f: number) => {
    setFormat(f);
    setTeams(Array.from({ length: f }, (_, i) => teams[i] ?? ''));
  };

  const updateTeam = (idx: number, value: string) => {
    setTeams(prev => { const next = [...prev]; next[idx] = value; return next; });
  };

  const handleSubmit = async () => {
    setError('');
    const filled = teams.filter(t => t.trim());
    if (!name.trim()) { setError('Informe o nome da competição'); return; }
    if (filled.length !== format) { setError(`Preencha os ${format} times`); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/competitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), format, teams: teams.map(t => t.trim()) }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message); }
      const comp = await res.json();
      router.push(`/competicoes/${comp.id}`);
    } catch (e: any) {
      setError(e.message || 'Erro ao criar competição');
      setLoading(false);
    }
  };

  if (status === 'loading') return null;

  // Bracket preview pairs for step 1
  const bracketPairs = Array.from({ length: format / 2 }, (_, i) => [i * 2 + 1, i * 2 + 2]);

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '760px', margin: '3rem auto', padding: '0 1.5rem' }}>

        <Link href="/competicoes" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          <ArrowLeft size={18} /> Voltar para Competições
        </Link>

        {/* Step indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2.5rem' }}>
          {[1, 2].map(s => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: '0.85rem',
                backgroundColor: step >= s ? 'var(--accent)' : 'var(--bg-tertiary)',
                color: step >= s ? 'white' : 'var(--text-tertiary)',
                transition: 'all 0.3s ease',
              }}>{s}</div>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: step === s ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                {s === 1 ? 'Configuração' : 'Times'}
              </span>
              {s < 2 && <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />}
            </div>
          ))}
        </div>

        <div className="premium-card animate-fade-in">

          {/* ── STEP 1: Name + Format ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              <div style={{ textAlign: 'center' }}>
                <Swords size={44} style={{ color: 'var(--accent)', margin: '0 auto 0.75rem' }} />
                <h2 style={{ marginBottom: '0.3rem' }}>Nova Competição</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Defina o nome e o formato do torneio</p>
              </div>

              {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontSize: '0.9rem' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Nome da Competição</label>
                <input
                  className="input-field"
                  placeholder="Ex: Copa da Pelada 2026"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', marginBottom: '0.75rem' }}>
                  Formato do Torneio
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {FORMATS.map(f => (
                    <button key={f.value} onClick={() => handleFormatChange(f.value)} style={{
                      padding: '1rem', borderRadius: '0.85rem', border: '2px solid',
                      borderColor: format === f.value ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: format === f.value ? 'rgba(34,197,94,0.08)' : 'var(--bg-secondary)',
                      cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s ease',
                    }}>
                      <div style={{ fontWeight: 800, fontSize: '1.1rem', color: format === f.value ? 'var(--accent)' : 'var(--text-primary)', fontFamily: 'Outfit, sans-serif' }}>
                        {f.label}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{f.desc}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: '0.15rem', fontWeight: 600 }}>{f.rounds}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mini bracket preview */}
              <div style={{ background: 'var(--bg-secondary)', borderRadius: '0.75rem', padding: '1rem 1.25rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-tertiary)', marginBottom: '0.75rem' }}>
                  Prévia do Chaveamento
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {bracketPairs.map(([a, b]) => (
                    <div key={a} style={{
                      background: 'var(--card-bg)', border: '1px solid var(--border)',
                      borderRadius: '0.5rem', padding: '0.4rem 0.75rem',
                      fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)',
                    }}>
                      {a}º × {b}º
                    </div>
                  ))}
                </div>
              </div>

              <button className="btn-primary" onClick={() => { setError(''); if (!name.trim()) { setError('Informe o nome'); return; } setStep(2); }}>
                Próximo: Definir Times <ChevronRight size={18} />
              </button>
            </div>
          )}

          {/* ── STEP 2: Teams ── */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              <div style={{ textAlign: 'center' }}>
                <Users size={44} style={{ color: 'var(--accent)', margin: '0 auto 0.75rem' }} />
                <h2 style={{ marginBottom: '0.3rem' }}>Participantes</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Insira os {format} times do torneio <strong>{name}</strong>
                </p>
              </div>

              {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontSize: '0.9rem' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: format >= 8 ? '1fr 1fr' : '1fr', gap: '0.75rem' }}>
                {teams.map((t, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {i + 1}º Time
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        className="input-field"
                        placeholder={`Nome do ${i + 1}º time`}
                        value={t}
                        onChange={e => updateTeam(i, e.target.value)}
                        list={`teams-list-${i}`}
                        style={{ flex: 1 }}
                      />
                      <datalist id={`teams-list-${i}`}>
                        {availableTeams.map(at => <option key={at.id} value={at.name} />)}
                      </datalist>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button className="btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                  <ArrowLeft size={18} /> Voltar
                </button>
                <button className="btn-primary" onClick={handleSubmit} disabled={loading} style={{ flex: 2 }}>
                  {loading ? 'Criando...' : (
                    <><Swords size={18} /> Criar Competição</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
