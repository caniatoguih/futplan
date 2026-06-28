'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useSocket } from '@/hooks/useSocket';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import { Trophy, Clock, Shield, User as UserIcon, Activity, Play, Square, Save } from 'lucide-react';

export default function OrganizerLivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: matchId } = use(params);
  const socket = useSocket();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  
  const [match, setMatch] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [minute, setMinute] = useState(0);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('A');
  const [showPenaltyScreen, setShowPenaltyScreen] = useState(false);
  const [penaltyA, setPenaltyA] = useState(0);
  const [penaltyB, setPenaltyB] = useState(0);

  useEffect(() => {
    const fetchMatch = async () => {
      const res = await fetch(`/api/matches/${matchId}`);
      if (res.ok) {
        const data = await res.json();
        setMatch(data);
        setPlayers(data.players);
        
        // Calcular minuto se já começou
        if (data.actualStartTime) {
          const start = new Date(data.actualStartTime).getTime();
          const now = new Date().getTime();
          const diffMinutes = Math.floor((now - start) / 60000);
          setMinute(Math.max(1, diffMinutes));
        }
      }
      setLoading(false);
    };
    fetchMatch();
  }, [matchId]);
  useEffect(() => {
    if (match?.status === 'LIVE' && match?.actualStartTime) {
      const interval = setInterval(() => {
        const start = new Date(match.actualStartTime).getTime();
        const now = new Date().getTime();
        const diffMinutes = Math.floor((now - start) / 60000);
        setMinute(Math.max(1, diffMinutes));
      }, 10000); // Checa a cada 10 segundos para precisão

      return () => clearInterval(interval);
    }
  }, [match]);

  // Segurança: Se não for organizador nem admin, redirecionar
  useEffect(() => {
    if (!loading && match && session) {
      const isOrganizer = (session.user as any).id === match.createdById;
      const isAdmin = (session.user as any).role === 'ADMIN';
      if (!isOrganizer && !isAdmin) {
        router.push(`/partidas/${matchId}/live`);
      }
    }
  }, [loading, match, session, router, matchId]);

  const handleStartMatch = async () => {
    try {
      const res = await fetch(`/api/matches/${matchId}/start`, { method: 'POST' });
      if (res.ok) {
        const updatedMatch = await res.json();
        setMatch(updatedMatch);
        setMinute(1);
        if (socket) {
          socket.emit('match-event', { matchId, type: 'MATCH_STARTED', event: { type: 'MATCH_STARTED', minute: 0, user: { name: 'Sistema' } } });
        }
        alert('Partida iniciada!');
      }
    } catch (error) {
      alert('Erro ao iniciar partida');
    }
  };

  const handleRegisterEvent = async (type: string) => {
    if (!selectedPlayerId) {
      alert('Selecione um jogador');
      return;
    }

    try {
      const res = await fetch(`/api/matches/${matchId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          userId: players.find(p => p.id === selectedPlayerId).userId,
          minute,
          team: selectedTeam
        }),
      });

      if (res.ok) {
        const eventData = await res.json();
        
        if (socket) {
          socket.emit('match-event', {
            matchId,
            type,
            team: selectedTeam,
            event: eventData
          });
        }

        if (type === 'GOAL') {
          setMatch((prev: any) => ({
            ...prev,
            scoreA: selectedTeam === 'A' ? prev.scoreA + 1 : prev.scoreA,
            scoreB: selectedTeam === 'B' ? prev.scoreB + 1 : prev.scoreB,
          }));
        }

        alert('Evento registrado!');
      }
    } catch (error) {
      alert('Erro ao registrar evento');
    }
  };

  const handleFinishMatch = async (overridePenaltyA?: number, overridePenaltyB?: number) => {
    // If competition match ending tied — show penalty screen first
    const isCompetition = !!match?.competitionMatch;
    const isTied = match?.scoreA === match?.scoreB;
    if (isCompetition && isTied && overridePenaltyA == null) {
      setShowPenaltyScreen(true);
      return;
    }

    const pa = overridePenaltyA;
    const pb = overridePenaltyB;

    if (!confirm('Tem certeza que deseja encerrar a partida? As estatísticas dos jogadores serão atualizadas.')) return;

    try {
      const res = await fetch(`/api/matches/${matchId}/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pa != null ? { penaltyA: pa, penaltyB: pb } : {}),
      });
      if (res.ok) {
        if (socket) {
          socket.emit('match-event', { matchId, type: 'MATCH_FINISHED', event: { type: 'MATCH_FINISHED', minute, user: { name: 'Sistema' } } });
        }
        alert('Partida finalizada e estatísticas salvas!');
        router.push(`/partidas/${matchId}`);
      }
    } catch (error) {
      alert('Erro ao finalizar partida');
    }
  };

  const handleConfirmPenalties = () => {
    if (penaltyA === penaltyB) {
      alert('Os pênaltis precisam ter valores diferentes para definir o vencedor');
      return;
    }
    setShowPenaltyScreen(false);
    handleFinishMatch(penaltyA, penaltyB);
  };

  if (loading || authStatus === 'loading') return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando Painel...</div>;
  if (!match) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Partida não encontrada</div>;

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '800px', margin: '3rem auto', padding: '0 2rem' }}>
        <h1 style={{ marginBottom: '2rem', textAlign: 'center' }}>Painel de Controle do Organizador</h1>

        {match.status === 'SCHEDULED' && (
          <div className="premium-card" style={{ textAlign: 'center', border: '2px dashed var(--accent)', marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>A partida ainda não começou</h3>
            <button onClick={handleStartMatch} className="btn-primary" style={{ padding: '1rem 3rem' }}>
              <Play size={20} />
              INICIAR PARTIDA AGORA
            </button>
          </div>
        )}

        <div className="premium-card" style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem', fontSize: '3rem', fontWeight: '900' }}>
            <span>{match.scoreA}</span>
            <span style={{ color: 'var(--text-tertiary)' }}>-</span>
            <span>{match.scoreB}</span>
          </div>
          <p style={{ color: 'var(--text-secondary)' }}>Placar em Tempo Real</p>
          {match.status === 'LIVE' && (
            <div style={{ marginTop: '1rem', color: 'var(--accent)', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <Clock size={18} className="animate-pulse" />
              EM ANDAMENTO - {minute}'
            </div>
          )}
        </div>

        <div className="premium-card">
          <h3 style={{ marginBottom: '1.5rem' }}>Registrar Evento</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Minuto da Ocorrência</label>
              <input 
                type="number" 
                value={minute} 
                onChange={(e) => setMinute(parseInt(e.target.value))}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: 'var(--bg-tertiary)', border: '1px solid var(--bg-secondary)', color: 'var(--text-primary)' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Time</label>
                <select 
                  value={selectedTeam} 
                  onChange={(e) => setSelectedTeam(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: 'var(--bg-tertiary)', border: '1px solid var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                  <option value="A">{match.teamAName || match.teamA?.name || 'Time A'}</option>
                  <option value="B">{match.teamBName || match.teamB?.name || 'Time B'}</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Jogador</label>
                <select 
                  value={selectedPlayerId} 
                  onChange={(e) => setSelectedPlayerId(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: 'var(--bg-tertiary)', border: '1px solid var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                  <option value="">Selecione...</option>
                  {players.filter(p => p.team === selectedTeam).map((p: any) => (
                    <option key={p.id} value={p.id}>{p.user.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <button onClick={() => handleRegisterEvent('GOAL')} className="btn-primary" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <Trophy size={24} />
                GOL
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button onClick={() => handleRegisterEvent('CARD_YELLOW')} className="btn-secondary" style={{ border: '2px solid #f59e0b', color: '#f59e0b', padding: '0.5rem' }}>
                  <Square size={20} fill="#f59e0b" />
                  Amarelo
                </button>
                <button onClick={() => handleRegisterEvent('CARD_RED')} className="btn-secondary" style={{ border: '2px solid #ef4444', color: '#ef4444', padding: '0.5rem' }}>
                  <Square size={20} fill="#ef4444" />
                  Vermelho
                </button>
              </div>
            </div>
          </div>
        </div>

        {match.status === 'LIVE' && (
          <>
            {/* Penalty screen for competition tied matches */}
            {showPenaltyScreen && (
              <div style={{
                marginTop: '2rem',
                background: 'rgba(245,158,11,0.07)',
                border: '2px solid rgba(245,158,11,0.4)',
                borderRadius: '1rem',
                padding: '1.5rem',
              }}>
                <h3 style={{ textAlign: 'center', marginBottom: '0.5rem', color: '#f59e0b' }}>🥅 Pênaltis</h3>
                <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                  Partida de campeonato empatada em {match.scoreA}×{match.scoreB} — defina o placar de pênaltis
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.35rem' }}>{match.teamAName || 'Time A'}</div>
                    <input
                      type="number" min={0}
                      value={penaltyA}
                      onChange={e => setPenaltyA(Math.max(0, parseInt(e.target.value) || 0))}
                      style={{
                        width: '100%', textAlign: 'center', fontSize: '2.5rem', fontWeight: 900,
                        fontFamily: 'monospace', background: 'var(--bg-tertiary)', border: '2px solid rgba(245,158,11,0.5)',
                        borderRadius: '0.75rem', padding: '0.5rem', color: '#f59e0b',
                      }}
                    />
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1.5rem', color: 'var(--text-tertiary)' }}>×</span>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '0.35rem' }}>{match.teamBName || 'Time B'}</div>
                    <input
                      type="number" min={0}
                      value={penaltyB}
                      onChange={e => setPenaltyB(Math.max(0, parseInt(e.target.value) || 0))}
                      style={{
                        width: '100%', textAlign: 'center', fontSize: '2.5rem', fontWeight: 900,
                        fontFamily: 'monospace', background: 'var(--bg-tertiary)', border: '2px solid rgba(245,158,11,0.5)',
                        borderRadius: '0.75rem', padding: '0.5rem', color: '#f59e0b',
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={() => setShowPenaltyScreen(false)} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
                  <button
                    onClick={handleConfirmPenalties}
                    disabled={penaltyA === penaltyB}
                    className="btn-primary"
                    style={{ flex: 2, opacity: penaltyA !== penaltyB ? 1 : 0.4 }}
                  >
                    Confirmar e Encerrar
                  </button>
                </div>
              </div>
            )}

            {!showPenaltyScreen && (
              <button
                onClick={() => handleFinishMatch()}
                className="btn-secondary"
                style={{ width: '100%', marginTop: '2rem', border: '2px solid #ef4444', color: '#ef4444' }}
              >
                ENCERRAR PARTIDA
              </button>
            )}
          </>
        )}

        <button 
          onClick={() => router.push(`/partidas/${matchId}/live`)} 
          className="btn-secondary" 
          style={{ width: '100%', marginTop: '2rem' }}
        >
          Voltar para Transmissão
        </button>
      </div>
    </main>
  );
}
