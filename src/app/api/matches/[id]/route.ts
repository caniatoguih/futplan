import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;

  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        venue: true,
        teamA: true,
        teamB: true,
        competitionMatch: { select: { id: true, competitionId: true, round: true } },
        players: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                position: true,
                goals: true,
                assists: true,
                matchesPlayed: true
              }
            }
          }
        }
      }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    return NextResponse.json(match);
  } catch (error) {
    console.error("Erro ao buscar partida:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
