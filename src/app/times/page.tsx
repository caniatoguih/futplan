import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { Users, Plus, Shield, Trophy } from "lucide-react";
import Link from "next/link";

export default async function TeamsPage() {
  const session = await getServerSession(authOptions);

  const teams = await prisma.team.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { members: true }
      }
    }
  });

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem' }}>Times</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Gerencie seus times ou encontre um para jogar</p>
          </div>
          
          {session && (
            <Link href="/times/novo" className="btn-primary">
              <Plus size={20} />
              Criar Time
            </Link>
          )}
        </div>

        {teams.length === 0 ? (
          <div className="premium-card" style={{ textAlign: 'center', padding: '5rem' }}>
            <Shield size={48} color="var(--text-tertiary)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Nenhum time cadastrado ainda.</p>
            {session && <p>Clique em "Criar Time" para começar sua história.</p>}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
            {teams.map((team: any) => (
              <div key={team.id} className="premium-card" style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--bg-tertiary)', 
                  margin: '0 auto 1.5rem',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  backgroundImage: team.logo ? `url(${team.logo})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  border: '2px solid var(--border)'
                }}>
                  {!team.logo && <Trophy size={32} color="var(--text-tertiary)" />}
                </div>
                
                <h3 style={{ marginBottom: '0.5rem' }}>{team.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  <Users size={16} />
                  {team._count.members} Membros
                </div>
                
                <Link href={`/times/${team.id}`}>
                  <button className="btn-secondary" style={{ width: '100%' }}>Ver Time</button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
