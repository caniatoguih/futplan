'use client';

import { useState, useEffect, use } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { MapPin, Image as ImageIcon, Save, ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function EditVenuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: venueId } = use(params);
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
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [cep, setCep] = useState('');
  const [fetchingCep, setFetchingCep] = useState(false);

  // Busca dados do local ao carregar
  useEffect(() => {
    const fetchVenue = async () => {
      try {
        const res = await fetch(`/api/venues/${venueId}`);
        if (!res.ok) {
          throw new Error('Local não encontrado');
        }
        const data = await res.json();
        setName(data.name);
        setType(data.type);
        setImage(data.image || '');

        // Parser inteligente de endereço completo de volta para os campos originais
        const rawAddress = data.address || '';
        const parts = rawAddress.split(', ');
        
        let parsedStreet = '';
        let parsedNumber = '';
        let parsedComplement = '';
        let parsedNeighborhood = '';
        let parsedCity = '';
        let parsedState = '';
        
        let partIndex = 0;
        
        if (parts.length > 0) {
          parsedStreet = parts[0];
          partIndex = 1;
        }
        
        if (parts.length > partIndex && parts[partIndex].startsWith('Nº ')) {
          parsedNumber = parts[partIndex].replace('Nº ', '');
          partIndex++;
        }
        
        if (parts.length > partIndex && parts[partIndex].startsWith('(') && parts[partIndex].endsWith(')')) {
          parsedComplement = parts[partIndex].slice(1, -1);
          partIndex++;
        }
        
        if (parts.length > partIndex) {
          if (!parts[partIndex].includes(' - ')) {
            parsedNeighborhood = parts[partIndex];
            partIndex++;
          }
        }
        
        if (parts.length > partIndex) {
          const cityStatePart = parts[partIndex];
          if (cityStatePart.includes(' - ')) {
            const [c, s] = cityStatePart.split(' - ');
            parsedCity = c;
            parsedState = s;
          } else {
            parsedCity = cityStatePart;
          }
        } else if (parts.length > 0 && parts[parts.length - 1].includes(' - ')) {
          const [c, s] = parts[parts.length - 1].split(' - ');
          parsedCity = c;
          parsedState = s;
        }

        setStreet(parsedStreet);
        setNumber(parsedNumber);
        setComplement(parsedComplement);
        setNeighborhood(parsedNeighborhood);
        setCity(parsedCity);
        setState(parsedState);

      } catch (err: any) {
        setError(err.message || 'Erro ao carregar dados do local');
      } finally {
        setLoading(false);
      }
    };

    fetchVenue();
  }, [venueId]);

  // Autopreenchimento de endereço por CEP (idêntico à criação)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      // Compila novamente o endereço completo a partir dos campos individuais
      const fullAddress = [
        street,
        number ? `Nº ${number}` : '',
        complement ? `(${complement})` : '',
        neighborhood,
        state ? `${city} - ${state}` : city
      ].filter(Boolean).join(', ');

      const res = await fetch(`/api/venues/${venueId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address: fullAddress, type, image }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao atualizar local');
      }

      router.push('/locais');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Deseja realmente excluir este local de jogo? Esta ação é irreversível.')) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      const res = await fetch(`/api/venues/${venueId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao excluir local');
      }

      router.push('/locais');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  };

  // Verifica autorização de administrador
  useEffect(() => {
    if (status === 'unauthenticated' || (status === 'authenticated' && (session.user as any).role !== 'ADMIN')) {
      router.push('/locais');
    }
  }, [status, session, router]);

  if (status === 'loading' || loading) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando dados do local...</div>;
  if (!session || (session.user as any).role !== 'ADMIN') return null;

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '800px', margin: '3rem auto', padding: '0 2rem' }}>
        <Link href="/locais" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '1.5rem' }}>
          <ArrowLeft size={18} />
          Voltar para Locais
        </Link>

        <div className="premium-card animate-fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h2 style={{ margin: 0 }}>Editar Local de Jogo</h2>
            <button
              onClick={handleDelete}
              disabled={deleting || saving}
              className="btn-secondary"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                cursor: 'pointer',
                textDecoration: 'none'
              }}
            >
              <Trash2 size={16} />
              {deleting ? 'Excluindo...' : 'Excluir Local'}
            </button>
          </div>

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
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Imagem do Local</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{
                  width: '100px',
                  height: '70px',
                  borderRadius: '0.5rem',
                  backgroundColor: 'var(--bg-tertiary)',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--border)',
                  backgroundImage: image ? `url(${image})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}>
                  {!image && <ImageIcon size={28} color="var(--text-tertiary)" />}
                </div>
                
                <div style={{ position: 'relative' }}>
                  <button type="button" className="btn-secondary" style={{ pointerEvents: 'none', fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                    {uploading ? 'Enviando...' : 'Escolher Imagem'}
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
                    disabled={uploading || saving || deleting}
                  />
                </div>
                {image && (
                  <button 
                    type="button" 
                    onClick={() => setImage('')} 
                    style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={saving || deleting}>
              <Save size={20} />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
