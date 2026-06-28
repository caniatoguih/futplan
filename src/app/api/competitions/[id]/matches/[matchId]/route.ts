import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; matchId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

  const { id: competitionId, matchId } = await params;

  // Permission check: must be admin or competition owner
  const competition = await prisma.competition.findUnique({ where: { id: competitionId } });
  if (!competition) return NextResponse.json({ message: 'Competição não encontrada' }, { status: 404 });

  const userId = (session.user as any).id;
  const userRole = (session.user as any).role;
  if (competition.createdById !== userId && userRole !== 'ADMIN') {
    return NextResponse.json({ message: 'Sem permissão' }, { status: 403 });
  }

  try {
    const { scoreA, scoreB, penaltyA, penaltyB } = await req.json();

    const match = await prisma.competitionMatch.findUnique({ where: { id: matchId } });
    if (!match) return NextResponse.json({ message: 'Partida não encontrada' }, { status: 404 });
    if (!match.teamAName || !match.teamBName)
      return NextResponse.json({ message: 'Partida ainda não tem os dois times definidos' }, { status: 400 });
    if (match.matchId)
      return NextResponse.json({ message: 'Esta partida tem uma partida oficial vinculada. Use a sincronização para registrar o resultado.' }, { status: 400 });

    // Determine winner
    let winnerName: string;
    if (scoreA !== scoreB) {
      winnerName = scoreA > scoreB ? match.teamAName : match.teamBName;
    } else {
      // Tie — decide by penalties
      if (penaltyA == null || penaltyB == null || penaltyA === penaltyB) {
        return NextResponse.json({ message: 'Em caso de empate, defina os pênaltis (valores diferentes)' }, { status: 400 });
      }
      winnerName = penaltyA > penaltyB ? match.teamAName : match.teamBName;
    }

    // Update the CompetitionMatch slot
    const updated = await prisma.competitionMatch.update({
      where: { id: matchId },
      data: { scoreA, scoreB, penaltyA, penaltyB, winnerName, status: 'DONE' },
    });

    // Sync the linked real Match (if any) with the same scores and mark as FINISHED
    if (match.matchId) {
      await prisma.match.update({
        where: { id: match.matchId },
        data: { scoreA, scoreB, status: 'FINISHED' },
      });
    }

    // Propagate winner to the next round
    const nextRound = match.round + 1;
    const nextMatchIndex = Math.floor(match.matchIndex / 2);
    const isTeamA = match.matchIndex % 2 === 0; // even index → teamA slot of next match

    const nextMatch = await prisma.competitionMatch.findFirst({
      where: { competitionId, round: nextRound, matchIndex: nextMatchIndex },
    });

    if (nextMatch) {
      await prisma.competitionMatch.update({
        where: { id: nextMatch.id },
        data: isTeamA ? { teamAName: winnerName } : { teamBName: winnerName },
      });
    } else {
      // No next match → this was the Final; mark competition finished
      await prisma.competition.update({
        where: { id: competitionId },
        data: { status: 'FINISHED' },
      });
    }

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: 'Erro ao registrar resultado' }, { status: 500 });
  }
}
