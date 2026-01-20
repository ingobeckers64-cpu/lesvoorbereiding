import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createEmbedding } from '@/lib/embeddings';
import { extractText, normalizeFilePayload } from '@/lib/files';

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const tagsRaw = String(formData.get('tags') ?? '');

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'Bestand ontbreekt.' }, { status: 400 });
  }

  const normalized = await normalizeFilePayload(file);
  const extractedText = await extractText(normalized);
  const lines = extractedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return NextResponse.json({ error: 'Geen doelen gevonden in het bestand.' }, { status: 400 });
  }

  const tags = tagsRaw.split(',').map((tag) => tag.trim()).filter(Boolean);

  const created = [];
  for (const line of lines) {
    const embedding = await createEmbedding(line);
    const goal = await prisma.goal.create({
      data: {
        userId: auth.userId,
        content: line,
        tags,
        source: normalized.fileName,
        embedding
      }
    });
    created.push(goal);
  }

  return NextResponse.json({ goals: created });
}
