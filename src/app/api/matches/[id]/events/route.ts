import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;

  try {
    const events = await prisma.matchEvent.findMany({
      where: { matchId },
      include: {
        user: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(events);
  } catch (error) {
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}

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
    const { type, userId, minute, team } = await req.json();

    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    const event = await prisma.matchEvent.create({
      data: {
        matchId,
        userId,
        type,
        minute
      },
      include: {
        user: true
      }
    });

    if (type === "GOAL") {
      if (team === "A") {
        await prisma.match.update({
          where: { id: matchId },
          data: { scoreA: { increment: 1 } }
        });
      } else if (team === "B") {
        await prisma.match.update({
          where: { id: matchId },
          data: { scoreB: { increment: 1 } }
        });
      }
    }

    return NextResponse.json(event);
  } catch (error) {
    console.error("Erro ao registrar evento:", error);
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}
