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
    return NextResponse.json({ message: "Você precisa estar logado" }, { status: 401 });
  }

  try {
    const { userId: bodyUserId } = await req.json().catch(() => ({}));
    const isInviting = !!bodyUserId;
    const targetUserId = bodyUserId || (session.user as any).id;

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true, venue: true }
    });

    if (!match) {
      return NextResponse.json({ message: "Partida não encontrada" }, { status: 404 });
    }

    const existingPlayer = match.players.find((p: any) => p.userId === targetUserId);

    if (existingPlayer) {
      if (isInviting) {
        return NextResponse.json({ message: "Este atleta já está confirmado na partida" }, { status: 400 });
      }
      // Se já está na partida, remove (Leave)
      await prisma.matchPlayer.delete({
        where: { id: existingPlayer.id }
      });
      return NextResponse.json({ message: "Você saiu da partida" });
    }

    // Se o organizador está convidando, cria uma Notificação/Convite em vez de entrar direto
    if (isInviting) {
      const existingInvite = await (prisma as any).notification.findFirst({
        where: {
          userId: targetUserId,
          matchId: matchId,
          type: "MATCH_INVITE",
          read: false
        }
      });

      if (existingInvite) {
        return NextResponse.json({ message: "Este atleta já possui um convite pendente para esta partida" }, { status: 400 });
      }

      const venueName = match.venue?.name || "Local não informado";
      
      const weekdays = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
      const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
      const weekday = weekdays[match.date.getDay()];
      const day = match.date.getDate();
      const month = months[match.date.getMonth()];
      const hours = match.date.getHours().toString().padStart(2, '0');
      const minutes = match.date.getMinutes().toString().padStart(2, '0');
      const formattedDate = `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} de ${month} às ${hours}:${minutes}`;

      await (prisma as any).notification.create({
        data: {
          userId: targetUserId,
          type: "MATCH_INVITE",
          title: "Convite para Partida",
          message: `${session.user?.name || "Um organizador"} convidou você para a partida no local ${venueName} em ${formattedDate}.`,
          matchId: matchId
        }
      });

      return NextResponse.json({ message: "Convite enviado com sucesso! Aguardando confirmação do atleta." });
    }

    // Se é o próprio jogador entrando, adiciona direto (Join)
    await prisma.matchPlayer.create({
      data: {
        matchId,
        userId: targetUserId,
        team: "NONE" // Começa sem time definido
      }
    });
    return NextResponse.json({ message: "Você entrou na partida" });
    
  } catch (error) {
    console.error("Erro ao alterar participação:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
