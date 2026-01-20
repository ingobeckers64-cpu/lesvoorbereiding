import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createEmbedding } from '@/lib/embeddings';
import { cosineSimilarity, safeJsonArray } from '@/lib/text';
import { openai } from '@/lib/openai';

const buildContext = (
  items: { text: string; score: number; label: string }[],
  limit = 4
) => {
  return items
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => `${item.label}: ${item.text}`)
    .join('\n');
};

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  const body = await request.json();
  const {
    subject,
    grade,
    classGroup,
    theme,
    durationMinutes,
    schoolForm,
    guestGoals,
    guestMaterials
  } = body;

  if (!subject || !grade || !classGroup || !theme || !durationMinutes || !schoolForm) {
    return NextResponse.json({ error: 'Vul alle velden in.' }, { status: 400 });
  }

  const queryText = `${subject} ${grade} ${classGroup} ${theme} ${schoolForm}`;
  const queryEmbedding = await createEmbedding(queryText);

  let goalContext = '';
  let materialContext = '';

  if (auth) {
    const [goals, materials] = await Promise.all([
      prisma.goal.findMany({ where: { userId: auth.userId } }),
      prisma.material.findMany({ where: { userId: auth.userId } })
    ]);

    goalContext = buildContext(
      goals.map((goal) => ({
        text: goal.content,
        label: 'Doel',
        score: cosineSimilarity(queryEmbedding, safeJsonArray(goal.embedding))
      }))
    );

    materialContext = buildContext(
      materials.map((material) => ({
        text: material.extractedText.slice(0, 800),
        label: material.title,
        score: cosineSimilarity(queryEmbedding, safeJsonArray(material.embedding))
      }))
    );
  } else {
    goalContext = Array.isArray(guestGoals)
      ? guestGoals.map((goal: string) => `Doel: ${goal}`).join('\n')
      : '';
    materialContext = Array.isArray(guestMaterials)
      ? guestMaterials.map((material: string) => `Bron: ${material}`).join('\n')
      : '';
  }

  if (!goalContext) {
    return NextResponse.json({
      error: 'Er zijn nog geen doelen beschikbaar. Voeg doelen toe om te kunnen genereren.'
    }, { status: 400 });
  }

  const systemPrompt = `Je bent een assistent voor leerkrachten. Gebruik enkel de aangeleverde doelen. Gebruik Nederlands, eenvoudige taal, vaste kopjes. Gebruik geen en dash of em dash.`;

  const userPrompt = `
Maak een lesvoorbereiding voor:
Vak: ${subject}
Graad: ${grade}
Klasgroep: ${classGroup}
Thema: ${theme}
Lesduur in minuten: ${durationMinutes}
Schoolvorm: ${schoolForm}

Context uit lesmateriaal:
${materialContext || 'Geen materiaal beschikbaar.'}

Doelen uit doelenbibliotheek (alleen deze doelen gebruiken):
${goalContext}

Gebruik deze vaste kopjes:
Titel
Contextoverzicht
Lesdoelen
Benodigd materiaal
Lesverloop (met start, kern, afsluiting en timing)
Differentiatie
Evaluatievorm

Vermeld bij Benodigd materiaal verwijzingen naar geüploade bestanden. Verzín geen doelen.`.trim();

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      content: 'OPENAI_API_KEY ontbreekt. Voeg de sleutel toe om AI-output te ontvangen.'
    });
  }

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.4
  });

  const content = completion.choices[0]?.message?.content ?? '';

  return NextResponse.json({ content });
}
