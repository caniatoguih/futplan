import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { penaltyA, penaltyB } = body as { penaltyA?: number; penaltyB?: number };

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        players: true,
        events: true,
        competitionMatch: true,
      }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    if (match.createdById !== (session.user as any).id && (session.user as any).role !== "ADMIN") {
      return NextResponse.json({ message: "Apenas o organizador pode finalizar a partida" }, { status: 403 });
    }

    if (match.status === "FINISHED") {
      return NextResponse.json({ message: "Partida já finalizada" }, { status: 400 });
    }

    // --- Processar Estatísticas ---
    const participants = match.players.filter((p: any) => p.team === "A" || p.team === "B");
    const goalEvents = match.events.filter((e: any) => e.type === "GOAL");

    await prisma.$transaction([
      prisma.match.update({
        where: { id: matchId },
        data: {
          status: "FINISHED",
          penaltyA: penaltyA ?? null,
          penaltyB: penaltyB ?? null,
        }
      }),
      ...participants.map((p: any) =>
        prisma.user.update({
          where: { id: p.userId },
          data: { matchesPlayed: { increment: 1 } }
        })
      ),
      ...goalEvents.map((e: any) =>
        prisma.user.update({
          where: { id: e.userId },
          data: { goals: { increment: 1 } }
        })
      )
    ]);

    // --- Propagate result to bracket if this is a competition match ---
    if (match.competitionMatch) {
      const cm = match.competitionMatch;
      const scoreA = match.scoreA;
      const scoreB = match.scoreB;
      const isTied = scoreA === scoreB;

      // Determine winner
      let winnerName: string | null = null;
      if (!isTied) {
        winnerName = scoreA > scoreB
          ? (cm.teamAName ?? null)
          : (cm.teamBName ?? null);
      } else if (penaltyA != null && penaltyB != null && penaltyA !== penaltyB) {
        // Tie broken by penalties
        winnerName = penaltyA > penaltyB
          ? (cm.teamAName ?? null)
          : (cm.teamBName ?? null);
      }
      // If still null, winner stays null until sync is used

      if (winnerName) {
        // Update the competition match with score + winner + penalties
        await prisma.competitionMatch.update({
          where: { id: cm.id },
          data: {
            scoreA,
            scoreB,
            penaltyA: isTied ? (penaltyA ?? null) : null,
            penaltyB: isTied ? (penaltyB ?? null) : null,
            winnerName,
            status: "DONE",
          },
        });

        // Propagate winner to next round
        const nextRound = cm.round + 1;
        const nextMatchIndex = Math.floor(cm.matchIndex / 2);
        const isTeamA = cm.matchIndex % 2 === 0;

        const nextSlot = await prisma.competitionMatch.findFirst({
          where: { competitionId: cm.competitionId, round: nextRound, matchIndex: nextMatchIndex },
        });

        if (nextSlot) {
          await prisma.competitionMatch.update({
            where: { id: nextSlot.id },
            data: isTeamA ? { teamAName: winnerName } : { teamBName: winnerName },
          });
        } else {
          // Final played — mark competition as finished
          await prisma.competition.update({
            where: { id: cm.competitionId },
            data: { status: "FINISHED" },
          });
        }
      }
    }

    return NextResponse.json({ message: "Partida finalizada com sucesso e estatísticas atualizadas" });
  } catch (error) {
    console.error("Erro ao finalizar partida:", error);
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}
