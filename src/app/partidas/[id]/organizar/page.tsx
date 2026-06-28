'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import { Shield, Users, Save, ArrowLeft, RefreshCw, ChevronLeft, ChevronRight, Star, User as UserIcon, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: matchId } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  
  const [match, setMatch] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const res = await fetch(`/api/matches/${matchId}`);
      if (res.ok) {
        const data = await res.json();
        setMatch(data);
        setPlayers(data.players);
      }
      setLoading(false);
    };
    fetchData();
  }, [matchId]);

  const movePlayer = (playerId: string, newTeam: string) => {
    setPlayers(players.map(p => p.id === playerId ? { ...p, team: newTeam } : p));
  };

  // EA FC Rating (OVR) calculation helper
  const calculateOVR = (user: any) => {
    if (!user) return 50;
    const base = 50;
    const fromGoals = (user.goals || 0) * 2.5;
    const fromAssists = (user.assists || 0) * 1.5;
    const fromMatches = (user.matchesPlayed || 0) * 0.8;
    return Math.min(99, Math.max(50, Math.round(base + fromGoals + fromAssists + fromMatches)));
  };

  const getPositionAbbr = (position: string | null) => {
    if (!position) return 'JOG';
    const mapping: Record<string, string> = {
      'Goleiro': 'GOL',
      'Zagueiro': 'ZAG',
      'Lateral': 'LAT',
      'Volante': 'VOL',
      'Meio-campo': 'MEI',
      'Atacante': 'ATA',
    };
    return mapping[position] || 'JOG';
  };

  const getPositionColor = (position: string | null) => {
    if (!position) return '#64748b';
    const mapping: Record<string, string> = {
      'Goleiro': '#f59e0b',
      'Zagueiro': '#3b82f6',
      'Lateral': '#06b6d4',
      'Volante': '#6366f1',
      'Meio-campo': '#10b981',
      'Atacante': '#ef4444',
    };
    return mapping[position] || '#64748b';
  };

  // Smart Balanced Draft algorithm
  const smartDraft = () => {
    // Calculate OVR for all players
    const playersWithOvr = players.map(p => ({
      ...p,
      ovr: calculateOVR(p.user)
    }));

    const maxTeamSize = Math.ceil(players.length / 2);
    let teamA: any[] = [];
    let teamB: any[] = [];
    let sumA = 0;
    let sumB = 0;

    // 1. Separate Goalkeepers and sort by OVR desc.
    const goalkeepers = playersWithOvr
      .filter(p => p.user.position === 'Goleiro')
      .sort((a, b) => b.ovr - a.ovr);

    goalkeepers.forEach(p => {
      if (teamA.length >= maxTeamSize) {
        teamB.push({ ...p, team: 'B' });
        sumB += p.ovr;
      } else if (teamB.length >= maxTeamSize) {
        teamA.push({ ...p, team: 'A' });
        sumA += p.ovr;
      } else if (sumA <= sumB) {
        teamA.push({ ...p, team: 'A' });
        sumA += p.ovr;
      } else {
        teamB.push({ ...p, team: 'B' });
        sumB += p.ovr;
      }
    });

    // 2. Sort other players (defenders, midfielders, forwards) by OVR desc
    const fieldPlayers = playersWithOvr
      .filter(p => p.user.position !== 'Goleiro')
      .sort((a, b) => b.ovr - a.ovr);

    fieldPlayers.forEach(p => {
      if (teamA.length >= maxTeamSize) {
        teamB.push({ ...p, team: 'B' });
        sumB += p.ovr;
      } else if (teamB.length >= maxTeamSize) {
        teamA.push({ ...p, team: 'A' });
        sumA += p.ovr;
      } else if (sumA <= sumB) {
        teamA.push({ ...p, team: 'A' });
        sumA += p.ovr;
      } else {
        teamB.push({ ...p, team: 'B' });
        sumB += p.ovr;
      }
    });

    // Save assignments back
    const balancedPlayers = [...teamA, ...teamB];
    setPlayers(balancedPlayers);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/players/bulk`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerAssignments: players.map(p => ({ id: p.id, team: p.team }))
        }),
      });

      if (res.ok) {
        router.push(`/partidas/${matchId}`);
        router.refresh();
      } else {
        alert('Erro ao salvar times');
      }
    } catch (error) {
      alert('Erro ao salvar times');
    } finally {
      setSaving(false);
    }
  };

  const getTeamAverageOVR = (teamPlayers: any[]) => {
    if (teamPlayers.length === 0) return 0;
    const sum = teamPlayers.reduce((acc, p) => acc + calculateOVR(p.user), 0);
    return Math.round(sum / teamPlayers.length);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <span>Carregando escalações...</span>
      </div>
    );
  }

  if (!match) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Partida não encontrada</div>;

  const teamAPlayers = players.filter(p => p.team === 'A');
  const teamBPlayers = players.filter(p => p.team === 'B');
  const unassignedPlayers = players.filter(p => p.team === 'NONE');

  const ovrA = getTeamAverageOVR(teamAPlayers);
  const ovrB = getTeamAverageOVR(teamBPlayers);

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Top actions block */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <Link href={`/partidas/${matchId}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none' }}>
            <ArrowLeft size={18} />
            Voltar para Detalhes
          </Link>
          
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button onClick={smartDraft} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--accent)' }}>
              <RefreshCw size={18} style={{ color: 'var(--accent)' }} />
              <span style={{ fontWeight: '700' }}>Equilibrar Times (Smart)</span>
            </button>
            <button onClick={handleSave} className="btn-primary" disabled={saving}>
              <Save size={18} />
              {saving ? 'Salvando...' : 'Salvar Escalação'}
            </button>
          </div>
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Montar Equipes</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Equilibre as habilidades clicando no sorteador inteligente ou organize de forma personalizada.</p>
        </div>

        {/* Interactive drafting board */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          
          {/* TEAM Mandante (A) */}
          <div className="premium-card" style={{ borderTop: '4px solid var(--accent)' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>{match.teamAName || match.teamA?.name || 'Time Mandante'}</h3>
              <span style={{ 
                fontSize: '0.8rem', 
                backgroundColor: 'var(--accent-glow)', 
                color: 'var(--accent)', 
                padding: '0.25rem 0.6rem', 
                borderRadius: '0.5rem',
                fontWeight: '700',
                display: 'inline-block',
                marginTop: '0.4rem'
              }}>
                ⚡ Média OVR: {ovrA}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {teamAPlayers.map(p => {
                const badgeColor = getPositionColor(p.user.position);
                const playerOvr = calculateOVR(p.user);
                return (
                  <div key={p.id} className="premium-card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ 
                        width: '32px', 
                        height: '32px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-secondary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)'
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={16} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>{p.user.name}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ 
                        fontSize: '0.7rem', 
                        fontWeight: '800', 
                        color: badgeColor, 
                        backgroundColor: `${badgeColor}15`, 
                        padding: '0.2rem 0.4rem', 
                        borderRadius: '0.3rem',
                        fontFamily: 'monospace'
                      }}>
                        {getPositionAbbr(p.user.position)} • {playerOvr}
                      </span>

                      <button 
                        onClick={() => movePlayer(p.id, 'NONE')} 
                        title="Mover para Aguardando"
                        style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {teamAPlayers.length === 0 && (
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>Time Mandante vazio</p>
              )}
            </div>
          </div>

          {/* DRAFT ROOM / WAITING ROOM (NONE) */}
          <div className="premium-card">
            <h3 style={{ marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.3rem', fontWeight: '800' }}>Confirmados Sem Time</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {unassignedPlayers.map(p => {
                const badgeColor = getPositionColor(p.user.position);
                const playerOvr = calculateOVR(p.user);
                return (
                  <div key={p.id} className="premium-card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    
                    <button 
                      onClick={() => movePlayer(p.id, 'A')} 
                      title="Mover para Mandante"
                      style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, padding: '0 0.5rem' }}>
                      <div style={{ 
                        width: '32px', 
                        height: '32px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-secondary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)',
                        flexShrink: 0
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={16} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{p.user.name}</span>
                        <span style={{ 
                          fontSize: '0.65rem', 
                          fontWeight: '800', 
                          color: badgeColor,
                          fontFamily: 'monospace',
                          width: 'fit-content'
                        }}>
                          {getPositionAbbr(p.user.position)} • OVR {playerOvr}
                        </span>
                      </div>
                    </div>

                    <button 
                      onClick={() => movePlayer(p.id, 'B')} 
                      title="Mover para Visitante"
                      style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}
                    >
                      <ChevronRight size={18} />
                    </button>

                  </div>
                );
              })}
              {unassignedPlayers.length === 0 && (
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>Todos os atletas foram escalados</p>
              )}
            </div>
          </div>

          {/* TEAM Visitante (B) */}
          <div className="premium-card" style={{ borderTop: '4px solid #f59e0b' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>{match.teamBName || match.teamB?.name || 'Time Visitante'}</h3>
              <span style={{ 
                fontSize: '0.8rem', 
                backgroundColor: 'rgba(245, 158, 11, 0.1)', 
                color: '#f59e0b', 
                padding: '0.25rem 0.6rem', 
                borderRadius: '0.5rem',
                fontWeight: '700',
                display: 'inline-block',
                marginTop: '0.4rem'
              }}>
                ⚡ Média OVR: {ovrB}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {teamBPlayers.map(p => {
                const badgeColor = getPositionColor(p.user.position);
                const playerOvr = calculateOVR(p.user);
                return (
                  <div key={p.id} className="premium-card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button 
                        onClick={() => movePlayer(p.id, 'NONE')} 
                        title="Mover para Aguardando"
                        style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}
                      >
                        <ChevronLeft size={18} />
                      </button>

                      <div style={{ 
                        width: '32px', 
                        height: '32px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-secondary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)'
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={16} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>{p.user.name}</span>
                    </div>

                    <span style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: '800', 
                      color: badgeColor, 
                      backgroundColor: `${badgeColor}15`, 
                      padding: '0.2rem 0.4rem', 
                      borderRadius: '0.3rem',
                      fontFamily: 'monospace'
                    }}>
                      {getPositionAbbr(p.user.position)} • {playerOvr}
                    </span>
                  </div>
                );
              })}
              {teamBPlayers.length === 0 && (
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>Time Visitante vazio</p>
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
