import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { Calendar, MapPin, Users, Trophy, Play, ArrowLeft, User as UserIcon, Shield, Clock, UserPlus } from "lucide-react";
import Link from "next/link";
import JoinButton from "@/app/partidas/[id]/JoinButton";
import InvitePlayerSection from "@/app/partidas/[id]/InvitePlayerSection";
import { redirect } from "next/navigation";

export default async function MatchDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const { id: matchId } = await params;

  const match: any = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      venue: true,
      teamA: true,
      teamB: true,
      organizer: true,
      players: {
        include: {
          user: true
        }
      }
    }
  });

  if (!match) {
    redirect("/partidas");
  }

  const isOrganizer = (session?.user as any)?.id === match.createdById;
  const isJoined = match.players.some((p: any) => p.userId === (session?.user as any)?.id);

  const playersA = match.players.filter((p: any) => p.team === "A");
  const playersB = match.players.filter((p: any) => p.team === "B");
  const playersNone = match.players.filter((p: any) => p.team === "NONE");

  const formatDate = (date: Date) => {
    const weekdays = [
      'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
      'quinta-feira', 'sexta-feira', 'sábado'
    ];
    const months = [
      'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];
    
    const weekday = weekdays[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} de ${month} de ${year} às ${hours}:${minutes}`;
  };

  const getPositionBadge = (position: string | null) => {
    if (!position) return { abbr: 'JOG', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' };
    const mapping: Record<string, { abbr: string; color: string; bg: string }> = {
      'Goleiro': { abbr: 'GOL', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
      'Zagueiro': { abbr: 'ZAG', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
      'Lateral': { abbr: 'LAT', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
      'Volante': { abbr: 'VOL', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
      'Meio-campo': { abbr: 'MEI', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
      'Atacante': { abbr: 'ATA', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
    };
    return mapping[position] || { abbr: 'JOG', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' };
  };

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Back navigation */}
        <Link href="/partidas" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '2rem' }}>
          <ArrowLeft size={18} />
          Voltar para Partidas
        </Link>

        {/* 1. SCOREBOARD/HEADER BLOCK */}
        <div style={{
          border: match.status === 'LIVE' ? '2px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--glass-border)',
          boxShadow: match.status === 'LIVE' ? '0 15px 40px rgba(239, 68, 68, 0.1)' : 'var(--shadow-lg)',
          borderRadius: '1.5rem',
          overflow: 'hidden',
          marginBottom: '3rem',
        }} className="premium-card animate-fade-in">
          
          {/* Top meta row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 2rem', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ 
                backgroundColor: match.status === 'LIVE' ? '#ef4444' : match.status === 'FINISHED' ? 'var(--bg-tertiary)' : 'var(--accent-glow)', 
                color: match.status === 'LIVE' ? 'white' : match.status === 'FINISHED' ? 'var(--text-secondary)' : 'var(--accent)', 
                padding: '0.3rem 0.75rem', 
                borderRadius: '0.5rem', 
                fontSize: '0.75rem', 
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                {match.status === 'LIVE' ? 'AO VIVO' : match.status === 'FINISHED' ? 'FINALIZADA' : 'AGENDADA'}
              </span>

              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={16} />
                {match.venue.name} • <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>{match.venue.type}</span>
              </div>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
              Organizado por {match.organizer.name}
            </span>
          </div>

          {/* Core Scoreboard Display */}
          <div style={{ padding: '3rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '2rem' }}>
              
              {/* Home Team */}
              <div style={{ textAlign: 'center', flex: 1, minWidth: '150px' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'Outfit, sans-serif' }}>
                  {match.teamAName || match.teamA?.name || 'Time A'}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: '600' }}>Time Mandante</span>
              </div>

              {/* Central Box (Score or Clock) */}
              {match.status === 'LIVE' || match.status === 'FINISHED' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div style={{ 
                    fontSize: '4rem', 
                    fontWeight: '900', 
                    backgroundColor: 'var(--bg-tertiary)', 
                    padding: '0.5rem 1.75rem', 
                    borderRadius: '1rem', 
                    fontFamily: 'monospace',
                    boxShadow: 'var(--shadow-sm)'
                  }}>
                    {match.scoreA}
                  </div>
                  <span style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-tertiary)' }}>VS</span>
                  <div style={{ 
                    fontSize: '4rem', 
                    fontWeight: '900', 
                    backgroundColor: 'var(--bg-tertiary)', 
                    padding: '0.5rem 1.75rem', 
                    borderRadius: '1rem', 
                    fontFamily: 'monospace',
                    boxShadow: 'var(--shadow-sm)'
                  }}>
                    {match.scoreB}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', backgroundColor: 'var(--bg-secondary)', padding: '1rem 2rem', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                  <Clock size={24} style={{ color: 'var(--accent)', marginBottom: '0.25rem' }} />
                  <span style={{ fontSize: '1.25rem', fontWeight: '800', fontFamily: 'monospace' }}>
                    {match.date.getHours()}:{match.date.getMinutes().toString().padStart(2, '0')}
                  </span>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Horário do Jogo</span>
                </div>
              )}

              {/* Away Team */}
              <div style={{ textAlign: 'center', flex: 1, minWidth: '150px' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'Outfit, sans-serif' }}>
                  {match.teamBName || match.teamB?.name || 'Time B'}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: '600' }}>Time Visitante</span>
              </div>
            </div>

            {/* Date Details Bar */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              color: 'var(--text-secondary)', 
              fontSize: '0.95rem',
              backgroundColor: 'var(--bg-secondary)',
              padding: '0.5rem 1.5rem',
              borderRadius: '2rem',
              border: '1px solid var(--border)'
            }}>
              <Calendar size={18} style={{ color: 'var(--accent)' }} />
              <span style={{ fontWeight: '600' }}>{formatDate(match.date)}</span>
            </div>
          </div>

          {/* Action Row */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '1.25rem 2rem', 
            backgroundColor: 'rgba(255,255,255,0.01)', 
            borderTop: '1px solid var(--border)',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <Users size={18} style={{ color: 'var(--text-tertiary)' }} />
              <span>{match.players.length} Atletas Confirmados</span>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              {match.status !== 'FINISHED' && match.status !== 'CANCELLED' && (
                <>
                  <JoinButton matchId={match.id} isJoined={isJoined} />
                  
                  <Link href={`/partidas/${match.id}/live`} className="btn-secondary" style={{ textDecoration: 'none' }}>
                    <Play size={18} style={{ color: 'var(--accent)' }} />
                    Transmissão ao Vivo
                  </Link>
                  
                  {isOrganizer && (
                    <Link href={`/partidas/${match.id}/organizar`} className="btn-secondary" style={{ textDecoration: 'none' }}>
                      <Shield size={18} />
                      Escalar Times
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* 2. TEAM ROSTER LISTS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          
          {/* TEAM A COLUMN */}
          <div className="premium-card" style={{ padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '2px solid var(--accent)', paddingBottom: '0.75rem' }}>
              <Shield size={20} color="var(--accent)" />
              {match.teamA?.name || 'Time Mandante'}
              <span style={{ marginLeft: 'auto', fontSize: '0.85rem', backgroundColor: 'var(--accent-glow)', color: 'var(--accent)', padding: '0.2rem 0.5rem', borderRadius: '0.3rem', fontWeight: '700' }}>
                {playersA.length} escalados
              </span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {playersA.map((p: any) => {
                const badge = getPositionBadge(p.user.position);
                return (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ 
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-tertiary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)'
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={18} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <span style={{ fontWeight: '600' }}>{p.user.name}</span>
                    </div>
                    
                    <span style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: '800', 
                      color: badge.color, 
                      backgroundColor: badge.bg, 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '0.4rem',
                      fontFamily: 'monospace'
                    }}>
                      {badge.abbr}
                    </span>
                  </div>
                );
              })}
              {playersA.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                  Nenhum jogador escalado para o Time Mandante ainda.
                </div>
              )}
            </div>
          </div>

          {/* TEAM B COLUMN */}
          <div className="premium-card" style={{ padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '2px solid #f59e0b', paddingBottom: '0.75rem' }}>
              <Shield size={20} color="#f59e0b" />
              {match.teamB?.name || 'Time Visitante'}
              <span style={{ marginLeft: 'auto', fontSize: '0.85rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', padding: '0.2rem 0.5rem', borderRadius: '0.3rem', fontWeight: '700' }}>
                {playersB.length} escalados
              </span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {playersB.map((p: any) => {
                const badge = getPositionBadge(p.user.position);
                return (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ 
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-tertiary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)'
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={18} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <span style={{ fontWeight: '600' }}>{p.user.name}</span>
                    </div>
                    
                    <span style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: '800', 
                      color: badge.color, 
                      backgroundColor: badge.bg, 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '0.4rem',
                      fontFamily: 'monospace'
                    }}>
                      {badge.abbr}
                    </span>
                  </div>
                );
              })}
              {playersB.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                  Nenhum jogador escalado para o Time Visitante ainda.
                </div>
              )}
            </div>
          </div>

          {/* CONFIRMED ATHLETES (WAITING ROOM / DRAFT ROOM) */}
          <div className="premium-card" style={{ padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '2px solid var(--border)', paddingBottom: '0.75rem' }}>
              <Users size={20} color="var(--text-secondary)" />
              Confirmados Sem Time
              <span style={{ marginLeft: 'auto', fontSize: '0.85rem', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', padding: '0.25rem 0.5rem', borderRadius: '0.3rem', fontWeight: '700' }}>
                {playersNone.length} atletas
              </span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: isOrganizer && match.status !== 'FINISHED' && match.status !== 'CANCELLED' ? '2rem' : '0' }}>
              {playersNone.map((p: any) => {
                const badge = getPositionBadge(p.user.position);
                return (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ 
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--bg-tertiary)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid var(--border)'
                      }}>
                        {p.user.image ? (
                          <img src={p.user.image} alt={p.user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={18} color="var(--text-tertiary)" />
                        )}
                      </div>
                      <span style={{ fontWeight: '600' }}>{p.user.name}</span>
                    </div>
                    
                    <span style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: '800', 
                      color: badge.color, 
                      backgroundColor: badge.bg, 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '0.4rem',
                      fontFamily: 'monospace'
                    }}>
                      {badge.abbr}
                    </span>
                  </div>
                );
              })}
              {playersNone.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                  Todos os atletas confirmados já foram escalados em times!
                </div>
              )}
            </div>

            {/* INJECT INVITE SECTION HERE IF ORGANIZER */}
            {isOrganizer && match.status !== 'FINISHED' && match.status !== 'CANCELLED' && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '800', marginBottom: '1rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <UserPlus size={16} style={{ color: 'var(--accent)' }} />
                  Convidar Outro Atleta
                </h4>
                <InvitePlayerSection matchId={match.id} confirmedUserIds={match.players.map((p: any) => p.userId)} />
              </div>
            )}
          </div>

        </div>
      </div>
    </main>
  );
}
