'use client';

import { useState, useEffect, use } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { Trophy, Clock, Shield, User as UserIcon, Activity, Square, Play } from 'lucide-react';

export default function LiveMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: matchId } = use(params);
  const socket = useSocket();
  const [match, setMatch] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [minute, setMinute] = useState(0);
  const { data: session } = useSession();

  useEffect(() => {
    if (match?.status === 'LIVE' && match?.actualStartTime) {
      const updateMinute = () => {
        const start = new Date(match.actualStartTime).getTime();
        const now = new Date().getTime();
        const diffMinutes = Math.floor((now - start) / 60000);
        setMinute(Math.max(1, diffMinutes));
      };
      
      updateMinute();
      const interval = setInterval(updateMinute, 10000);
      return () => clearInterval(interval);
    }
  }, [match]);

  const isOrganizer = (session?.user as any)?.id === match?.createdById;

  useEffect(() => {
    const fetchMatch = async () => {
      const res = await fetch(`/api/matches/${matchId}`);
      if (res.ok) {
        const data = await res.json();
        setMatch(data);
      }
      
      const eventsRes = await fetch(`/api/matches/${matchId}/events`);
      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData);
      }
      
      setLoading(false);
    };

    fetchMatch();
  }, [matchId]);

  useEffect(() => {
    if (socket) {
      socket.emit('join-match', matchId);

      socket.on('match-updated', (data) => {
        if (data.type === 'GOAL') {
          setMatch((prev: any) => ({
            ...prev,
            scoreA: data.team === 'A' ? prev.scoreA + 1 : prev.scoreA,
            scoreB: data.team === 'B' ? prev.scoreB + 1 : prev.scoreB,
          }));
        }
        if (data.type === 'MATCH_STARTED') {
          setMatch((prev: any) => ({ ...prev, status: 'LIVE' }));
        }
        if (data.type === 'MATCH_FINISHED') {
          setMatch((prev: any) => ({ ...prev, status: 'FINISHED' }));
        }
        setEvents((prev) => [data.event, ...prev]);
      });

      return () => {
        socket.off('match-updated');
      };
    }
  }, [socket, matchId]);

  if (loading) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando Partida ao Vivo...</div>;
  if (!match) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Partida não encontrada</div>;

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Placar Premium */}
        <div className="premium-card animate-fade-in" style={{ 
          background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-tertiary) 100%)',
          textAlign: 'center',
          padding: '4rem 2rem',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ 
            position: 'absolute', 
            top: '-20%', 
            left: '50%', 
            transform: 'translateX(-50%)', 
            fontSize: '15rem', 
            opacity: '0.03', 
            fontWeight: '900',
            pointerEvents: 'none'
          }}>
            LIVE
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '4rem', position: 'relative' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', border: '2px solid var(--accent)' }}>
                <Shield size={40} color="var(--accent)" />
              </div>
              <h2 style={{ fontSize: '1.5rem' }}>{match.teamAName || match.teamA?.name || 'Time A'}</h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <span style={{ fontSize: '6rem', fontWeight: '900', color: 'var(--text-primary)' }}>{match.scoreA}</span>
              <span style={{ fontSize: '3rem', color: 'var(--text-tertiary)' }}>-</span>
              <span style={{ fontSize: '6rem', fontWeight: '900', color: 'var(--text-primary)' }}>{match.scoreB}</span>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', border: '2px solid #f59e0b' }}>
                <Shield size={40} color="#f59e0b" />
              </div>
              <h2 style={{ fontSize: '1.5rem' }}>{match.teamBName || match.teamB?.name || 'Time B'}</h2>
            </div>
          </div>

          <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', color: match.status === 'FINISHED' ? 'var(--text-secondary)' : 'var(--accent)' }}>
             {match.status === 'FINISHED' ? <Trophy size={20} /> : match.status === 'LIVE' ? <Clock size={20} className="animate-pulse" /> : <Activity size={20} />}
             <span style={{ fontWeight: '700', fontSize: '1.2rem', letterSpacing: '2px' }}>
               {match.status === 'FINISHED' ? 'PARTIDA FINALIZADA' : 
                match.status === 'LIVE' ? `PARTIDA EM ANDAMENTO - ${minute}'` : 'AGUARDANDO INÍCIO'}
             </span>
          </div>
        </div>

        {isOrganizer && (
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link href={`/partidas/${matchId}/live/organizador`} className="btn-primary">
               Painel de Controle do Placar
            </Link>
          </div>
        )}

        {/* Timeline de Eventos */}
        <div style={{ marginTop: '3rem' }}>
          <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Activity size={24} color="var(--accent)" />
            Linha do Tempo
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {events.map((event: any) => (
              <div key={event.id} className="premium-card" style={{ 
                padding: '1rem 1.5rem', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '1.5rem',
                borderLeft: event.type === 'GOAL' ? '4px solid var(--accent)' : 
                            event.type === 'CARD_YELLOW' ? '4px solid #f59e0b' :
                            event.type === 'CARD_RED' ? '4px solid #ef4444' : '4px solid var(--text-tertiary)'
              }}>
                <div style={{ fontWeight: '800', fontSize: '1.2rem', color: 'var(--text-secondary)', minWidth: '40px' }}>
                  {event.minute}'
                </div>
                <div style={{ backgroundColor: 'var(--bg-tertiary)', padding: '0.5rem', borderRadius: '0.5rem' }}>
                  {event.type === 'GOAL' && <Trophy size={20} color="var(--accent)" />}
                  {event.type === 'CARD_YELLOW' && <Square size={20} fill="#f59e0b" color="#f59e0b" />}
                  {event.type === 'CARD_RED' && <Square size={20} fill="#ef4444" color="#ef4444" />}
                  {event.type === 'MATCH_STARTED' && <Play size={20} color="var(--accent)" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700' }}>
                    {event.type === 'GOAL' ? 'GOL!' : 
                     event.type === 'CARD_YELLOW' ? 'CARTÃO AMARELO' :
                     event.type === 'CARD_RED' ? 'CARTÃO VERMELHO' :
                     event.type === 'MATCH_STARTED' ? 'PARTIDA INICIADA' : event.type}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {event.user.name}
                  </div>
                </div>
              </div>
            ))}

            {events.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)' }}>
                Nenhum evento registrado ainda. O jogo está tenso!
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
