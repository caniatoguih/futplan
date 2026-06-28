import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";

  try {
    const users = await prisma.user.findMany({
      where: search ? {
        name: {
          contains: search,
        }
      } : undefined,
      select: {
        id: true,
        name: true,
        image: true,
        position: true
      },
      take: 10
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    return NextResponse.json({ message: "Erro ao buscar usuários" }, { status: 500 });
  }
}
