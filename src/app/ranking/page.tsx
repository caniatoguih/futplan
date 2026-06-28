'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import { Trophy, Award, Users, Star, User as UserIcon, Loader2 } from 'lucide-react';

interface LeaderboardUser {
  id: string;
  name: string;
  image: string | null;
  position: string | null;
  goals?: number;
  assists?: number;
  matchesPlayed?: number;
}

interface LeaderboardData {
  scorers: LeaderboardUser[];
  assistants: LeaderboardUser[];
  matches: LeaderboardUser[];
}

export default function RankingPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [activeTab, setActiveTab] = useState<'scorers' | 'assistants' | 'matches'>('scorers');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await fetch('/api/users/leaderboard');
        if (!res.ok) throw new Error('Falha ao carregar dados do ranking');
        const leaderboardData = await res.json();
        setData(leaderboardData);
      } catch (err: any) {
        console.error(err);
        setError('Erro ao carregar o ranking geral.');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <span>Calculando estatísticas dos atletas...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <main>
        <Navbar />
        <div style={{ maxWidth: '800px', margin: '5rem auto', padding: '0 2rem', textAlign: 'center' }}>
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '2rem', borderRadius: '1rem' }}>
            {error || 'Erro ao carregar ranking.'}
          </div>
        </div>
      </main>
    );
  }

  // Get active list based on tab
  const getActiveList = () => {
    switch (activeTab) {
      case 'scorers': return data.scorers;
      case 'assistants': return data.assistants;
      case 'matches': return data.matches;
    }
  };

  const getStatValue = (user: LeaderboardUser) => {
    switch (activeTab) {
      case 'scorers': return `${user.goals || 0} Gols`;
      case 'assistants': return `${user.assists || 0} Assistências`;
      case 'matches': return `${user.matchesPlayed || 0} Partidas`;
    }
  };

  const activeList = getActiveList();
  
  // Split into Top 3 and the rest
  const top3 = activeList.slice(0, 3);
  const remaining = activeList.slice(3);

  // Rearrange top 3 for standard podium order: [2nd, 1st, 3rd]
  const podiumOrder = [];
  if (top3[1]) podiumOrder.push({ ...top3[1], place: 2 }); // 2nd Place (Left)
  if (top3[0]) podiumOrder.push({ ...top3[0], place: 1 }); // 1st Place (Center)
  if (top3[2]) podiumOrder.push({ ...top3[2], place: 3 }); // 3rd Place (Right)

  const getPodiumStyles = (place: number) => {
    switch (place) {
      case 1:
        return {
          cardHeight: '260px',
          color: '#FFE066',
          bg: 'linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 215, 0, 0.05) 100%)',
          border: '2px solid rgba(255, 215, 0, 0.5)',
          crownSize: 32,
          avatarSize: '80px',
          badgeText: '🏆 1º Lugar'
        };
      case 2:
        return {
          cardHeight: '220px',
          color: '#B8C6DB',
          bg: 'linear-gradient(135deg, rgba(192, 192, 192, 0.15) 0%, rgba(192, 192, 192, 0.03) 100%)',
          border: '1px solid rgba(192, 192, 192, 0.3)',
          crownSize: 24,
          avatarSize: '70px',
          badgeText: '🥈 2º Lugar'
        };
      case 3:
        return {
          cardHeight: '200px',
          color: '#cd7f32',
          bg: 'linear-gradient(135deg, rgba(205, 127, 50, 0.15) 0%, rgba(205, 127, 50, 0.03) 100%)',
          border: '1px solid rgba(205, 127, 50, 0.3)',
          crownSize: 24,
          avatarSize: '65px',
          badgeText: '🥉 3º Lugar'
        };
      default:
        return {};
    }
  };

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.8rem', marginBottom: '0.5rem' }}>
            Hall da Fama <span className="text-gradient">Futplan</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>Estatísticas globais e rankings gerais da temporada</p>
        </div>

        {/* Dynamic Category Tabs */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '1rem',
          marginBottom: '4rem',
          backgroundColor: 'var(--bg-secondary)',
          padding: '0.5rem',
          borderRadius: '1rem',
          border: '1px solid var(--border)',
          maxWidth: '500px',
          margin: '0 auto 4rem auto'
        }}>
          <button 
            onClick={() => setActiveTab('scorers')} 
            className={activeTab === 'scorers' ? 'btn-primary' : 'btn-secondary'}
            style={{ flex: 1, padding: '0.6rem 1rem', fontSize: '0.9rem', border: 'none' }}
          >
            ⚽ Artilharia
          </button>
          <button 
            onClick={() => setActiveTab('assistants')} 
            className={activeTab === 'assistants' ? 'btn-primary' : 'btn-secondary'}
            style={{ flex: 1, padding: '0.6rem 1rem', fontSize: '0.9rem', border: 'none' }}
          >
            👟 Assistências
          </button>
          <button 
            onClick={() => setActiveTab('matches')} 
            className={activeTab === 'matches' ? 'btn-primary' : 'btn-secondary'}
            style={{ flex: 1, padding: '0.6rem 1rem', fontSize: '0.9rem', border: 'none' }}
          >
            🏃 Presença
          </button>
        </div>

        {/* Empty state check */}
        {activeList.length === 0 ? (
          <div className="premium-card text-center" style={{ padding: '5rem' }}>
            <Award size={48} color="var(--text-tertiary)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Nenhuma estatística registrada nessa categoria ainda.</p>
          </div>
        ) : (
          <>
            {/* 3D PODIUM SECTOR */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              gap: '1.5rem',
              marginBottom: '4rem',
              flexWrap: 'wrap',
              paddingTop: '2rem'
            }}>
              {podiumOrder.map((user) => {
                const style = getPodiumStyles(user.place)!;
                const isCurrentUser = session?.user?.email === user.name || (session?.user as any)?.id === user.id;

                return (
                  <div key={user.id} style={{
                    width: '260px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    order: user.place === 2 ? 1 : user.place === 1 ? 2 : 3
                  }}>
                    
                    {/* Crown or Star Icon */}
                    <div style={{ marginBottom: '0.5rem', transform: user.place === 1 ? 'scale(1.2)' : 'none', filter: `drop-shadow(0 4px 10px ${style.color})` }}>
                      <Star size={style.crownSize} fill={style.color} color={style.color} />
                    </div>

                    {/* Avatar with shining glow */}
                    <div style={{
                      width: style.avatarSize,
                      height: style.avatarSize,
                      borderRadius: '50%',
                      border: `3px solid ${style.color}`,
                      boxShadow: `0 0 20px ${style.color}40`,
                      marginBottom: '1rem',
                      overflow: 'hidden',
                      backgroundColor: 'var(--bg-tertiary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 5
                    }}>
                      {user.image ? (
                        <img src={user.image} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <UserIcon size={32} color="var(--text-secondary)" />
                      )}
                    </div>

                    {/* Podium pedestal card */}
                    <div style={{
                      width: '100%',
                      height: style.cardHeight,
                      background: style.bg,
                      border: style.border,
                      borderRadius: '1.5rem 1.5rem 1rem 1rem',
                      padding: '1.5rem 1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      boxShadow: 'var(--shadow-lg)',
                      backdropFilter: 'blur(10px)',
                      position: 'relative'
                    }}
                    className={`podium-card-${user.place}`}
                    >
                      <div style={{ textAlign: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: style.color, display: 'block', marginBottom: '0.25rem' }}>
                          {style.badgeText}
                        </span>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '220px' }}>
                          {user.name} {isCurrentUser && ' (Você)'}
                        </h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', backgroundColor: 'var(--bg-tertiary)', padding: '0.25rem 0.5rem', borderRadius: '0.4rem', marginTop: '0.25rem', display: 'inline-block' }}>
                          {user.position || 'Jogador'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <span style={{ fontSize: '1.8rem', fontWeight: '800', color: style.color }}>
                          {getStatValue(user).split(' ')[0]}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                          {getStatValue(user).split(' ').slice(1).join(' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* REMAINING RANKINGS LIST (Positions 4 to 10) */}
            {remaining.length > 0 && (
              <div className="premium-card animate-fade-in" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1.5rem', fontSize: '1.3rem' }}>Outras Posições</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {remaining.map((user, index) => {
                    const place = index + 4;
                    const isCurrentUser = session?.user?.email === user.name || (session?.user as any)?.id === user.id;

                    return (
                      <div 
                        key={user.id} 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '1rem 1.5rem',
                          backgroundColor: isCurrentUser ? 'var(--accent-glow)' : 'var(--bg-secondary)',
                          border: isCurrentUser ? '1px solid var(--accent)' : '1px solid var(--border)',
                          borderRadius: '1rem',
                          transition: 'transform 0.2s ease',
                        }}
                        className="ranking-row"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                          {/* Rank placement */}
                          <span style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-secondary)', width: '24px', textAlign: 'center' }}>
                            {place}º
                          </span>

                          {/* Avatar */}
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--bg-tertiary)',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid var(--border)'
                          }}>
                            {user.image ? (
                              <img src={user.image} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <UserIcon size={18} color="var(--text-secondary)" />
                            )}
                          </div>

                          {/* Name and Position */}
                          <div>
                            <span style={{ fontWeight: '700', fontSize: '1rem', display: 'block' }}>
                              {user.name} {isCurrentUser && <span style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>(Você)</span>}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                              {user.position || 'Jogador'}
                            </span>
                          </div>
                        </div>

                        {/* Stat value */}
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: '800', fontSize: '1.2rem', color: 'var(--accent)' }}>
                            {getStatValue(user)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <style jsx global>{`
        .podium-card-1 {
          transition: transform 0.3s ease;
        }
        .podium-card-1:hover {
          transform: translateY(-5px);
        }
        .podium-card-2, .podium-card-3 {
          transition: transform 0.3s ease;
        }
        .podium-card-2:hover, .podium-card-3:hover {
          transform: translateY(-3px);
        }
        .ranking-row:hover {
          transform: translateX(4px);
        }
      `}</style>
    </main>
  );
}
