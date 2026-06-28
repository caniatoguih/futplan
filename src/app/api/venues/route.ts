import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const venues = await prisma.venue.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: {
          select: { name: true }
        }
      }
    });
    return NextResponse.json(venues);
  } catch (error) {
    return NextResponse.json({ message: "Erro ao buscar locais" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ message: "Apenas administradores podem criar locais" }, { status: 403 });
  }

  try {
    const { name, address, type, image } = await req.json();

    if (!name || !address || !type) {
      return NextResponse.json({ message: "Dados incompletos" }, { status: 400 });
    }

    const venue = await prisma.venue.create({
      data: {
        name,
        address,
        type,
        image,
        createdById: (session.user as any).id,
      },
    });

    return NextResponse.json(venue, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar local:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
