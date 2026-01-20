import { openai } from '@/lib/openai';

export const createEmbedding = async (text: string) => {
  if (!text.trim()) {
    return [] as number[];
  }
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text
  });
  return response.data[0]?.embedding ?? [];
};
