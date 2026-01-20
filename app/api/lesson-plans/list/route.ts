import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') ?? '';
  const lessonPlans = await prisma.lessonPlan.findMany({
    where: {
      userId: auth.userId,
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { theme: { contains: search, mode: 'insensitive' } }
      ]
    },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ lessonPlans });
}
