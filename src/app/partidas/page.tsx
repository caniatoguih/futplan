import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { Calendar, Plus, MapPin, Users, Trophy, Play, CheckCircle, Clock } from "lucide-react";
import Link from "next/link";

export default async function MatchesPage() {
  const session = await getServerSession(authOptions);

  const matches = await prisma.match.findMany({
    orderBy: { date: "desc" }, // Order by newest first
    include: {
      venue: true,
      teamA: true,
      teamB: true,
      _count: {
        select: { players: true }
      }
    }
  });

  const formatDate = (date: Date) => {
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

  const getWeekDay = (date: Date) => {
    const weekdays = [
      'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
      'quinta-feira', 'sexta-feira', 'sábado'
    ];
    const weekday = weekdays[date.getDay()];
    return weekday.charAt(0).toUpperCase() + weekday.slice(1);
  };

  // Categorize matches
  const liveMatches = matches.filter((m: any) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m: any) => m.status === 'SCHEDULED').reverse(); // Sort asc for upcoming
  const completedMatches = matches.filter((m: any) => m.status === 'FINISHED' || m.status === 'CANCELLED');

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Header Block */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: '2.8rem', marginBottom: '0.5rem' }}>Acompanhar Partidas</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Fique por dentro das peladas em andamento, agende novos confrontos e confirme sua presença.</p>
          </div>
          
          {session && (
            <Link href="/partidas/novo" className="btn-primary" style={{ height: 'fit-content' }}>
              <Plus size={20} />
              Agendar Partida
            </Link>
          )}
        </div>

        {/* 1. SECTION: LIVE MATCHES */}
        {liveMatches.length > 0 && (
          <div style={{ marginBottom: '4rem' }}>
            <h2 style={{ fontSize: '1.6rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <span style={{
                width: '12px',
                height: '12px',
                backgroundColor: '#ef4444',
                borderRadius: '50%',
                display: 'inline-block',
                boxShadow: '0 0 10px #ef4444',
              }} className="pulse-live" />
              EM ANDAMENTO (AO VIVO)
            </h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
              {liveMatches.map((match: any) => (
                <div key={match.id} style={{
                  border: '2px solid rgba(239, 68, 68, 0.4)',
                  boxShadow: '0 10px 30px rgba(239, 68, 68, 0.1)',
                  borderRadius: '1.5rem',
                  overflow: 'hidden'
                }} className="premium-card animate-fade-in">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 2rem', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ backgroundColor: '#ef4444', color: 'white', fontSize: '0.75rem', fontWeight: '800', padding: '0.25rem 0.6rem', borderRadius: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AO VIVO</span>
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <MapPin size={16} />
                        {match.venue.name}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>{formatDate(match.date)}</span>
                  </div>

                  <div style={{ padding: '2.5rem 2rem', display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
                    
                    {/* Team A */}
                    <div style={{ textAlign: 'center', flex: 1, minWidth: '150px' }}>
                      <h3 style={{ fontSize: '1.6rem', fontWeight: '800' }}>{match.teamAName || match.teamA?.name || 'Time A'}</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Mandante</span>
                    </div>

                    {/* Scoreboard Block */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                      <div style={{ 
                        fontSize: '3.5rem', 
                        fontWeight: '900', 
                        backgroundColor: 'var(--bg-tertiary)', 
                        padding: '0.5rem 1.5rem', 
                        borderRadius: '1rem', 
                        fontFamily: 'monospace',
                        color: 'var(--text-primary)'
                      }}>
                        {match.scoreA}
                      </div>
                      <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-tertiary)' }}>-</span>
                      <div style={{ 
                        fontSize: '3.5rem', 
                        fontWeight: '900', 
                        backgroundColor: 'var(--bg-tertiary)', 
                        padding: '0.5rem 1.5rem', 
                        borderRadius: '1rem', 
                        fontFamily: 'monospace',
                        color: 'var(--text-primary)'
                      }}>
                        {match.scoreB}
                      </div>
                    </div>

                    {/* Team B */}
                    <div style={{ textAlign: 'center', flex: 1, minWidth: '150px' }}>
                      <h3 style={{ fontSize: '1.6rem', fontWeight: '800' }}>{match.teamBName || match.teamB?.name || 'Time B'}</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Visitante</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '1.5rem 2rem', backgroundColor: 'rgba(255, 255, 255, 0.01)', borderTop: '1px solid var(--border)' }}>
                    <Link href={`/partidas/${match.id}/live`} className="btn-primary" style={{ backgroundColor: '#ef4444', boxShadow: 'none' }}>
                      <Play size={18} fill="white" />
                      Assistir Transmissão
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. SECTION: UPCOMING MATCHES */}
        <div style={{ marginBottom: '4rem' }}>
          <h2 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Calendar size={24} style={{ color: 'var(--accent)' }} />
            PRÓXIMAS PARTIDAS
          </h2>

          {upcomingMatches.length === 0 ? (
            <div className="premium-card text-center" style={{ padding: '4rem' }}>
              <Clock size={40} color="var(--text-tertiary)" style={{ margin: '0 auto 1rem' }} />
              <p style={{ color: 'var(--text-secondary)' }}>Sem próximas partidas agendadas no momento.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '2rem' }}>
              {upcomingMatches.map((match: any) => (
                <div key={match.id} className="premium-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '0', overflow: 'hidden' }}>
                  
                  {/* Top Details */}
                  <div style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                      <span style={{
                        backgroundColor: 'var(--accent-glow)',
                        color: 'var(--accent)',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        Confirmados
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', textTransform: 'none' }}>
                        {getWeekDay(match.date)}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span>{match.teamAName || match.teamA?.name || 'Time A'}</span>
                      <span style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', fontWeight: 'normal' }}>vs</span>
                      <span>{match.teamBName || match.teamB?.name || 'Time B'}</span>
                    </h3>

                    {/* Venue & Date list */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <MapPin size={16} style={{ color: 'var(--text-tertiary)' }} />
                        {match.venue.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Clock size={16} style={{ color: 'var(--text-tertiary)' }} />
                        {formatDate(match.date)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Users size={16} style={{ color: 'var(--text-tertiary)' }} />
                        {match._count.players} Jogadores Escalados
                      </div>
                    </div>
                  </div>

                  {/* Action bottom panel */}
                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    borderTop: '1px solid var(--border)',
                    padding: '1rem 1.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Tipo: {match.venue.type}</span>
                    <Link href={`/partidas/${match.id}`} className="btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                      Ficha do Jogo
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. SECTION: COMPLETED MATCHES */}
        <div>
          <h2 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
            <CheckCircle size={24} />
            PARTIDAS ENCERRADAS
          </h2>

          {completedMatches.length === 0 ? (
            <div className="premium-card text-center" style={{ padding: '3rem' }}>
              <p style={{ color: 'var(--text-tertiary)' }}>Nenhuma partida finalizada listada.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {completedMatches.map((match: any) => (
                <div key={match.id} className="premium-card" style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  gap: '2rem', 
                  flexWrap: 'wrap',
                  padding: '1.25rem 2rem',
                  opacity: 0.85
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flex: 1, minWidth: '280px' }}>
                    <div style={{
                      backgroundColor: 'var(--bg-tertiary)',
                      color: 'var(--text-tertiary)',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      textAlign: 'center'
                    }}>
                      Finalizado
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontWeight: '700', fontSize: '1.15rem' }}>
                        <span>{match.teamAName || match.teamA?.name || 'Time A'}</span>
                        
                        {/* Final score tag */}
                        <span style={{ 
                          fontSize: '1rem', 
                          backgroundColor: 'var(--bg-secondary)', 
                          border: '1px solid var(--border)',
                          padding: '0.2rem 0.6rem', 
                          borderRadius: '0.3rem',
                          fontFamily: 'monospace' 
                        }}>
                          {match.scoreA} - {match.scoreB}
                        </span>

                        <span>{match.teamBName || match.teamB?.name || 'Time B'}</span>
                      </div>
                      
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block', marginTop: '0.25rem' }}>
                        Local: {match.venue.name} • Data: {formatDate(match.date)}
                      </span>
                    </div>
                  </div>

                  <Link href={`/partidas/${match.id}`} className="btn-secondary" style={{ padding: '0.4rem 1.25rem', fontSize: '0.85rem' }}>
                    Ver Detalhes
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
