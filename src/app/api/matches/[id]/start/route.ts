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
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    if (match.createdById !== (session.user as any).id && (session.user as any).role !== "ADMIN") {
      return NextResponse.json({ message: "Apenas o organizador pode iniciar a partida" }, { status: 403 });
    }

    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: {
        status: "LIVE",
        actualStartTime: new Date()
      }
    });

    return NextResponse.json(updatedMatch);
  } catch (error) {
    console.error("Erro ao iniciar partida:", error);
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}
