import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { Shield, Users, Trophy, User as UserIcon, Calendar } from "lucide-react";
import Link from "next/link";

export default async function TeamDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: teamId } = await params;
  const session = await getServerSession(authOptions);

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: {
        include: {
          user: true
        }
      },
      matchesAsA: {
        include: { venue: true },
        take: 5,
        orderBy: { date: 'desc' }
      },
      matchesAsB: {
        include: { venue: true },
        take: 5,
        orderBy: { date: 'desc' }
      }
    }
  });

  if (!team) {
    return <div style={{ textAlign: 'center', marginTop: '5rem' }}>Time não encontrado</div>;
  }

  const allMatches = [...team.matchesAsA, ...team.matchesAsB].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 2rem' }}>
        
        {/* Header do Time */}
        <div className="premium-card" style={{ display: 'flex', alignItems: 'center', gap: '3rem', padding: '3rem' }}>
           <div style={{ 
            width: '120px', 
            height: '120px', 
            borderRadius: '50%', 
            backgroundColor: 'var(--bg-tertiary)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            backgroundImage: team.logo ? `url(${team.logo})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            border: '4px solid var(--accent)'
          }}>
            {!team.logo && <Shield size={60} color="var(--accent)" />}
          </div>

          <div>
            <h1 style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{team.name}</h1>
            <div style={{ display: 'flex', gap: '2rem', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={20} />
                {team.members.length} Membros
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trophy size={20} />
                Time de Elite
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem', marginTop: '2rem' }}>
          
          {/* Membros */}
          <div>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Users size={24} color="var(--accent)" />
              Membros do Time
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {team.members.map((member: any) => (
                <div key={member.id} className="premium-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {member.user.image ? <img src={member.user.image} alt={member.user.name} /> : <UserIcon size={20} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: '700' }}>{member.user.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>{member.user.position || 'Jogador'}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', backgroundColor: 'var(--bg-tertiary)', padding: '0.25rem 0.75rem', borderRadius: '1rem', color: 'var(--accent)', fontWeight: '700' }}>
                    {member.role}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Últimas Partidas */}
          <div>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Calendar size={24} color="var(--accent)" />
              Últimos Jogos
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {allMatches.map((match: any) => (
                <Link href={`/partidas/${match.id}`} key={match.id} style={{ textDecoration: 'none' }}>
                  <div className="premium-card" style={{ padding: '1rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
                      {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(match.date)}
                    </div>
                    <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                      {match.venue.name}
                    </div>
                    <div style={{ marginTop: '0.5rem', color: 'var(--accent)', fontWeight: '700' }}>
                      {match.scoreA} - {match.scoreB}
                    </div>
                  </div>
                </Link>
              ))}
              {allMatches.length === 0 && (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-tertiary)', background: 'var(--bg-secondary)', borderRadius: '1rem' }}>
                  Nenhuma partida registrada.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
