'use client';

import { useState, useEffect, use } from 'react';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { ArrowLeft, Trophy, Swords, CheckCircle, Users, Calendar, ExternalLink } from 'lucide-react';
import ResultModal from './ResultModal';
import ScheduleModal from './ScheduleModal';
import PenaltyModal from './PenaltyModal';

interface LinkedMatch {
  id: string;
  status: string;
  date: string;
  scoreA: number;
  scoreB: number;
  venue?: { name: string };
}

interface CMatch {
  id: string;
  round: number;
  matchIndex: number;
  teamAName?: string;
  teamBName?: string;
  scoreA: number;
  scoreB: number;
  penaltyA?: number;
  penaltyB?: number;
  winnerName?: string;
  status: string;
  matchId?: string;
  match?: LinkedMatch;
}

interface Competition {
  id: string;
  name: string;
  format: number;
  status: string;
  createdById: string;
  createdBy: { id: string; name: string };
  matches: CMatch[];
}

const ROUND_NAMES: Record<number, Record<number, string>> = {
  2:  { 1: 'Final' },
  4:  { 1: 'Semifinais', 2: 'Final' },
  8:  { 1: 'Quartas de Final', 2: 'Semifinais', 3: 'Final' },
  16: { 1: 'Oitavas de Final', 2: 'Quartas de Final', 3: 'Semifinais', 4: 'Final' },
};

const MATCH_STATUS_COLOR: Record<string, string> = {
  SCHEDULED: '#3b82f6',
  LIVE: '#ef4444',
  FINISHED: '#22c55e',
};

function MatchCard({
  match, canEdit, onResult, onSchedule, onSync,
}: {
  match: CMatch;
  canEdit: boolean;
  onResult: (m: CMatch) => void;
  onSchedule: (m: CMatch) => void;
  onSync: (m: CMatch) => void;
}) {
  const done = match.status === 'DONE';
  const bothTeams = !!(match.teamAName && match.teamBName);
  const hasLinkedMatch = !!match.matchId;
  const linkedStatus = match.match?.status;

  return (
    <div style={{
      background: 'var(--card-bg)',
      border: `1.5px solid ${done ? 'var(--accent)' : hasLinkedMatch ? 'rgba(59,130,246,0.45)' : bothTeams ? 'var(--border)' : 'var(--glass-border)'}`,
      borderRadius: '0.85rem',
      padding: '0.85rem 1rem',
      minWidth: 215,
      transition: 'all 0.2s ease',
      opacity: !bothTeams ? 0.45 : 1,
      position: 'relative',
    }}>
      {/* Top-right status */}
      {done && (
        <div style={{ position: 'absolute', top: 6, right: 8 }}>
          <CheckCircle size={13} style={{ color: 'var(--accent)' }} />
        </div>
      )}
      {hasLinkedMatch && linkedStatus && !done && (
        <div style={{
          position: 'absolute', top: 6, right: 8,
          fontSize: '0.58rem', fontWeight: 800, textTransform: 'uppercase',
          padding: '0.1rem 0.4rem', borderRadius: '0.3rem',
          backgroundColor: `${MATCH_STATUS_COLOR[linkedStatus] ?? '#94a3b8'}20`,
          color: MATCH_STATUS_COLOR[linkedStatus] ?? '#94a3b8',
          border: `1px solid ${MATCH_STATUS_COLOR[linkedStatus] ?? '#94a3b8'}40`,
        }}>
          {linkedStatus === 'LIVE' ? '🔴 Ao vivo' : linkedStatus === 'SCHEDULED' ? 'Agendada' : 'Encerrada'}
        </div>
      )}

      {/* Team A */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0.3rem 0', borderBottom: '1px solid var(--border)',
        fontWeight: match.winnerName === match.teamAName ? 800 : 500,
        color: match.winnerName && match.winnerName !== match.teamAName ? 'var(--text-tertiary)' : 'var(--text-primary)',
      }}>
        <span style={{ fontSize: '0.85rem', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {match.teamAName ?? <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', fontWeight: 400 }}>A definir</span>}
        </span>
        {done && (
          <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.9rem', color: match.winnerName === match.teamAName ? 'var(--accent)' : 'inherit' }}>
            {match.scoreA}{match.penaltyA != null ? ` (${match.penaltyA})` : ''}
          </span>
        )}
      </div>

      {/* Team B */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0.3rem 0',
        fontWeight: match.winnerName === match.teamBName ? 800 : 500,
        color: match.winnerName && match.winnerName !== match.teamBName ? 'var(--text-tertiary)' : 'var(--text-primary)',
      }}>
        <span style={{ fontSize: '0.85rem', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {match.teamBName ?? <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', fontWeight: 400 }}>A definir</span>}
        </span>
        {done && (
          <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.9rem', color: match.winnerName === match.teamBName ? 'var(--accent)' : 'inherit' }}>
            {match.scoreB}{match.penaltyB != null ? ` (${match.penaltyB})` : ''}
          </span>
        )}
      </div>

      {/* Date / venue of linked match */}
      {match.match?.date && !done && (
        <div style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)', marginTop: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <Calendar size={10} />
          {new Date(match.match.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
          {match.match.venue && <> · {match.match.venue.name}</>}
        </div>
      )}

      {/* Action buttons — owner / admin */}
      {canEdit && bothTeams && !done && (
        <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {/* Agendar or Ver Partida */}
          {!hasLinkedMatch ? (
            <button
              onClick={() => onSchedule(match)}
              style={{
                width: '100%', padding: '0.3rem', fontSize: '0.72rem', fontWeight: 700,
                border: '1px solid #3b82f6', borderRadius: '0.4rem',
                backgroundColor: 'rgba(59,130,246,0.08)', color: '#3b82f6',
                cursor: 'pointer', transition: 'all 0.15s ease',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#3b82f6'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(59,130,246,0.08)'; e.currentTarget.style.color = '#3b82f6'; }}
            >
              <Calendar size={11} /> Agendar Partida
            </button>
          ) : (
            <Link href={`/partidas/${match.matchId}`} style={{
              width: '100%', padding: '0.3rem', fontSize: '0.72rem', fontWeight: 700,
              border: '1px solid #3b82f6', borderRadius: '0.4rem',
              backgroundColor: 'rgba(59,130,246,0.08)', color: '#3b82f6',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
            }}>
              <ExternalLink size={11} /> Ver Partida
            </Link>
          )}

          {/* Result: manual only when no linked match; sync when linked */}
          {!hasLinkedMatch ? (
            <button
              onClick={() => onResult(match)}
              style={{
                width: '100%', padding: '0.3rem', fontSize: '0.72rem', fontWeight: 700,
                border: '1px solid var(--accent)', borderRadius: '0.4rem',
                backgroundColor: 'rgba(34,197,94,0.08)', color: 'var(--accent)',
                cursor: 'pointer', transition: 'all 0.15s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--accent)'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(34,197,94,0.08)'; e.currentTarget.style.color = 'var(--accent)'; }}
            >
              Lançar Resultado
            </button>
          ) : linkedStatus === 'FINISHED' ? (
            <button
              onClick={() => onSync(match)}
              style={{
                width: '100%', padding: '0.3rem', fontSize: '0.72rem', fontWeight: 700,
                border: '1px solid var(--accent)', borderRadius: '0.4rem',
                backgroundColor: 'rgba(34,197,94,0.08)', color: 'var(--accent)',
                cursor: 'pointer', transition: 'all 0.15s ease',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--accent)'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(34,197,94,0.08)'; e.currentTarget.style.color = 'var(--accent)'; }}
            >
              ✓ Usar Resultado da Partida
            </button>
          ) : (
            <div style={{
              width: '100%', padding: '0.3rem', fontSize: '0.68rem', fontWeight: 600,
              textAlign: 'center', color: 'var(--text-tertiary)', fontStyle: 'italic',
            }}>
              Aguardando encerramento da partida
            </div>
          )}
        </div>
      )}

      {/* View link for non-editors */}
      {!canEdit && hasLinkedMatch && (
        <Link href={`/partidas/${match.matchId}`} style={{
          marginTop: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
          fontSize: '0.7rem', fontWeight: 600, color: '#3b82f6', padding: '0.25rem',
        }}>
          <ExternalLink size={11} /> Ver partida
        </Link>
      )}
    </div>
  );
}

export default function CompetitionBracketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<CMatch | null>(null);
  const [scheduleMatch, setScheduleMatch] = useState<CMatch | null>(null);
  const [penaltyTarget, setPenaltyTarget] = useState<{ match: CMatch; scoreA: number; scoreB: number } | null>(null);

  const fetchData = () => {
    setLoading(true);
    fetch(`/api/competitions/${id}`)
      .then(r => r.json())
      .then(d => setCompetition(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleSync = async (match: CMatch) => {
    try {
      const res = await fetch(
        `/api/competitions/${id}/matches/${match.id}/sync`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
      );
      const data = await res.json();
      if (data.requiresPenalties) {
        setPenaltyTarget({ match, scoreA: data.scoreA, scoreB: data.scoreB });
        return;
      }
      if (!res.ok) { alert(data.message || 'Erro ao sincronizar'); return; }
      fetchData();
    } catch {
      alert('Erro ao sincronizar resultado');
    }
  };

  if (loading) return (
    <main><Navbar />
      <div style={{ minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
        Carregando chaveamento...
      </div>
    </main>
  );

  if (!competition) return (
    <main><Navbar />
      <div style={{ textAlign: 'center', marginTop: '5rem' }}>Competição não encontrada</div>
    </main>
  );

  const totalRounds = Math.log2(competition.format);
  const roundNames = ROUND_NAMES[competition.format] ?? {};
  const canEdit = !!(session && (
    (session.user as any)?.id === competition.createdById ||
    (session.user as any)?.role === 'ADMIN'
  ));

  const byRound: Record<number, CMatch[]> = {};
  for (const m of competition.matches) {
    if (!byRound[m.round]) byRound[m.round] = [];
    byRound[m.round].push(m);
  }

  const statusMap: Record<string, { label: string; color: string }> = {
    PENDING:  { label: 'Aguardando início', color: '#f59e0b' },
    ACTIVE:   { label: 'Em andamento', color: '#22c55e' },
    FINISHED: { label: 'Encerrada 🏆', color: '#94a3b8' },
  };
  const st = statusMap[competition.status] ?? statusMap.PENDING;
  const champion = byRound[totalRounds]?.[0]?.winnerName;

  return (
    <main>
      <Navbar />
      <div style={{ maxWidth: '100%', margin: '0 auto', padding: '2rem 1.5rem' }}>

        <Link href="/competicoes" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '1.75rem' }}>
          <ArrowLeft size={18} /> Competições
        </Link>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
              <Swords size={26} style={{ color: 'var(--accent)' }} />
              {competition.name}
            </h1>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{
                fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em',
                padding: '0.25rem 0.65rem', borderRadius: '0.5rem',
                backgroundColor: `${st.color}18`, color: st.color, border: `1px solid ${st.color}40`,
              }}>{st.label}</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Users size={14} style={{ color: 'var(--accent)' }} />
                {competition.format} times · {totalRounds} rodadas
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>por {competition.createdBy.name}</span>
            </div>
          </div>

          {champion && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              background: 'linear-gradient(135deg, rgba(251,191,36,0.18), rgba(251,191,36,0.06))',
              border: '2px solid rgba(251,191,36,0.45)', borderRadius: '1rem', padding: '0.75rem 1.25rem',
            }}>
              <Trophy size={24} style={{ color: '#fbbf24' }} />
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#fbbf24' }}>Campeão</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', fontFamily: 'Outfit, sans-serif' }}>{champion}</div>
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        {canEdit && (
          <div style={{ display: 'flex', gap: '1.25rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {[
              { color: 'rgba(59,130,246,0.45)', label: 'Partida agendada' },
              { color: 'var(--accent)', label: 'Resultado lançado' },
              { color: 'var(--border)', label: 'Aguardando agendamento' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, border: `2px solid ${l.color}` }} />
                {l.label}
              </div>
            ))}
          </div>
        )}

        {/* Bracket — horizontal scroll */}
        <div style={{ overflowX: 'auto', paddingBottom: '1.5rem' }}>
          <div style={{
            display: 'flex', gap: '2rem', alignItems: 'stretch',
            minWidth: `${totalRounds * 265}px`,
          }}>
            {Array.from({ length: totalRounds }, (_, ri) => {
              const roundNum = ri + 1;
              const roundMatches = (byRound[roundNum] ?? []).sort((a, b) => a.matchIndex - b.matchIndex);
              const matchesInRound = competition.format / Math.pow(2, roundNum);
              const gapMultiplier = Math.pow(2, roundNum - 1);

              return (
                <div key={roundNum} style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 230 }}>
                  {/* Round label */}
                  <div style={{
                    textAlign: 'center', marginBottom: '1rem',
                    fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase',
                    letterSpacing: '0.07em', color: 'var(--accent)',
                    padding: '0.35rem 0.75rem', background: 'rgba(34,197,94,0.08)',
                    borderRadius: '0.5rem', border: '1px solid rgba(34,197,94,0.2)',
                  }}>
                    {roundNames[roundNum] ?? `Rodada ${roundNum}`}
                  </div>

                  {/* Match cards */}
                  <div style={{
                    display: 'flex', flexDirection: 'column',
                    gap: `${gapMultiplier * 1.5}rem`,
                    justifyContent: 'space-around',
                    flex: 1,
                  }}>
                    {Array.from({ length: matchesInRound }, (_, mi) => {
                      const match = roundMatches.find(m => m.matchIndex === mi) ?? {
                        id: `placeholder-${roundNum}-${mi}`,
                        round: roundNum, matchIndex: mi,
                        scoreA: 0, scoreB: 0, status: 'PENDING',
                      } as CMatch;
                      return (
                        <MatchCard
                          key={match.id}
                          match={match}
                          canEdit={canEdit}
                          onResult={setSelectedMatch}
                          onSchedule={setScheduleMatch}
                          onSync={handleSync}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedMatch && (
        <ResultModal
          competitionId={competition.id}
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onSaved={() => { setSelectedMatch(null); fetchData(); }}
        />
      )}

      {scheduleMatch && (
        <ScheduleModal
          competitionId={competition.id}
          matchId={scheduleMatch.id}
          teamA={scheduleMatch.teamAName!}
          teamB={scheduleMatch.teamBName!}
          onClose={() => setScheduleMatch(null)}
          onSaved={() => { setScheduleMatch(null); fetchData(); }}
        />
      )}

      {penaltyTarget && (
        <PenaltyModal
          competitionId={competition.id}
          matchId={penaltyTarget.match.id}
          teamAName={penaltyTarget.match.teamAName!}
          teamBName={penaltyTarget.match.teamBName!}
          scoreA={penaltyTarget.scoreA}
          scoreB={penaltyTarget.scoreB}
          onClose={() => setPenaltyTarget(null)}
          onSaved={() => { setPenaltyTarget(null); fetchData(); }}
        />
      )}
    </main>
  );
}
