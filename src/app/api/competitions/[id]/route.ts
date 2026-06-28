import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const competition = await prisma.competition.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, image: true } },
        matches: {
          orderBy: [{ round: 'asc' }, { matchIndex: 'asc' }],
          include: {
            match: {
              select: { id: true, status: true, date: true, scoreA: true, scoreB: true, venue: { select: { name: true } } }
            }
          }
        },
      },
    });
    if (!competition) return NextResponse.json({ message: 'Não encontrado' }, { status: 404 });
    return NextResponse.json(competition);
  } catch {
    return NextResponse.json({ message: 'Erro ao buscar competição' }, { status: 500 });
  }
}
