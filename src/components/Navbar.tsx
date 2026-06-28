'use client';

import Link from 'next/link';
import { useTheme } from '@/context/ThemeContext';
import { Sun, Moon, Trophy, Users, MapPin, Calendar, User as UserIcon, LogOut, Award, Swords } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import NotificationsBell from '@/components/NotificationsBell';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <nav className="navbar">
      <Link href="/" className="logo">
        <Trophy size={28} />
        <span>Futplan</span>
      </Link>

      <div className="nav-links">
        <Link href="/partidas" className={`nav-link ${pathname === '/partidas' ? 'active' : ''}`}>
          <Calendar size={18} style={{ display: 'inline', marginRight: '4px' }} />
          Partidas
        </Link>
        <Link href="/times" className={`nav-link ${pathname === '/times' ? 'active' : ''}`}>
          <Users size={18} style={{ display: 'inline', marginRight: '4px' }} />
          Times
        </Link>
        <Link href="/competicoes" className={`nav-link ${pathname.startsWith('/competicoes') ? 'active' : ''}`}>
          <Swords size={18} style={{ display: 'inline', marginRight: '4px' }} />
          Competições
        </Link>
        <Link href="/locais" className={`nav-link ${pathname === '/locais' ? 'active' : ''}`}>
          <MapPin size={18} style={{ display: 'inline', marginRight: '4px' }} />
          Locais
        </Link>
        <Link href="/ranking" className={`nav-link ${pathname === '/ranking' ? 'active' : ''}`}>
          <Award size={18} style={{ display: 'inline', marginRight: '4px' }} />
          Ranking
        </Link>

        <button 
          onClick={toggleTheme} 
          className="btn-secondary" 
          style={{ padding: '0.5rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {session ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <NotificationsBell />
            <Link href="/perfil" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '50%', 
                backgroundColor: 'var(--accent)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: 'white'
              }}>
                {session.user?.image ? (
                  <img src={session.user.image} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
                ) : (
                  <UserIcon size={18} />
                )}
              </div>
              <span style={{ fontWeight: '600' }}>{session.user?.name?.split(' ')[0]}</span>
            </Link>
            <button 
              onClick={() => signOut()} 
              className="btn-secondary" 
              style={{ padding: '0.5rem', borderRadius: '0.5rem' }}
              title="Sair"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <Link href="/auth/login" className="btn-primary">
            Entrar
          </Link>
        )}
      </div>
    </nav>
  );
}
