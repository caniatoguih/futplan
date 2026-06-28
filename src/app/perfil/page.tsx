'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { User as UserIcon, Mail, Shield, Trophy, Users, Star, Award, ChevronDown, Check, Loader2 } from 'lucide-react';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  position: string | null;
  goals: number;
  assists: number;
  matchesPlayed: number;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/users/profile');
      if (!res.ok) throw new Error('Falha ao carregar perfil');
      const data = await res.json();
      setProfile(data);
      setEditName(data.name || '');
      setEditPosition(data.position || 'Meio-campo');
      setEditImage(data.image || null);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao carregar dados do perfil.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
    } else if (status === 'authenticated') {
      fetchProfile();
    }
  }, [status, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload?type=profiles', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao enviar foto');
      }

      const data = await res.json();
      setEditImage(data.url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, position: editPosition, image: editImage }),
      });

      if (!res.ok) throw new Error('Erro ao salvar alterações');
      
      const data = await res.json();
      setProfile(data);
      setIsEditing(false);
      setSuccess('Perfil atualizado com sucesso!');
      
      // Auto-hide success message
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro ao atualizar.');
    } finally {
      setUpdating(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <span>Carregando dados do atleta...</span>
      </div>
    );
  }

  if (!session || !profile) return null;

  // FIFA overall stats logic helper (OVR)
  const calculateOVR = () => {
    const base = 50;
    const fromGoals = profile.goals * 2.5;
    const fromAssists = profile.assists * 1.5;
    const fromMatches = profile.matchesPlayed * 0.8;
    return Math.min(99, Math.max(50, Math.round(base + fromGoals + fromAssists + fromMatches)));
  };

  const getPositionAbbreviation = (pos: string | null) => {
    if (!pos) return 'JOG';
    const mapping: Record<string, string> = {
      'Goleiro': 'GOL',
      'Zagueiro': 'ZAG',
      'Lateral': 'LAT',
      'Volante': 'VOL',
      'Meio-campo': 'MEI',
      'Atacante': 'ATA',
    };
    return mapping[pos] || 'JOG';
  };

  const ovr = calculateOVR();
  const posAbbr = getPositionAbbreviation(profile.position);

  // Determine FIFA Card Rank color theme
  const getCardTheme = () => {
    if (ovr >= 85) return {
      bg: 'linear-gradient(135deg, #FFE066 0%, #F5A623 50%, #D0021B 100%)',
      border: 'rgba(255, 215, 0, 0.6)',
      glow: 'rgba(255, 215, 0, 0.4)',
      badge: '🏆 Lenda',
      color: '#fff',
      textShadow: '0 2px 4px rgba(0, 0, 0, 0.5)'
    };
    if (ovr >= 70) return {
      bg: 'linear-gradient(135deg, #B8C6DB 0%, #F5F7FA 100%)',
      border: 'rgba(192, 192, 192, 0.6)',
      glow: 'rgba(192, 192, 192, 0.3)',
      badge: '⭐ Craque',
      color: '#1e293b',
      textShadow: 'none'
    };
    return {
      bg: 'linear-gradient(135deg, #a8a29e 0%, #57534e 100%)',
      border: 'rgba(168, 162, 158, 0.4)',
      glow: 'rgba(120, 113, 108, 0.2)',
      badge: '🏃 Profissional',
      color: '#fff',
      textShadow: '0 1px 2px rgba(0,0,0,0.3)'
    };
  };

  const themeColors = getCardTheme();

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1100px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {success && (
          <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e', padding: '1rem', borderRadius: '0.75rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="animate-fade-in">
            <Check size={18} />
            {success}
          </div>
        )}

        {error && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '0.75rem', marginBottom: '2rem' }} className="animate-fade-in">
            {error}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: FIFA STYLE PLAYER CARD */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
            <h3 style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Card do Atleta</h3>
            
            {/* FIFA Card Wrapper */}
            <div style={{
              width: '320px',
              height: '460px',
              background: themeColors.bg,
              border: `3px solid ${themeColors.border}`,
              borderRadius: '2rem',
              boxShadow: `0 15px 35px ${themeColors.glow}, var(--shadow-lg)`,
              padding: '2.5rem 1.5rem 1.5rem 1.5rem',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              color: themeColors.color,
              transition: 'transform 0.3s ease',
            }}
            className="premium-card-fifa"
            >
              {/* Glossy overlay sheen */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0) 50%)',
                pointerEvents: 'none',
                zIndex: 2
              }} />

              {/* Rarity badge */}
              <div style={{
                position: 'absolute',
                top: '1.2rem',
                right: '1.5rem',
                backgroundColor: 'rgba(0,0,0,0.3)',
                color: '#fff',
                fontSize: '0.75rem',
                fontWeight: '700',
                padding: '0.25rem 0.6rem',
                borderRadius: '1rem',
                backdropFilter: 'blur(4px)',
                zIndex: 3
              }}>
                {themeColors.badge}
              </div>

              {/* Top rating section */}
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', zIndex: 3 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '4.5rem', fontWeight: '800', lineHeight: '1', fontFamily: 'Outfit, sans-serif' }}>{ovr}</span>
                  <span style={{ fontSize: '1.2rem', fontWeight: '700', letterSpacing: '0.05em', opacity: 0.9 }}>{posAbbr}</span>
                </div>
                
                {/* Photo frame */}
                <div style={{
                  width: '110px',
                  height: '110px',
                  borderRadius: '50%',
                  border: `3px solid ${themeColors.border}`,
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  boxShadow: 'var(--shadow-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden'
                }}>
                  {profile.image ? (
                    <img src={profile.image} alt={profile.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <UserIcon size={52} color="#fff" />
                  )}
                </div>
              </div>

              {/* Divider */}
              <div style={{ width: '80%', height: '2px', backgroundColor: themeColors.border, opacity: 0.5, margin: '1rem 0', zIndex: 3 }} />

              {/* Player Name */}
              <h2 style={{
                fontSize: '1.8rem',
                fontWeight: '800',
                textTransform: 'uppercase',
                fontFamily: 'Outfit, sans-serif',
                textAlign: 'center',
                margin: '0.5rem 0',
                zIndex: 3,
                textShadow: themeColors.textShadow
              }}>
                {profile.name?.split(' ')[0]}
              </h2>

              {/* Detail stats grid inside FIFA card */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                width: '100%',
                gap: '1rem',
                marginTop: '1.5rem',
                backgroundColor: 'rgba(0,0,0,0.12)',
                padding: '1.2rem 1rem',
                borderRadius: '1rem',
                backdropFilter: 'blur(6px)',
                zIndex: 3
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: '500', opacity: 0.7 }}>JOGOS</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: '800' }}>{profile.matchesPlayed}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderLeft: '1px solid rgba(255,255,255,0.15)', borderRight: '1px solid rgba(255,255,255,0.15)' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: '500', opacity: 0.7 }}>GOLS</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: '800' }}>{profile.goals}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: '500', opacity: 0.7 }}>ASSIST</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: '800' }}>{profile.assists}</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: DETAILED INFOS & FORM */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Info Card */}
            <div className="premium-card animate-fade-in" style={{ padding: '2.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.6rem' }}>Ficha Cadastral</h3>
                {!isEditing && (
                  <button onClick={() => setIsEditing(true)} className="btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                    Editar Atleta
                  </button>
                )}
              </div>

              {isEditing ? (
                <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nome do Atleta</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Posição Preferida</label>
                    <div style={{ position: 'relative' }}>
                      <select 
                        className="input-field" 
                        value={editPosition}
                        onChange={(e) => setEditPosition(e.target.value)}
                        style={{ appearance: 'none', WebkitAppearance: 'none' }}
                        required
                      >
                        <option value="Goleiro">Goleiro</option>
                        <option value="Zagueiro">Zagueiro</option>
                        <option value="Lateral">Lateral</option>
                        <option value="Volante">Volante</option>
                        <option value="Meio-campo">Meio-campo</option>
                        <option value="Atacante">Atacante</option>
                      </select>
                      <ChevronDown size={18} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-tertiary)' }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Foto de Perfil</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                      <div style={{
                        width: '70px',
                        height: '70px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--bg-tertiary)',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px solid var(--border)'
                      }}>
                        {editImage ? (
                          <img src={editImage} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <UserIcon size={32} color="var(--text-tertiary)" />
                        )}
                      </div>
                      
                      <div style={{ position: 'relative' }}>
                        <button type="button" className="btn-secondary" style={{ pointerEvents: 'none', fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                          {uploadingImage ? 'Enviando...' : 'Escolher Foto'}
                        </button>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleImageUpload}
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            opacity: 0,
                            cursor: 'pointer'
                          }}
                          disabled={uploadingImage}
                        />
                      </div>
                      {editImage && (
                        <button 
                          type="button" 
                          onClick={() => setEditImage(null)} 
                          style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button type="submit" className="btn-primary" disabled={updating} style={{ flex: 1 }}>
                      {updating ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                      {updating ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                    <button type="button" onClick={() => setIsEditing(false)} className="btn-secondary" style={{ flex: 1 }} disabled={updating}>
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ color: 'var(--accent)' }}><UserIcon size={20} /></div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block' }}>Nome Completo</span>
                      <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{profile.name}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ color: 'var(--accent)' }}><Mail size={20} /></div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block' }}>E-mail de Contato</span>
                      <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{profile.email}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ color: 'var(--accent)' }}><Shield size={20} /></div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block' }}>Função no Sistema</span>
                      <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{profile.role === 'ADMIN' ? 'Administrador' : 'Atleta Oficial'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ color: 'var(--accent)' }}><Star size={20} /></div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', display: 'block' }}>Posição de Especialidade</span>
                      <span style={{ fontWeight: '600', fontSize: '1.1rem', backgroundColor: 'var(--accent-glow)', color: 'var(--accent)', padding: '0.25rem 0.6rem', borderRadius: '0.5rem', display: 'inline-block', marginTop: '0.25rem' }}>
                        {profile.position || 'Não informada'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Performance Widgets (3 boxes grid) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1.5rem' }}>
              <div className="premium-card text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem 1rem' }}>
                <Trophy size={28} style={{ color: 'var(--accent)', marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>Partidas</span>
                <span style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem' }}>{profile.matchesPlayed}</span>
              </div>
              <div className="premium-card text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem 1rem' }}>
                <Award size={28} style={{ color: 'var(--accent)', marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>Gols</span>
                <span style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem' }}>{profile.goals}</span>
              </div>
              <div className="premium-card text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem 1rem' }}>
                <Users size={28} style={{ color: 'var(--accent)', marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>Assistências</span>
                <span style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.25rem' }}>{profile.assists}</span>
              </div>
            </div>

          </div>

        </div>
      </div>

      <style jsx global>{`
        .premium-card-fifa {
          transition: transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1), box-shadow 0.4s ease !important;
          cursor: pointer;
        }
        .premium-card-fifa:hover {
          transform: translateY(-8px) scale(1.02) rotate(1deg);
          box-shadow: 0 25px 45px rgba(255, 215, 0, 0.5), 0 10px 20px rgba(0,0,0,0.2) !important;
        }
      `}</style>
    </main>
  );
}
