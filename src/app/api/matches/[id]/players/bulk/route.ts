import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Você precisa estar logado" }, { status: 401 });
  }

  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    if (match.createdById !== (session.user as any).id) {
      return NextResponse.json({ message: "Apenas o organizador pode alterar os times" }, { status: 403 });
    }

    const { playerAssignments } = await req.json(); // Array de { id: string, team: string }

    const updates = playerAssignments.map((assignment: any) => 
      prisma.matchPlayer.update({
        where: { id: assignment.id },
        data: { team: assignment.team }
      })
    );

    await prisma.$transaction(updates);

    return NextResponse.json({ message: "Times atualizados com sucesso" });
  } catch (error) {
    console.error("Erro ao atualizar times:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
