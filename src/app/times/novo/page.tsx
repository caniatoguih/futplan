'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { Shield, ImageIcon, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewTeamPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login?callbackUrl=/times/novo');
    }
  }, [status, router]);

  if (status === 'loading') return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando...</div>;
  if (!session) return null;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload?type=teams', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao enviar escudo');
      }

      const data = await res.json();
      setLogo(data.url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, logo }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao criar time');
      }

      router.push('/times');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '600px', margin: '3rem auto', padding: '0 2rem' }}>
        <Link href="/times" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '1.5rem' }}>
          <ArrowLeft size={18} />
          Voltar para Times
        </Link>

        <div className="premium-card animate-fade-in">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <Shield size={48} color="var(--accent)" style={{ margin: '0 auto 1rem' }} />
            <h2>Fundar Novo Time</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Dê um nome e uma identidade ao seu esquadrão</p>
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Nome do Time</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Ex: Real Matismo FC"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Escudo / Logo do Time</label>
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
                  {logo ? (
                    <img src={logo} alt="Escudo do Time" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Shield size={32} color="var(--text-tertiary)" />
                  )}
                </div>
                
                <div style={{ position: 'relative' }}>
                  <button type="button" className="btn-secondary" style={{ pointerEvents: 'none', fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                    {uploadingLogo ? 'Enviando...' : 'Escolher Escudo'}
                  </button>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleLogoUpload}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer'
                    }}
                    disabled={uploadingLogo || loading}
                  />
                </div>
                {logo && (
                  <button 
                    type="button" 
                    onClick={() => setLogo('')} 
                    style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>Nota:</strong> Como fundador, você será automaticamente o proprietário deste time e poderá gerenciar membros futuramente.
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
              <Save size={20} />
              {loading ? 'Fundando...' : 'Fundar Time'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
