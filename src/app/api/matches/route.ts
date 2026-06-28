import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const matches = await prisma.match.findMany({
      orderBy: { date: 'asc' },
      include: {
        venue: true,
        teamA: true,
        teamB: true,
        _count: {
          select: { players: true }
        }
      }
    });
    return NextResponse.json(matches);
  } catch (error) {
    return NextResponse.json({ message: "Erro ao buscar partidas" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Você precisa estar logado" }, { status: 401 });
  }

  try {
    const { date, venueId, teamAId, teamBId, teamAName, teamBName } = await req.json();

    if (!date || !venueId) {
      return NextResponse.json({ message: "Dados incompletos" }, { status: 400 });
    }

    const matchDate = new Date(date);
    
    // Verificação de disponibilidade (1 hora de duração por padrão)
    const oneHour = 60 * 60 * 1000;
    const startTime = new Date(matchDate.getTime() - oneHour + 1000);
    const endTime = new Date(matchDate.getTime() + oneHour - 1000);

    const conflictingMatch = await prisma.match.findFirst({
      where: {
        venueId,
        date: {
          gt: startTime,
          lt: endTime,
        }
      }
    });

    if (conflictingMatch) {
      return NextResponse.json({ message: "Este local já possui uma partida agendada para este horário" }, { status: 400 });
    }

    // Buscar membros dos times para pré-convocar
    const teamAMembers = teamAId ? await prisma.teamMember.findMany({ where: { teamId: teamAId } }) : [];
    const teamBMembers = teamBId ? await prisma.teamMember.findMany({ where: { teamId: teamBId } }) : [];

    const allMemberIds = [...new Set([
      (session.user as any).id,
      ...teamAMembers.map(m => m.userId),
      ...teamBMembers.map(m => m.userId)
    ])];

    const match = await prisma.match.create({
      data: {
        date: matchDate,
        venueId,
        teamAId,
        teamBId,
        teamAName,
        teamBName,
        createdById: (session.user as any).id,
        players: {
          create: allMemberIds.map(userId => ({
            userId,
            team: teamAMembers.some(m => m.userId === userId) ? "A" : 
                  teamBMembers.some(m => m.userId === userId) ? "B" : "NONE"
          }))
        }
      },
    });

    return NextResponse.json(match, { status: 201 });
  } catch (error) {
    console.error("Erro ao agendar partida:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
