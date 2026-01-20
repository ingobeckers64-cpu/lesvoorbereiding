import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { openai } from '@/lib/openai';

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  const body = await request.json();
  const { lessonPlanId, content, instruction } = body;

  if (!content || !instruction) {
    return NextResponse.json({ error: 'Inhoud of instructie ontbreekt.' }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      content: 'OPENAI_API_KEY ontbreekt. Voeg de sleutel toe om AI-output te ontvangen.'
    });
  }

  const systemPrompt = `Je bent een assistent voor leerkrachten. Houd vaste kopjes aan. Gebruik Nederlands, eenvoudige taal. Gebruik geen en dash of em dash.`;
  const userPrompt = `Pas deze lesvoorbereiding aan.

Instructie: ${instruction}

Lesvoorbereiding:
${content}

Behoud alle vaste kopjes en pas alleen de inhoud aan.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.4
  });

  const updatedContent = completion.choices[0]?.message?.content ?? '';

  if (auth && lessonPlanId) {
    const existing = await prisma.lessonPlan.findFirst({
      where: { id: lessonPlanId, userId: auth.userId }
    });
    if (existing) {
      await prisma.lessonPlanVersion.create({
        data: {
          lessonPlanId,
          content: updatedContent,
          versionLabel: instruction
        }
      });
      await prisma.lessonPlan.update({
        where: { id: lessonPlanId },
        data: { updatedAt: new Date() }
      });
    }
  }

  return NextResponse.json({ content: updatedContent });
}
