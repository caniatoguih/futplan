import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST /api/competitions/[id]/matches/[matchId]/sync
// Pulls the result from the linked real Match into the CompetitionMatch slot.
// Body (optional): { penaltyA: number, penaltyB: number } — required when the linked match ended tied.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; matchId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

  const { id: competitionId, matchId: competitionMatchId } = await params;

  // Permission: owner or admin
  const competition = await prisma.competition.findUnique({ where: { id: competitionId } });
  if (!competition) return NextResponse.json({ message: 'Competição não encontrada' }, { status: 404 });

  const userId = (session.user as any).id;
  const userRole = (session.user as any).role;
  if (competition.createdById !== userId && userRole !== 'ADMIN') {
    return NextResponse.json({ message: 'Sem permissão' }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { penaltyA, penaltyB } = body as { penaltyA?: number; penaltyB?: number };

    const compMatch = await prisma.competitionMatch.findUnique({
      where: { id: competitionMatchId },
      include: { match: true },
    });

    if (!compMatch) return NextResponse.json({ message: 'Slot não encontrado' }, { status: 404 });
    if (!compMatch.matchId || !compMatch.match) {
      return NextResponse.json({ message: 'Não há partida vinculada a este slot' }, { status: 400 });
    }
    if (compMatch.status === 'DONE') {
      return NextResponse.json({ message: 'Resultado já foi registrado' }, { status: 400 });
    }

    const linkedMatch = compMatch.match;
    if (linkedMatch.status !== 'FINISHED') {
      return NextResponse.json({ message: 'A partida vinculada ainda não foi encerrada' }, { status: 400 });
    }

    const { scoreA, scoreB } = linkedMatch;
    const isTied = scoreA === scoreB;

    // If tied and no penalties provided yet, ask the frontend for them
    if (isTied && (penaltyA == null || penaltyB == null)) {
      return NextResponse.json({
        requiresPenalties: true,
        scoreA,
        scoreB,
        message: 'A partida terminou empatada. Defina os pênaltis para decidir o vencedor no mata-mata.',
      });
    }

    // Validate penalties when tied
    if (isTied && penaltyA === penaltyB) {
      return NextResponse.json({
        message: 'Os pênaltis precisam ter valores diferentes para definir o vencedor',
      }, { status: 400 });
    }

    // Determine winner
    let winnerName: string;
    if (!isTied) {
      winnerName = scoreA > scoreB ? compMatch.teamAName! : compMatch.teamBName!;
    } else {
      winnerName = penaltyA! > penaltyB! ? compMatch.teamAName! : compMatch.teamBName!;
    }

    // Update the CompetitionMatch slot
    const updated = await prisma.competitionMatch.update({
      where: { id: competitionMatchId },
      data: {
        scoreA,
        scoreB,
        penaltyA: isTied ? penaltyA : null,
        penaltyB: isTied ? penaltyB : null,
        winnerName,
        status: 'DONE',
      },
    });

    // Propagate winner to the next round
    const nextRound = compMatch.round + 1;
    const nextMatchIndex = Math.floor(compMatch.matchIndex / 2);
    const isTeamA = compMatch.matchIndex % 2 === 0;

    const nextMatch = await prisma.competitionMatch.findFirst({
      where: { competitionId, round: nextRound, matchIndex: nextMatchIndex },
    });

    if (nextMatch) {
      await prisma.competitionMatch.update({
        where: { id: nextMatch.id },
        data: isTeamA ? { teamAName: winnerName } : { teamBName: winnerName },
      });
    } else {
      // Final match — mark competition as finished
      await prisma.competition.update({
        where: { id: competitionId },
        data: { status: 'FINISHED' },
      });
    }

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: 'Erro ao sincronizar resultado' }, { status: 500 });
  }
}
