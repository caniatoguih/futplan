'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, User, Loader2, UserPlus, CheckCircle } from 'lucide-react';

interface InvitePlayerSectionProps {
  matchId: string;
  confirmedUserIds: string[];
}

export default function InvitePlayerSection({ matchId, confirmedUserIds }: InvitePlayerSectionProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setResults([]);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Search users with debounce
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/users?search=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          // Filter out users who are already in the match
          const filtered = data.filter((u: any) => !confirmedUserIds.includes(u.id));
          setResults(filtered);
        }
      } catch (error) {
        console.error("Erro ao buscar usuários:", error);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query, confirmedUserIds]);

  const handleInvite = async (userId: string) => {
    setInvitingId(userId);
    setMessage(null);

    try {
      const res = await fetch(`/api/matches/${matchId}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: 'Jogador convidado com sucesso!', error: false });
        setQuery('');
        setResults([]);
        
        // Refresh Server Component parent data
        router.refresh();
        
        setTimeout(() => setMessage(null), 3000);
      } else {
        throw new Error(data.message || 'Erro ao convidar jogador');
      }
    } catch (error: any) {
      setMessage({ text: error.message || 'Erro ao convidar jogador', error: true });
      setTimeout(() => setMessage(null), 4000);
    } finally {
      setInvitingId(null);
    }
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

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {message && (
        <div style={{
          backgroundColor: message.error ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)',
          color: message.error ? '#ef4444' : '#22c55e',
          padding: '0.75rem 1rem',
          borderRadius: '0.5rem',
          fontSize: '0.85rem',
          marginBottom: '1rem',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          {!message.error && <CheckCircle size={16} />}
          {message.text}
        </div>
      )}

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <Search size={18} style={{ position: 'absolute', left: '1rem', color: 'var(--text-tertiary)' }} />
        <input
          type="text"
          className="input-field"
          placeholder="Pesquisar atleta cadastrado para convidar..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ paddingLeft: '3rem', fontSize: '0.9rem' }}
        />
        {searching && (
          <Loader2 size={16} className="animate-spin" style={{ position: 'absolute', right: '1rem', color: 'var(--accent)' }} />
        )}
      </div>

      {results.length > 0 && (
        <div 
          ref={dropdownRef}
          style={{
            position: 'absolute',
            top: '105%',
            left: 0,
            width: '100%',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '0.75rem',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 999,
            maxHeight: '220px',
            overflowY: 'auto',
            backdropFilter: 'blur(12px)',
            padding: '0.5rem 0'
          }}
        >
          {results.map((user) => {
            const isInviting = invitingId === user.id;
            const badgeColor = getPositionColor(user.position);

            return (
              <div 
                key={user.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.6rem 1.25rem',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                className="invite-row"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ 
                    width: '32px', 
                    height: '32px', 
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
                      <User size={16} color="var(--text-tertiary)" />
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700' }}>{user.name}</span>
                    <span style={{ 
                      fontSize: '0.65rem', 
                      fontWeight: '800', 
                      color: badgeColor,
                      fontFamily: 'monospace'
                    }}>
                      {getPositionAbbr(user.position)}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={() => handleInvite(user.id)}
                  disabled={isInviting}
                  className="btn-primary"
                  style={{
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    gap: '0.3rem',
                    borderRadius: '0.5rem',
                    boxShadow: 'none',
                    height: 'fit-content'
                  }}
                >
                  {isInviting ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <UserPlus size={12} />
                  )}
                  Convidar
                </button>
              </div>
            );
          })}
        </div>
      )}

      {query.trim().length >= 2 && !searching && results.length === 0 && (
        <div style={{
          position: 'absolute',
          top: '105%',
          left: 0,
          width: '100%',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '0.75rem',
          padding: '1rem',
          textAlign: 'center',
          fontSize: '0.85rem',
          color: 'var(--text-tertiary)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 999
        }}>
          Nenhum atleta disponível encontrado com este nome.
        </div>
      )}

      <style jsx global>{`
        .invite-row:hover {
          background-color: var(--bg-tertiary) !important;
        }
        .invite-row:last-child {
          border-bottom: none;
        }
      `}</style>
    </div>
  );
}
