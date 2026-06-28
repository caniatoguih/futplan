'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, UserMinus } from 'lucide-react';

interface JoinButtonProps {
  matchId: string;
  isJoined: boolean;
}

export default function JoinButton({ matchId, isJoined }: JoinButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleToggleJoin = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/players`, {
        method: 'POST',
      });

      if (!res.ok) {
        throw new Error('Erro ao processar participação');
      }

      router.refresh();
    } catch (error) {
      alert('Erro ao processar participação');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handleToggleJoin} 
      className={isJoined ? "btn-secondary" : "btn-primary"}
      disabled={loading}
      style={{ minWidth: '160px' }}
    >
      {loading ? (
        'Processando...'
      ) : isJoined ? (
        <>
          <UserMinus size={20} />
          Sair da Partida
        </>
      ) : (
        <>
          <UserPlus size={20} />
          Participar
        </>
      )}
    </button>
  );
}
