import { NextResponse } from 'next/server';
import { getAuthFromCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createEmbedding } from '@/lib/embeddings';
import { extractText, normalizeFilePayload, saveFile } from '@/lib/files';
import { chunkText } from '@/lib/text';

export async function POST(request: Request) {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const title = String(formData.get('title') ?? '');
  const tagsRaw = String(formData.get('tags') ?? '');

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'Bestand ontbreekt.' }, { status: 400 });
  }

  const normalized = await normalizeFilePayload(file);
  const extractedText = await extractText(normalized);
  const chunks = chunkText(extractedText);
  const embedding = await createEmbedding(chunks.join('\n'));
  const filePath = await saveFile(normalized);

  const material = await prisma.material.create({
    data: {
      userId: auth.userId,
      title: title || normalized.fileName,
      fileName: normalized.fileName,
      filePath,
      fileType: normalized.fileType,
      tags: tagsRaw.split(',').map((tag) => tag.trim()).filter(Boolean),
      extractedText,
      embedding
    }
  });

  return NextResponse.json({ material });
}

export async function GET() {
  const auth = getAuthFromCookies();
  if (!auth) {
    return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });
  }

  const materials = await prisma.material.findMany({
    where: { userId: auth.userId },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ materials });
}
