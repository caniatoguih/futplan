'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { Calendar, MapPin, Users, Save, ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';

export default function NewMatchPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryVenueId = searchParams.get('venueId') || '';
  
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [venueId, setVenueId] = useState(queryVenueId);
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  
  const [venues, setVenues] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login?callbackUrl=/partidas/novo');
    }

    const fetchData = async () => {
      try {
        const [vRes, tRes] = await Promise.all([
          fetch('/api/venues'),
          fetch('/api/teams')
        ]);
        const vData = await vRes.json();
        const tData = await tRes.json();
        setVenues(vData);
        setTeams(tData);
      } catch (err) {
        console.error("Erro ao carregar dados:", err);
      } finally {
        setFetching(false);
      }
    };

    if (status === 'authenticated') {
      fetchData();
    }
  }, [status, router]);

  if (status === 'loading' || fetching) return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Carregando...</div>;
  if (!session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const matchDateTime = new Date(`${date}T${time}`);
      
      const res = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          date: matchDateTime.toISOString(), 
          venueId, 
          teamAId: teamAId || null, 
          teamBId: teamBId || null,
          teamAName: teamAId ? null : (teamAName || 'Time A'),
          teamBName: teamBId ? null : (teamBName || 'Time B')
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao agendar partida');
      }

      router.push('/partidas');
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
        <Link href="/partidas" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: '1.5rem' }}>
          <ArrowLeft size={18} />
          Voltar para Partidas
        </Link>

        <div className="premium-card animate-fade-in">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <Calendar size={48} color="var(--accent)" style={{ margin: '0 auto 1rem' }} />
            <h2>Agendar Partida</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Defina o local, horário e os times da sua pelada</p>
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Data</label>
                <div style={{ position: 'relative' }}>
                  <Calendar size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="date" 
                    className="input-field" 
                    style={{ paddingLeft: '3rem' }}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Horário</label>
                <div style={{ position: 'relative' }}>
                  <Clock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="time" 
                    className="input-field" 
                    style={{ paddingLeft: '3rem' }}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Local da Partida</label>
              <div style={{ position: 'relative' }}>
                <MapPin size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                <select 
                  className="input-field" 
                  style={{ paddingLeft: '3rem' }}
                  value={venueId}
                  onChange={(e) => setVenueId(e.target.value)}
                  required
                >
                  <option value="">Selecione um local...</option>
                  {venues.map((venue: any) => (
                    <option key={venue.id} value={venue.id}>{venue.name} ({venue.type})</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Time A</label>
                  <select 
                    className="input-field" 
                    value={teamAId}
                    onChange={(e) => setTeamAId(e.target.value)}
                  >
                    <option value="">Nome personalizado...</option>
                    {teams.map((team: any) => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </div>
                {!teamAId && (
                  <input 
                    type="text" 
                    placeholder="Nome do Time A" 
                    className="input-field"
                    value={teamAName}
                    onChange={(e) => setTeamAName(e.target.value)}
                  />
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Time B</label>
                  <select 
                    className="input-field" 
                    value={teamBId}
                    onChange={(e) => setTeamBId(e.target.value)}
                  >
                    <option value="">Nome personalizado...</option>
                    {teams.filter((t: any) => t.id !== teamAId).map((team: any) => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </div>
                {!teamBId && (
                  <input 
                    type="text" 
                    placeholder="Nome do Time B" 
                    className="input-field"
                    value={teamBName}
                    onChange={(e) => setTeamBName(e.target.value)}
                  />
                )}
              </div>
            </div>

            <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>Dica:</strong> Se você não selecionar times agora, poderá convidar jogadores individualmente e dividi-los em dois esquadrões pouco antes da partida começar.
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
              <Save size={20} />
              {loading ? 'Agendando...' : 'Agendar Partida'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
