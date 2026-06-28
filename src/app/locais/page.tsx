import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { MapPin, Plus, Home } from "lucide-react";
import Link from "next/link";

export default async function VenuesPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";

  const venues = await prisma.venue.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem' }}>Locais de Partida</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Encontre o melhor campo para o seu jogo</p>
          </div>
          
          {isAdmin && (
            <Link href="/locais/novo" className="btn-primary">
              <Plus size={20} />
              Novo Local
            </Link>
          )}
        </div>

        {venues.length === 0 ? (
          <div className="premium-card" style={{ textAlign: 'center', padding: '5rem' }}>
            <MapPin size={48} color="var(--text-tertiary)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Nenhum local cadastrado ainda.</p>
            {isAdmin && <p>Clique em "Novo Local" para começar.</p>}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2rem' }}>
            {venues.map((venue: any) => (
              <div key={venue.id} className="premium-card" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ 
                  height: '200px', 
                  backgroundColor: 'var(--bg-tertiary)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  backgroundImage: venue.image ? `url(${venue.image})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}>
                  {!venue.image && <Home size={48} color="var(--text-tertiary)" />}
                </div>
                <div style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h3 style={{ margin: '0' }}>{venue.name}</h3>
                    <span style={{ 
                      fontSize: '0.75rem', 
                      backgroundColor: 'var(--accent-glow)', 
                      color: 'var(--accent)', 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '0.5rem',
                      fontWeight: '700'
                    }}>
                      {venue.type}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                    <MapPin size={16} />
                    {venue.address}
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
                    <Link 
                      href={`/locais/${venue.id}/agenda`} 
                      className="btn-secondary" 
                      style={{ 
                        flex: 2, 
                        padding: '0.5rem 1rem', 
                        fontSize: '0.85rem', 
                        textDecoration: 'none', 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        justifyContent: 'center' 
                      }}
                    >
                      Ver Agenda
                    </Link>
                    {isAdmin && (
                      <Link 
                        href={`/locais/${venue.id}/editar`} 
                        className="btn-secondary" 
                        style={{ 
                          flex: 1, 
                          backgroundColor: 'rgba(255,255,255,0.01)', 
                          border: '1px solid var(--border)', 
                          display: 'inline-flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          padding: '0.5rem 1rem', 
                          borderRadius: '0.75rem',
                          fontSize: '0.85rem',
                          textDecoration: 'none'
                        }} 
                        title="Editar Local"
                      >
                        Editar
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
