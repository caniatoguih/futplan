import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// ── Helper: generate all bracket matches for a given format ──────────────────
function generateBracket(format: number, teams: string[]) {
  const totalRounds = Math.log2(format); // 1, 2, 3 or 4
  const matches: { round: number; matchIndex: number; teamAName?: string; teamBName?: string }[] = [];

  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = format / Math.pow(2, round);
    for (let idx = 0; idx < matchesInRound; idx++) {
      if (round === 1) {
        // First round: fill with actual team names
        matches.push({
          round,
          matchIndex: idx,
          teamAName: teams[idx * 2] ?? undefined,
          teamBName: teams[idx * 2 + 1] ?? undefined,
        });
      } else {
        // Later rounds: slots are empty until winners propagate
        matches.push({ round, matchIndex: idx });
      }
    }
  }
  return matches;
}

export async function GET() {
  try {
    const competitions = await prisma.competition.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { id: true, name: true, image: true } },
        _count: { select: { matches: true } },
      },
    });
    return NextResponse.json(competitions);
  } catch {
    return NextResponse.json({ message: 'Erro ao buscar competições' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

  try {
    const { name, format, teams } = await req.json();

    if (!name || ![2, 4, 8, 16].includes(format)) {
      return NextResponse.json({ message: 'Dados inválidos' }, { status: 400 });
    }
    if (!Array.isArray(teams) || teams.length !== format) {
      return NextResponse.json({ message: `Informe exatamente ${format} times` }, { status: 400 });
    }

    const bracketMatches = generateBracket(format, teams);

    const competition = await prisma.competition.create({
      data: {
        name,
        format,
        status: 'ACTIVE',
        createdById: (session.user as any).id,
        matches: {
          create: bracketMatches,
        },
      },
      include: { matches: true },
    });

    return NextResponse.json(competition, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: 'Erro ao criar competição' }, { status: 500 });
  }
}
