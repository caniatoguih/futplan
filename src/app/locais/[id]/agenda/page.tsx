'use client';

import { useState, useEffect, use } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { Calendar, MapPin, Users, Play, Clock, ArrowLeft, Plus, CheckCircle, Trophy, Home } from 'lucide-react';
import Link from 'next/link';

export default function VenueSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: venueId } = use(params);
  const { data: session } = useSession();
  const router = useRouter();

  const [venue, setVenue] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vRes, mRes] = await Promise.all([
          fetch(`/api/venues/${venueId}`),
          fetch('/api/matches')
        ]);

        if (!vRes.ok) throw new Error('Local não encontrado');
        
        const vData = await vRes.json();
        const mData = await mRes.json();

        setVenue(vData);
        // Filtra partidas associadas a este local específico
        const filteredMatches = mData.filter((m: any) => m.venueId === venueId);
        setMatches(filteredMatches);
      } catch (err: any) {
        setError(err.message || 'Erro ao carregar dados da agenda');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [venueId]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const months = [
      'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];
    const month = months[date.getMonth()];
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${day} de ${month} às ${hours}:${minutes}`;
  };

  const getWeekDay = (dateStr: string) => {
    const date = new Date(dateStr);
    const weekdays = [
      'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
      'quinta-feira', 'sexta-feira', 'sábado'
    ];
    return weekdays[date.getDay()];
  };

  if (loading) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando agenda do local...</div>;
  if (!venue) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Local não encontrado</div>;

  // Separação de partidas por andamento
  const liveMatches = matches.filter((m: any) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m: any) => m.status === 'SCHEDULED');
  const completedMatches = matches.filter((m: any) => m.status === 'FINISHED' || m.status === 'CANCELLED');

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Voltar */}
        <Link href="/locais" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '2rem' }}>
          <ArrowLeft size={18} />
          Voltar para Locais
        </Link>

        {/* 1. HEADER DO LOCAL */}
        <div className="premium-card animate-fade-in" style={{ padding: 0, overflow: 'hidden', marginBottom: '3rem' }}>
          <div style={{ 
            height: '240px', 
            backgroundColor: 'var(--bg-tertiary)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            backgroundImage: venue.image ? `url(${venue.image})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative'
          }}>
            {!venue.image && <Home size={64} color="var(--text-tertiary)" />}
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
              padding: '2rem',
              color: 'white'
            }}>
              <span style={{ 
                fontSize: '0.75rem', 
                backgroundColor: 'var(--accent)', 
                color: 'white', 
                padding: '0.3rem 0.60rem', 
                borderRadius: '0.5rem',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                display: 'inline-block',
                marginBottom: '0.5rem'
              }}>
                {venue.type}
              </span>
              <h1 style={{ fontSize: '2.2rem', fontWeight: '800', textShadow: '0 2px 4px rgba(0,0,0,0.5)', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                {venue.name}
              </h1>
            </div>
          </div>
          
          <div style={{ padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              <MapPin size={18} style={{ color: 'var(--text-tertiary)' }} />
              {venue.address}
            </div>

            {session && (
              <Link href={`/partidas/novo?venueId=${venue.id}`} className="btn-primary" style={{ padding: '0.6rem 1.25rem' }}>
                <Plus size={18} />
                Agendar Partida Aqui
              </Link>
            )}
          </div>
        </div>

        {/* 2. TIMELINE DE RESERVAS */}
        <h2 style={{ fontSize: '1.6rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Calendar size={24} style={{ color: 'var(--accent)' }} />
          Quadro de Horários Reservados
        </h2>

        {matches.length === 0 ? (
          <div className="premium-card text-center animate-fade-in" style={{ padding: '5rem', textAlign: 'center' }}>
            <Clock size={48} color="var(--text-tertiary)" style={{ margin: '0 auto 1.5rem' }} />
            <h3 style={{ marginBottom: '0.5rem' }}>Nenhuma partida reservada</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              Este campo de jogo está totalmente livre para agendamentos! Seja o primeiro a reservar uma data.
            </p>
            {session && (
              <Link href={`/partidas/novo?venueId=${venue.id}`} className="btn-primary" style={{ display: 'inline-flex' }}>
                <Plus size={20} />
                Agendar Primeira Partida
              </Link>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            
            {/* A. SEÇÃO: AO VIVO */}
            {liveMatches.length > 0 && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontWeight: '800', letterSpacing: '0.05em' }}>
                  <span style={{ width: '10px', height: '10px', backgroundColor: '#ef4444', borderRadius: '50%' }} className="pulse-live" />
                  EM ANDAMENTO (JOGO AO VIVO)
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {liveMatches.map((m) => (
                    <div key={m.id} className="premium-card animate-fade-in" style={{ 
                      border: '2px solid rgba(239, 68, 68, 0.4)',
                      boxShadow: '0 10px 30px rgba(239, 68, 68, 0.08)',
                      padding: '1.5rem 2rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <div style={{ fontWeight: '800', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span>{m.teamAName || m.teamA?.name || 'Time A'}</span>
                            <span style={{ fontFamily: 'monospace', backgroundColor: 'var(--bg-tertiary)', padding: '0.2rem 0.6rem', borderRadius: '0.3rem', fontSize: '1.1rem' }}>
                              {m.scoreA} - {m.scoreB}
                            </span>
                            <span>{m.teamBName || m.teamB?.name || 'Time B'}</span>
                          </div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block', marginTop: '0.5rem' }}>
                            Começou em: {formatDate(m.date)}
                          </span>
                        </div>
                        <Link href={`/partidas/${m.id}/live`} className="btn-primary" style={{ backgroundColor: '#ef4444', boxShadow: 'none', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                          <Play size={16} fill="white" />
                          Assistir Transmissão
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* B. SEÇÃO: AGENDADAS (PRÓXIMOS JOGOS) */}
            {upcomingMatches.length > 0 && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontWeight: '800' }}>
                  <Clock size={18} style={{ color: 'var(--accent)' }} />
                  PRÓXIMAS PARTIDAS MARCADAS
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {upcomingMatches.map((m) => (
                    <div key={m.id} className="premium-card animate-fade-in" style={{ padding: '1.5rem 2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <div style={{ fontWeight: '800', fontSize: '1.2rem' }}>
                            {m.teamAName || m.teamA?.name || 'Time A'} <span style={{ fontWeight: 'normal', color: 'var(--text-tertiary)', fontSize: '0.95rem' }}>vs</span> {m.teamBName || m.teamB?.name || 'Time B'}
                          </div>
                          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Calendar size={14} style={{ color: 'var(--accent)' }} />
                              <span style={{ textTransform: 'capitalize' }}>{getWeekDay(m.date)}</span>, {formatDate(m.date)}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Users size={14} />
                              {m._count?.players || 0} confirmados
                            </span>
                          </div>
                        </div>
                        <Link href={`/partidas/${m.id}`} className="btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                          Ficha do Jogo
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* C. SEÇÃO: ENCERRADAS */}
            {completedMatches.length > 0 && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontWeight: '800' }}>
                  <CheckCircle size={18} />
                  PARTIDAS ENCERRADAS (PASSADAS)
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {completedMatches.map((m) => (
                    <div key={m.id} className="premium-card animate-fade-in" style={{ padding: '1.25rem 2rem', opacity: 0.85 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span>{m.teamAName || m.teamA?.name || 'Time A'}</span>
                            <span style={{ fontFamily: 'monospace', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)', padding: '0.15rem 0.5rem', borderRadius: '0.3rem', fontSize: '0.95rem' }}>
                              {m.scoreA} - {m.scoreB}
                            </span>
                            <span>{m.teamBName || m.teamB?.name || 'Time B'}</span>
                          </div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block', marginTop: '0.4rem' }}>
                            Realizada em: {formatDate(m.date)}
                          </span>
                        </div>
                        <Link href={`/partidas/${m.id}`} className="btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                          Ver Detalhes
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </main>
  );
}
