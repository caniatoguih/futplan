'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { MapPin, Image as ImageIcon, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewVenuePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [name, setName] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [type, setType] = useState('Society');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  
  const [cep, setCep] = useState('');
  const [fetchingCep, setFetchingCep] = useState(false);

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    
    let formattedValue = rawValue;
    if (rawValue.length > 5) {
      formattedValue = `${rawValue.slice(0, 5)}-${rawValue.slice(5, 8)}`;
    }
    setCep(formattedValue);

    if (rawValue.length === 8) {
      setFetchingCep(true);
      setError('');
      try {
        const res = await fetch(`https://viacep.com.br/ws/${rawValue}/json/`);
        if (!res.ok) throw new Error('CEP não encontrado');
        
        const data = await res.json();
        if (data.erro) {
          throw new Error('CEP não encontrado');
        }

        setStreet(data.logradouro || '');
        setNeighborhood(data.bairro || '');
        setCity(data.localidade || '');
        setState(data.uf || '');
      } catch (err: any) {
        setError('Não foi possível buscar o CEP. Por favor, digite o endereço manualmente.');
      } finally {
        setFetchingCep(false);
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao enviar imagem');
      }

      const data = await res.json();
      setImage(data.url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated' || (status === 'authenticated' && (session.user as any).role !== 'ADMIN')) {
      router.push('/locais');
    }
  }, [status, session, router]);

  if (status === 'loading') return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando...</div>;
  if (!session || (session.user as any).role !== 'ADMIN') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const fullAddress = [
        street,
        number ? `Nº ${number}` : '',
        complement ? `(${complement})` : '',
        neighborhood,
        state ? `${city} - ${state}` : city
      ].filter(Boolean).join(', ');

      const res = await fetch('/api/venues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address: fullAddress, type, image }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao criar local');
      }

      router.push('/locais');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '800px', margin: '3rem auto', padding: '0 2rem' }}>
        <Link href="/locais" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '1.5rem' }}>
          <ArrowLeft size={18} />
          Voltar para Locais
        </Link>

        <div className="premium-card animate-fade-in">
          <h2 style={{ marginBottom: '2rem' }}>Cadastrar Novo Local</h2>

          {error && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Nome do Local</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Ex: Arena Soccer Pro"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>CEP</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="00000-000"
                  maxLength={9}
                  value={cep}
                  onChange={handleCepChange}
                  style={{ border: fetchingCep ? '1px solid var(--accent)' : undefined }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>
                  Rua / Logradouro {fetchingCep && <span style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 'normal' }}>(Buscando...)</span>}
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="text" 
                    className="input-field" 
                    style={{ paddingLeft: '3rem' }}
                    placeholder="Ex: Av. Paulista"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1.5fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Número</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ex: 123"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Complemento</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ex: Bloco A, Sala 4"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Bairro</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ex: Centro"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Cidade</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ex: São Paulo"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Estado (UF)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ex: SP"
                  maxLength={2}
                  value={state}
                  onChange={(e) => setState(e.target.value.toUpperCase())}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Tipo de Quadra</label>
              <select 
                className="input-field" 
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
              >
                <option value="Society">Society</option>
                <option value="Futsal">Futsal</option>
                <option value="Campo">Campo</option>
                <option value="Areia">Areia</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Foto do Local</label>
              <div style={{ 
                border: '2px dashed var(--border)', 
                borderRadius: '0.75rem', 
                padding: '2rem 1.5rem', 
                textAlign: 'center', 
                cursor: 'pointer',
                position: 'relative',
                backgroundColor: 'var(--bg-secondary)',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '160px'
              }}>
                <input 
                  type="file" 
                  accept="image/*"
                  style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    width: '100%', 
                    height: '100%', 
                    opacity: 0, 
                    cursor: 'pointer',
                    zIndex: 10
                  }}
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
                {image ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', zIndex: 20 }}>
                    <img 
                      src={image} 
                      alt="Preview do Local" 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '200px', 
                        borderRadius: '0.5rem', 
                        objectFit: 'cover',
                        boxShadow: 'var(--shadow-md)'
                      }} 
                    />
                    <button 
                      type="button" 
                      onClick={() => setImage('')} 
                      style={{ 
                        fontSize: '0.85rem', 
                        color: '#ef4444', 
                        border: 'none', 
                        background: 'none', 
                        cursor: 'pointer',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      Remover Imagem
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', color: 'var(--text-secondary)' }}>
                    <ImageIcon size={32} style={{ color: 'var(--accent)' }} />
                    <span style={{ fontWeight: '500' }}>
                      {uploading ? 'Enviando imagem...' : 'Clique ou arraste uma foto aqui'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                      Formatos aceitos: PNG, JPG, JPEG (Máx. 5MB)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
              <Save size={20} />
              {loading ? 'Salvando...' : 'Salvar Local'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
