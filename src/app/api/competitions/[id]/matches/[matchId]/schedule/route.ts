import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST /api/competitions/[id]/matches/[matchId]/schedule
// Creates a real Match record and links it to the CompetitionMatch slot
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
    const { date, venueId } = await req.json();
    if (!date || !venueId) {
      return NextResponse.json({ message: 'Informe data e local' }, { status: 400 });
    }

    const compMatch = await prisma.competitionMatch.findUnique({
      where: { id: competitionMatchId },
    });

    if (!compMatch) return NextResponse.json({ message: 'Slot não encontrado' }, { status: 404 });
    if (!compMatch.teamAName || !compMatch.teamBName) {
      return NextResponse.json({ message: 'Os dois times precisam estar definidos' }, { status: 400 });
    }
    if (compMatch.matchId) {
      return NextResponse.json({ message: 'Já existe uma partida agendada para este slot' }, { status: 400 });
    }

    // Create the real match
    const match = await prisma.match.create({
      data: {
        date: new Date(date),
        venueId,
        teamAName: compMatch.teamAName,
        teamBName: compMatch.teamBName,
        createdById: userId,
      },
    });

    // Look up Team records by name to auto-enroll their members (SQLite: case-sensitive match)
    const [teamARecord, teamBRecord] = await Promise.all([
      prisma.team.findFirst({ where: { name: compMatch.teamAName! }, include: { members: true } }),
      prisma.team.findFirst({ where: { name: compMatch.teamBName! }, include: { members: true } }),
    ]);

    const teamAUserIds = teamARecord?.members.map(m => m.userId) ?? [];
    const teamBUserIds = teamBRecord?.members.map(m => m.userId) ?? [];

    // Deduplicate (a user could be in both teams — put them in A)
    const allPlayerEntries: { matchId: string; userId: string; team: string }[] = [];
    const seen = new Set<string>();
    for (const uid of teamAUserIds) {
      if (!seen.has(uid)) { seen.add(uid); allPlayerEntries.push({ matchId: match.id, userId: uid, team: 'A' }); }
    }
    for (const uid of teamBUserIds) {
      if (!seen.has(uid)) { seen.add(uid); allPlayerEntries.push({ matchId: match.id, userId: uid, team: 'B' }); }
    }
    // Also add the organizer if not already included
    if (!seen.has(userId)) {
      allPlayerEntries.push({ matchId: match.id, userId, team: 'NONE' });
    }

    if (allPlayerEntries.length > 0) {
      await prisma.matchPlayer.createMany({ data: allPlayerEntries });
    }

    // Store the team IDs on the match if found
    if (teamARecord || teamBRecord) {
      await prisma.match.update({
        where: { id: match.id },
        data: {
          teamAId: teamARecord?.id ?? undefined,
          teamBId: teamBRecord?.id ?? undefined,
        },
      });
    }

    // Link it to the competition slot
    await prisma.competitionMatch.update({
      where: { id: competitionMatchId },
      data: { matchId: match.id },
    });

    return NextResponse.json({ matchId: match.id }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: 'Erro ao agendar partida' }, { status: 500 });
  }
}
