import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const teams = await prisma.team.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { members: true }
        }
      }
    });
    return NextResponse.json(teams);
  } catch (error) {
    return NextResponse.json({ message: "Erro ao buscar times" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Você precisa estar logado" }, { status: 401 });
  }

  try {
    const { name, logo } = await req.json();

    if (!name) {
      return NextResponse.json({ message: "O nome do time é obrigatório" }, { status: 400 });
    }

    const team = await prisma.team.create({
      data: {
        name,
        logo,
        members: {
          create: {
            userId: (session.user as any).id,
            role: "OWNER"
          }
        }
      },
    });

    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar time:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
