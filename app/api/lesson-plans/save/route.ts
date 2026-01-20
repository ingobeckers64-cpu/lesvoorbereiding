import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const body = await request.json();
  const {
    id,
    title,
    subject,
    grade,
    classGroup,
    theme,
    durationMinutes,
    schoolForm,
    content
  } = body;

  if (!title || !subject || !grade || !classGroup || !theme || !durationMinutes || !schoolForm) {
    return NextResponse.json({ error: 'Onvolledige data.' }, { status: 400 });
  }

  if (id) {
    const existing = await prisma.lessonPlan.findFirst({
      where: { id, userId: auth.userId }
    });
    if (!existing) {
      return NextResponse.json({ error: 'Lesvoorbereiding niet gevonden.' }, { status: 404 });
    }
    const updated = await prisma.lessonPlan.update({
      where: { id },
      data: {
        title,
        subject,
        grade,
        classGroup,
        theme,
        durationMinutes,
        schoolForm
      }
    });

    if (content) {
      await prisma.lessonPlanVersion.create({
        data: {
          lessonPlanId: updated.id,
          content,
          versionLabel: 'Bewerkt'
        }
      });
    }

    return NextResponse.json({ lessonPlan: updated });
  }

  const lessonPlan = await prisma.lessonPlan.create({
    data: {
      userId: auth.userId,
      title,
      subject,
      grade,
      classGroup,
      theme,
      durationMinutes,
      schoolForm,
      versions: content
        ? {
            create: {
              content,
              versionLabel: 'Eerste versie'
            }
          }
        : undefined
    },
    include: { versions: true }
  });

  return NextResponse.json({ lessonPlan });
}
