import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: notificationId } = await params;
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const { action } = await req.json().catch(() => ({}));

    if (action !== "ACCEPT" && action !== "DECLINE") {
      return NextResponse.json({ message: "Ação inválida" }, { status: 400 });
    }

    const notification = await (prisma as any).notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      return NextResponse.json({ message: "Notificação não encontrada" }, { status: 404 });
    }

    if (action === "ACCEPT") {
      if (notification.type === "MATCH_INVITE" && notification.matchId) {
        // Verifica se já está na partida
        const existingPlayer = await prisma.matchPlayer.findUnique({
          where: {
            matchId_userId: {
              matchId: notification.matchId,
              userId,
            },
          },
        });

        if (!existingPlayer) {
          // Adiciona à partida como confirmado sem time (NONE)
          await prisma.matchPlayer.create({
            data: {
              matchId: notification.matchId,
              userId,
              team: "NONE",
            },
          });
        }
      }
    }

    // Exclui a notificação para manter o banco limpo e leve após a resposta do usuário
    await (prisma as any).notification.delete({
      where: {
        id: notificationId,
      },
    });

    return NextResponse.json({ 
      message: action === "ACCEPT" ? "Convite aceito com sucesso!" : "Convite recusado com sucesso!" 
    });

  } catch (error) {
    console.error("Erro ao processar ação de notificação:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
