'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { Trophy, Plus, Users, CheckCircle, Clock, Play, Swords } from 'lucide-react';

interface Competition {
  id: string;
  name: string;
  format: number;
  status: string;
  createdAt: string;
  createdBy: { name: string; image?: string };
  _count: { matches: number };
}

const statusLabel: Record<string, { label: string; color: string }> = {
  PENDING:  { label: 'Aguardando', color: '#f59e0b' },
  ACTIVE:   { label: 'Em andamento', color: '#22c55e' },
  FINISHED: { label: 'Encerrada', color: '#94a3b8' },
};

export default function CompeticoesPage() {
  const { data: session } = useSession();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/competitions')
      .then(r => r.json())
      .then(d => setCompetitions(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '900px', margin: '3rem auto', padding: '0 1.5rem' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Swords size={28} style={{ color: 'var(--accent)' }} />
              Competições
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Torneios eliminatórios mata-mata
            </p>
          </div>
          {session && (
            <Link href="/competicoes/novo" className="btn-primary">
              <Plus size={18} /> Nova Competição
            </Link>
          )}
        </div>

        {/* List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-tertiary)' }}>Carregando...</div>
        ) : competitions.length === 0 ? (
          <div className="premium-card" style={{ textAlign: 'center', padding: '5rem 2rem' }}>
            <Trophy size={52} style={{ color: 'var(--text-tertiary)', margin: '0 auto 1rem' }} />
            <h3 style={{ marginBottom: '0.5rem' }}>Nenhuma competição criada</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Crie o primeiro torneio mata-mata da pelada!
            </p>
            {session && (
              <Link href="/competicoes/novo" className="btn-primary">
                <Plus size={18} /> Criar Competição
              </Link>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {competitions.map(c => {
              const st = statusLabel[c.status] ?? statusLabel.PENDING;
              return (
                <Link key={c.id} href={`/competicoes/${c.id}`} style={{ display: 'block' }}>
                  <div className="premium-card animate-fade-in" style={{ padding: '1.25rem 1.75rem', transition: 'all 0.2s ease' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = 'var(--accent)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'var(--glass-border)'; }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                          <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{c.name}</h2>
                          <span style={{
                            fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase',
                            letterSpacing: '0.06em', padding: '0.2rem 0.55rem', borderRadius: '0.4rem',
                            backgroundColor: `${st.color}18`, color: st.color, border: `1px solid ${st.color}40`,
                          }}>{st.label}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Users size={13} style={{ color: 'var(--accent)' }} />
                            {c.format} times · {Math.log2(c.format) | 0} rodadas
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Trophy size={13} style={{ color: 'var(--accent)' }} />
                            {c._count.matches} partidas geradas
                          </span>
                          {c.createdBy?.name && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                              por {c.createdBy.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <span style={{
                        fontSize: '1.6rem', fontWeight: 900, fontFamily: 'Outfit, sans-serif',
                        color: 'var(--accent)', opacity: 0.3,
                      }}>{c.format}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
