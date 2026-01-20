import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID ontbreekt.' }, { status: 400 });
  }
  const lessonPlan = await prisma.lessonPlan.findFirst({
    where: { id, userId: auth.userId },
    include: { versions: { orderBy: { createdAt: 'desc' } } }
  });
  return NextResponse.json({ lessonPlan });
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
  await prisma.lessonPlan.deleteMany({ where: { id, userId: auth.userId } });
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }
  const body = await request.json();
  const { id, action } = body;
  if (!id || action !== 'duplicate') {
    return NextResponse.json({ error: 'Ongeldige actie.' }, { status: 400 });
  }
  const existing = await prisma.lessonPlan.findFirst({
    where: { id, userId: auth.userId },
    include: { versions: { orderBy: { createdAt: 'desc' } } }
  });
  if (!existing) {
    return NextResponse.json({ error: 'Lesvoorbereiding niet gevonden.' }, { status: 404 });
  }

  const latest = existing.versions[0];
  const duplicated = await prisma.lessonPlan.create({
    data: {
      userId: auth.userId,
      title: `${existing.title} (kopie)`,
      subject: existing.subject,
      grade: existing.grade,
      classGroup: existing.classGroup,
      theme: existing.theme,
      durationMinutes: existing.durationMinutes,
      schoolForm: existing.schoolForm,
      versions: latest
        ? {
            create: {
              content: latest.content,
              versionLabel: 'Gekopieerd'
            }
          }
        : undefined
    }
  });

  return NextResponse.json({ lessonPlan: duplicated });
}
