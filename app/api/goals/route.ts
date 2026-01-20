import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createEmbedding } from '@/lib/embeddings';

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const body = await request.json();
  const { content, tags, source } = body;

  if (!content) {
    return NextResponse.json({ error: 'Doel ontbreekt.' }, { status: 400 });
  }

  const embedding = await createEmbedding(content);

  const goal = await prisma.goal.create({
    data: {
      userId: auth.userId,
      content,
      tags: Array.isArray(tags) ? tags : [],
      source: source ?? 'handmatig',
      embedding
    }
  });

  return NextResponse.json({ goal });
}

export async function GET() {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const goals = await prisma.goal.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ goals });
}

export async function DELETE(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }
  const body = await request.json();
  const { id } = body;
  if (!id) {
    return NextResponse.json({ error: 'ID ontbreekt.' }, { status: 400 });
  }
  await prisma.goal.deleteMany({ where: { id, userId: auth.userId } });
  return NextResponse.json({ ok: true });
}
