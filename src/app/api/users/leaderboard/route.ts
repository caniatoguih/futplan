import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Fetch Top 10 Scorers (Artilharia)
    const scorers = await prisma.user.findMany({
      take: 10,
      orderBy: { goals: 'desc' },
      select: {
        id: true,
        name: true,
        image: true,
        position: true,
        goals: true,
      },
    });

    // Fetch Top 10 Assistants (Garçons)
    const assistants = await prisma.user.findMany({
      take: 10,
      orderBy: { assists: 'desc' },
      select: {
        id: true,
        name: true,
        image: true,
        position: true,
        assists: true,
      },
    });

    // Fetch Top 10 Matches Played (Presença)
    const matches = await prisma.user.findMany({
      take: 10,
      orderBy: { matchesPlayed: 'desc' },
      select: {
        id: true,
        name: true,
        image: true,
        position: true,
        matchesPlayed: true,
      },
    });

    return NextResponse.json({ scorers, assistants, matches });
  } catch (error) {
    console.error("Erro ao buscar leaderboard:", error);
    return NextResponse.json({ message: "Erro ao buscar rankings" }, { status: 500 });
  }
}
