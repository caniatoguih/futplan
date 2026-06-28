'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  Trophy, Users, MapPin, Play, Calendar, Clock, Activity,
  Target, Star, Zap, ChevronRight, Plus, TrendingUp, Award,
  User as UserIcon, Shield, Swords
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Match {
  id: string;
  date: string;
  status: 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED';
  scoreA: number;
  scoreB: number;
  teamAName?: string;
  teamBName?: string;
  teamA?: { name: string };
  teamB?: { name: string };
  venue?: { name: string; address: string };
  _count?: { players: number };
}

interface UserProfile {
  name: string;
  image?: string;
  position?: string;
  goals: number;
  assists: number;
  matchesPlayed: number;
}

interface TopScorer {
  id: string;
  name: string;
  image?: string;
  position?: string;
  goals: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function formatMatchDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${weekdays[d.getDay()]}, ${d.getDate()} de ${months[d.getMonth()]} às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function calcOVR(goals: number, assists: number, matchesPlayed: number) {
  const g = Math.min(goals * 3, 40);
  const a = Math.min(assists * 2, 25);
  const m = Math.min(matchesPlayed * 1.5, 35);
  return Math.min(Math.round(50 + g + a + m), 99);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LiveMatchCard({ match }: { match: Match }) {
  return (
    <Link href={`/partidas/${match.id}/live`} style={{ display: 'block' }}>
      <div style={{
        background: 'linear-gradient(135deg, rgba(239,68,68,0.12), rgba(239,68,68,0.04))',
        border: '1.5px solid rgba(239,68,68,0.35)',
        borderRadius: '1rem',
        padding: '1.25rem 1.5rem',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
      }}
        onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
        onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block' }} className="pulse-live" />
          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#ef4444', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Ao Vivo</span>
          {match.venue && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginLeft: 'auto' }}>
              <MapPin size={11} style={{ display: 'inline', marginRight: 3 }} />{match.venue.name}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <span style={{ fontWeight: 700, fontSize: '1rem', flex: 1, textAlign: 'right' }}>
            {match.teamAName || match.teamA?.name || 'Time A'}
          </span>
          <div style={{
            fontFamily: 'monospace', fontSize: '1.5rem', fontWeight: 800,
            background: 'rgba(239,68,68,0.15)', padding: '0.3rem 0.8rem',
            borderRadius: '0.5rem', color: '#ef4444', letterSpacing: '0.05em',
            border: '1px solid rgba(239,68,68,0.25)'
          }}>
            {match.scoreA} – {match.scoreB}
          </div>
          <span style={{ fontWeight: 700, fontSize: '1rem', flex: 1 }}>
            {match.teamBName || match.teamB?.name || 'Time B'}
          </span>
        </div>
      </div>
    </Link>
  );
}

function ScheduledMatchCard({ match }: { match: Match }) {
  return (
    <Link href={`/partidas/${match.id}`} style={{ display: 'block' }}>
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--glass-border)',
        borderRadius: '1rem',
        padding: '1.1rem 1.4rem',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
      }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'var(--accent)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
              {match.teamAName || match.teamA?.name || 'Time A'}
              <span style={{ fontWeight: 400, color: 'var(--text-tertiary)', margin: '0 0.4rem', fontSize: '0.85rem' }}>vs</span>
              {match.teamBName || match.teamB?.name || 'Time B'}
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Clock size={12} style={{ color: 'var(--accent)' }} />
                {formatMatchDate(match.date)}
              </span>
              {match.venue && (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <MapPin size={12} style={{ color: 'var(--accent)' }} />
                  {match.venue.name}
                </span>
              )}
              {match._count && (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Users size={12} />
                  {match._count.players} confirmados
                </span>
              )}
            </div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        </div>
      </div>
    </Link>
  );
}

function RecentMatchCard({ match }: { match: Match }) {
  return (
    <Link href={`/partidas/${match.id}`} style={{ display: 'block' }}>
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--glass-border)',
        borderRadius: '1rem',
        padding: '1rem 1.4rem',
        opacity: 0.85,
        transition: 'all 0.2s ease',
      }}
        onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '0.85'; e.currentTarget.style.transform = 'none'; }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span>{match.teamAName || match.teamA?.name || 'Time A'}</span>
              <span style={{
                fontFamily: 'monospace', fontSize: '0.95rem', fontWeight: 800,
                backgroundColor: 'var(--bg-tertiary)', padding: '0.1rem 0.5rem',
                borderRadius: '0.35rem', border: '1px solid var(--border)'
              }}>
                {match.scoreA} – {match.scoreB}
              </span>
              <span>{match.teamBName || match.teamB?.name || 'Time B'}</span>
            </div>
            {match.venue && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem', display: 'block' }}>
                {match.venue.name} · {formatMatchDate(match.date)}
              </span>
            )}
          </div>
          <span style={{
            fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-tertiary)',
            border: '1px solid var(--border)', padding: '0.2rem 0.5rem',
            borderRadius: '0.35rem'
          }}>
            {match.status === 'CANCELLED' ? 'Cancelado' : 'Encerrado'}
          </span>
        </div>
      </div>
    </Link>
  );
}

// ─── Feed view (authenticated) ────────────────────────────────────────────────
function FeedPage({ session }: { session: any }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [topScorers, setTopScorers] = useState<TopScorer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/matches').then(r => r.json()),
      fetch('/api/users/profile').then(r => r.json()),
      fetch('/api/users/leaderboard').then(r => r.json()),
    ]).then(([m, p, l]) => {
      setMatches(Array.isArray(m) ? m : []);
      setProfile(p);
      setTopScorers(l.scorers?.slice(0, 5) || []);
    }).finally(() => setLoading(false));
  }, []);

  const live = matches.filter(m => m.status === 'LIVE');
  const upcoming = matches.filter(m => m.status === 'SCHEDULED').slice(0, 6);
  const recent = matches.filter(m => m.status === 'FINISHED' || m.status === 'CANCELLED').slice(0, 4);

  const ovr = profile ? calcOVR(profile.goals, profile.assists, profile.matchesPlayed) : 0;
  const firstName = session?.user?.name?.split(' ')[0] || 'Jogador';

  const positionColors: Record<string, string> = {
    Atacante: '#ef4444', Meio: '#f59e0b', Zagueiro: '#3b82f6', Goleiro: '#8b5cf6',
    'Meia-atacante': '#f97316', Lateral: '#06b6d4',
  };
  const posColor = profile?.position ? (positionColors[profile.position] || 'var(--accent)') : 'var(--accent)';

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>

        {/* Welcome bar */}
        <div className="animate-fade-in" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem'
        }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: '0.2rem' }}>
              Olá, <span className="text-gradient">{firstName}! 👋</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              {live.length > 0
                ? `🔴 ${live.length} partida${live.length > 1 ? 's' : ''} acontecendo agora!`
                : upcoming.length > 0
                  ? `${upcoming.length} partida${upcoming.length > 1 ? 's' : ''} agendada${upcoming.length > 1 ? 's' : ''} em breve`
                  : 'Nenhuma partida agendada por enquanto'}
            </p>
          </div>
          <Link href="/partidas/novo" className="btn-primary">
            <Plus size={18} />
            Agendar Partida
          </Link>
        </div>

        {/* 2-column layout */}
        <div className="feed-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }}>

          {/* ── LEFT: Feed ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

            {/* Live matches */}
            {live.length > 0 && (
              <section className="animate-fade-in">
                <h2 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <Activity size={16} /> Em Andamento
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {live.map(m => <LiveMatchCard key={m.id} match={m} />)}
                </div>
              </section>
            )}

            {/* Upcoming */}
            {upcoming.length > 0 && (
              <section className="animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h2 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={16} style={{ color: 'var(--accent)' }} /> Próximas Partidas
                  </h2>
                  <Link href="/partidas" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Ver todas <ChevronRight size={14} />
                  </Link>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {upcoming.map(m => <ScheduledMatchCard key={m.id} match={m} />)}
                </div>
              </section>
            )}

            {/* Empty state */}
            {!loading && live.length === 0 && upcoming.length === 0 && (
              <div style={{
                textAlign: 'center', padding: '4rem 2rem',
                background: 'var(--card-bg)', border: '1px solid var(--glass-border)',
                borderRadius: '1.5rem'
              }}>
                <Calendar size={52} style={{ color: 'var(--text-tertiary)', margin: '0 auto 1rem' }} />
                <h3 style={{ marginBottom: '0.5rem' }}>Sem partidas agendadas</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                  Que tal organizar uma pelada agora?
                </p>
                <Link href="/partidas/novo" className="btn-primary">
                  <Plus size={18} /> Agendar Partida
                </Link>
              </div>
            )}

            {loading && (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                Carregando feed...
              </div>
            )}

            {/* Recent results */}
            {recent.length > 0 && (
              <section className="animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h2 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Trophy size={16} /> Resultados Recentes
                  </h2>
                  <Link href="/partidas" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Ver todos <ChevronRight size={14} />
                  </Link>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {recent.map(m => <RecentMatchCard key={m.id} match={m} />)}
                </div>
              </section>
            )}
          </div>

          {/* ── RIGHT: Sidebar ── */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            {/* Player Card */}
            {profile && (
              <div className="animate-fade-in" style={{
                background: 'linear-gradient(135deg, var(--bg-tertiary), var(--card-bg))',
                border: '1px solid var(--glass-border)',
                borderRadius: '1.25rem',
                overflow: 'hidden',
              }}>
                {/* Header strip */}
                <div style={{
                  background: `linear-gradient(135deg, ${posColor}22, ${posColor}08)`,
                  borderBottom: `1px solid ${posColor}30`,
                  padding: '1.1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%',
                    border: `2px solid ${posColor}`,
                    overflow: 'hidden',
                    backgroundColor: 'var(--bg-tertiary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {profile.image
                      ? <img src={profile.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <UserIcon size={22} style={{ color: 'var(--text-tertiary)' }} />
                    }
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {profile.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.15rem' }}>
                      {profile.position && (
                        <span style={{
                          fontSize: '0.65rem', fontWeight: 700, padding: '0.15rem 0.45rem',
                          borderRadius: '0.35rem', backgroundColor: `${posColor}22`,
                          color: posColor, textTransform: 'uppercase', letterSpacing: '0.05em',
                        }}>
                          {profile.position}
                        </span>
                      )}
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 800, color: 'var(--accent)',
                        display: 'flex', alignItems: 'center', gap: '0.2rem'
                      }}>
                        <Zap size={11} fill="var(--accent)" /> OVR {ovr}
                      </span>
                    </div>
                  </div>
                  <Link href="/perfil" style={{
                    fontSize: '0.7rem', color: 'var(--text-tertiary)', fontWeight: 600,
                    padding: '0.3rem 0.6rem', borderRadius: '0.5rem',
                    border: '1px solid var(--border)', flexShrink: 0,
                  }}>
                    Editar
                  </Link>
                </div>

                {/* Stats row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '0.85rem 1.25rem' }}>
                  {[
                    { icon: <Target size={14} />, label: 'Gols', value: profile.goals },
                    { icon: <Star size={14} />, label: 'Assists', value: profile.assists },
                    { icon: <Shield size={14} />, label: 'Partidas', value: profile.matchesPlayed },
                  ].map(s => (
                    <div key={s.label} style={{ textAlign: 'center' }}>
                      <div style={{ color: 'var(--accent)', display: 'flex', justifyContent: 'center', marginBottom: '0.15rem' }}>{s.icon}</div>
                      <div style={{ fontWeight: 800, fontSize: '1.15rem', fontFamily: 'Outfit, sans-serif' }}>{s.value}</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="animate-fade-in" style={{
              background: 'var(--card-bg)', border: '1px solid var(--glass-border)',
              borderRadius: '1.25rem', padding: '1.1rem 1.25rem'
            }}>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)', marginBottom: '0.85rem' }}>
                Ações Rápidas
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[
                  { href: '/partidas/novo', icon: <Plus size={16} />, label: 'Agendar Partida', accent: true },
                  { href: '/partidas', icon: <Calendar size={16} />, label: 'Ver Partidas' },
                  { href: '/competicoes', icon: <Swords size={16} />, label: 'Competições' },
                  { href: '/times', icon: <Users size={16} />, label: 'Meus Times' },
                  { href: '/locais', icon: <MapPin size={16} />, label: 'Locais de Jogo' },
                  { href: '/ranking', icon: <TrendingUp size={16} />, label: 'Ranking Geral' },
                ].map(a => (
                  <Link key={a.href} href={a.href} style={{
                    display: 'flex', alignItems: 'center', gap: '0.6rem',
                    padding: '0.6rem 0.85rem', borderRadius: '0.75rem',
                    fontSize: '0.85rem', fontWeight: 600,
                    background: a.accent ? 'var(--accent)' : 'var(--bg-tertiary)',
                    color: a.accent ? 'white' : 'var(--text-primary)',
                    border: a.accent ? 'none' : '1px solid var(--border)',
                    transition: 'all 0.15s ease',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(3px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
                  >
                    {a.icon} {a.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Top Scorers */}
            {topScorers.length > 0 && (
              <div className="animate-fade-in" style={{
                background: 'var(--card-bg)', border: '1px solid var(--glass-border)',
                borderRadius: '1.25rem', padding: '1.1rem 1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <h3 style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)' }}>
                    🏆 Artilheiros
                  </h3>
                  <Link href="/ranking" style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600 }}>
                    Ver ranking
                  </Link>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {topScorers.map((scorer, i) => (
                    <div key={scorer.id} style={{
                      display: 'flex', alignItems: 'center', gap: '0.65rem',
                      padding: '0.45rem 0.6rem', borderRadius: '0.6rem',
                      background: i === 0 ? 'rgba(251,191,36,0.08)' : 'transparent',
                      border: i === 0 ? '1px solid rgba(251,191,36,0.2)' : '1px solid transparent',
                    }}>
                      <span style={{
                        width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.65rem', fontWeight: 800,
                        background: i === 0 ? '#fbbf24' : i === 1 ? '#94a3b8' : i === 2 ? '#cd7c3a' : 'var(--bg-tertiary)',
                        color: i < 3 ? 'white' : 'var(--text-tertiary)',
                      }}>{i + 1}</span>
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                        backgroundColor: 'var(--bg-tertiary)', overflow: 'hidden',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {scorer.image
                          ? <img src={scorer.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <UserIcon size={14} style={{ color: 'var(--text-tertiary)' }} />
                        }
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.82rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {scorer.name?.split(' ')[0]}
                        </div>
                        {scorer.position && (
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                            {scorer.position}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                        <Target size={12} style={{ color: '#ef4444' }} />
                        <span style={{ fontWeight: 800, fontSize: '0.9rem', fontFamily: 'Outfit, sans-serif' }}>{scorer.goals}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

// ─── Landing page (guest) ─────────────────────────────────────────────────────
function LandingPage() {
  return (
    <main>
      <Navbar />

      {/* Hero */}
      <section style={{
        padding: '6rem 2rem 5rem',
        display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
        background: 'radial-gradient(ellipse at top, var(--accent-glow) 0%, transparent 65%)',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Decorative blobs */}
        <div style={{ position: 'absolute', top: '15%', left: '8%', width: 220, height: 220, borderRadius: '50%', background: 'var(--accent-glow)', filter: 'blur(60px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '6%', width: 180, height: 180, borderRadius: '50%', background: 'rgba(74,222,128,0.12)', filter: 'blur(50px)', pointerEvents: 'none' }} />

        <div className="animate-fade-in" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
            borderRadius: '2rem', padding: '0.4rem 1rem', fontSize: '0.8rem',
            fontWeight: 700, color: 'var(--accent)', marginBottom: '1.75rem',
            letterSpacing: '0.04em', textTransform: 'uppercase',
          }}>
            <Zap size={13} fill="var(--accent)" /> A rede social do futebol amador
          </div>

          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', marginBottom: '1.25rem', lineHeight: 1.1 }}>
            Seu futebol levado{' '}
            <span className="text-gradient">a sério.</span>
          </h1>
          <p style={{
            fontSize: '1.15rem', color: 'var(--text-secondary)',
            maxWidth: '540px', margin: '0 auto 2.5rem', lineHeight: 1.65,
          }}>
            Organize partidas, gerencie times, acompanhe estatísticas e dispute rankings. Do esquenta ao apito final.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/auth/login" className="btn-primary" style={{ padding: '0.9rem 2rem', fontSize: '1rem' }}>
              Entrar agora <Play size={18} fill="white" />
            </Link>
            <Link href="/auth/register" className="btn-secondary" style={{ padding: '0.9rem 2rem', fontSize: '1rem' }}>
              Criar conta grátis
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '5rem 2rem', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>Tudo que a pelada precisa</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Uma plataforma completa para o futebol amador</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          {[
            { icon: <Activity size={32} />, title: 'Transmissão ao Vivo', desc: 'Acompanhe gols e eventos em tempo real. Sinta a emoção mesmo de longe.' },
            { icon: <Users size={32} />, title: 'Gestão de Times', desc: 'Crie equipes, sorteie jogadores e organize escalações equilibradas.' },
            { icon: <MapPin size={32} />, title: 'Agenda de Locais', desc: 'Encontre campos disponíveis e reserve horários sem conflito.' },
            { icon: <Award size={32} />, title: 'Ranking e Estatísticas', desc: 'Artilheiros, garçons e presença — pódio 3D com os melhores da pelada.' },
          ].map(f => (
            <div key={f.title} className="premium-card" style={{ textAlign: 'center' }}>
              <div style={{ color: 'var(--accent)', display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>{f.icon}</div>
              <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer style={{
        padding: '2.5rem 2rem', textAlign: 'center',
        borderTop: '1px solid var(--border)', color: 'var(--text-tertiary)', fontSize: '0.85rem',
      }}>
        © 2026 Futplan. Onde a várzea vira profissional.
      </footer>
    </main>
  );
}

// ─── Root component ────────────────────────────────────────────────────────────
export default function Home() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return (
      <main>
        <Navbar />
        <div style={{ minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
          Carregando...
        </div>
      </main>
    );
  }

  return session ? <FeedPage session={session} /> : <LandingPage />;
}
