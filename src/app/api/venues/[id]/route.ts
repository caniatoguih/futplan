import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const venue = await prisma.venue.findUnique({
      where: { id },
    });

    if (!venue) {
      return NextResponse.json({ message: "Local não encontrado" }, { status: 404 });
    }

    return NextResponse.json(venue);
  } catch (error) {
    return NextResponse.json({ message: "Erro ao buscar local" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await params;

  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ message: "Acesso não autorizado" }, { status: 403 });
  }

  try {
    const { name, address, type, image } = await req.json();

    if (!name || !address || !type) {
      return NextResponse.json({ message: "Dados incompletos" }, { status: 400 });
    }

    const updatedVenue = await prisma.venue.update({
      where: { id },
      data: {
        name,
        address,
        type,
        image,
      },
    });

    return NextResponse.json(updatedVenue);
  } catch (error) {
    console.error("Erro ao atualizar local:", error);
    return NextResponse.json({ message: "Erro ao atualizar local" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await params;

  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ message: "Acesso não autorizado" }, { status: 403 });
  }

  try {
    await prisma.venue.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Local excluído com sucesso!" });
  } catch (error) {
    console.error("Erro ao excluir local:", error);
    return NextResponse.json({ message: "Erro ao excluir local" }, { status: 500 });
  }
}
