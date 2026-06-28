'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Check, X, Calendar, MapPin, Inbox } from 'lucide-react';

export default function NotificationsBell() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Busca as notificações ativas
  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Erro ao buscar notificações:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Polling opcional a cada 30 segundos para manter notificações atualizadas
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Trata aceitar ou recusar convite
  const handleAction = async (notificationId: string, action: 'ACCEPT' | 'DECLINE') => {
    setLoadingActionId(notificationId);
    try {
      const res = await fetch(`/api/notifications/${notificationId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        throw new Error('Erro ao processar ação');
      }

      // Remove da lista local e atualiza contador
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      
      // Sincroniza dados da rota atual (caso o jogador esteja na página do jogo)
      router.refresh();
    } catch (error) {
      alert('Erro ao processar convite');
    } finally {
      setLoadingActionId(null);
    }
  };

  const unreadCount = notifications.length;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Botão do Sino */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-secondary"
        style={{
          padding: '0.6rem',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          cursor: 'pointer',
          border: '1px solid var(--border)',
          transition: 'all 0.2s ease',
        }}
        title="Notificações"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-3px',
              right: '-3px',
              backgroundColor: '#ef4444',
              color: 'white',
              fontSize: '0.7rem',
              fontWeight: '800',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 8px rgba(239, 68, 68, 0.6)',
              animation: 'pulse 2s infinite',
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Painel Dropdown */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '50px',
            width: '340px',
            backgroundColor: 'var(--card-bg)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--glass-border)',
            borderRadius: '1.25rem',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 100,
            overflow: 'hidden',
            animation: 'fadeIn 0.2s ease-out forwards',
          }}
        >
          {/* Header do Dropdown */}
          <div
            style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h3 style={{ fontSize: '1rem', fontWeight: '800', margin: 0 }}>Notificações</h3>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: '700',
                backgroundColor: unreadCount > 0 ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                color: unreadCount > 0 ? 'var(--accent)' : 'var(--text-secondary)',
                padding: '0.2rem 0.5rem',
                borderRadius: '0.3rem',
              }}
            >
              {unreadCount} pendente{unreadCount !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Lista de Notificações */}
          <div style={{ maxHeight: '350px', overflowY: 'auto', padding: '0.5rem' }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '1.25rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  marginBottom: '0.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  transition: 'background-color 0.2s ease',
                }}
              >
                {/* Cabeçalho do Convite */}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                  <div
                    style={{
                      backgroundColor: 'var(--accent-glow)',
                      color: 'var(--accent)',
                      padding: '0.4rem',
                      borderRadius: '0.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Calendar size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '800', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                      {n.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: '1.4' }}>
                      {n.message}
                    </div>
                  </div>
                </div>

                {/* Botões de Ação */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button
                    onClick={() => handleAction(n.id, 'ACCEPT')}
                    disabled={loadingActionId !== null}
                    className="btn-primary"
                    style={{
                      flex: 1,
                      padding: '0.4rem 0.75rem',
                      fontSize: '0.8rem',
                      borderRadius: '0.5rem',
                      boxShadow: 'none',
                      height: '32px',
                      cursor: 'pointer',
                      textDecoration: 'none',
                    }}
                  >
                    {loadingActionId === n.id ? (
                      '...'
                    ) : (
                      <>
                        <Check size={14} />
                        Aceitar
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleAction(n.id, 'DECLINE')}
                    disabled={loadingActionId !== null}
                    className="btn-secondary"
                    style={{
                      flex: 1,
                      padding: '0.4rem 0.75rem',
                      fontSize: '0.8rem',
                      borderRadius: '0.5rem',
                      height: '32px',
                      cursor: 'pointer',
                      border: '1px solid var(--border)',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem',
                      textDecoration: 'none',
                    }}
                  >
                    {loadingActionId === n.id ? (
                      '...'
                    ) : (
                      <>
                        <X size={14} />
                        Recusar
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}

            {/* Estado Vazio */}
            {unreadCount === 0 && (
              <div
                style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <Inbox size={32} color="var(--text-tertiary)" />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
                  Nenhum convite ou notificação por aqui.
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
