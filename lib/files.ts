import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export type FilePayload = {
  fileName: string;
  fileType: string;
  buffer: Buffer;
};

export const ensureUploadDir = async () => {
  const uploadDir = path.join(process.cwd(), 'uploads');
  await fs.mkdir(uploadDir, { recursive: true });
  return uploadDir;
};

export const saveFile = async (payload: FilePayload) => {
  const uploadDir = await ensureUploadDir();
  const filePath = path.join(uploadDir, `${Date.now()}-${payload.fileName}`);
  await fs.writeFile(filePath, payload.buffer);
  return filePath;
};

export const extractText = async (payload: FilePayload) => {
  if (payload.fileType.includes('pdf')) {
    const result = await pdfParse(payload.buffer);
    return result.text ?? '';
  }
  if (payload.fileType.includes('word') || payload.fileName.endsWith('.docx')) {
    const result = await mammoth.extractRawText({ buffer: payload.buffer });
    return result.value ?? '';
  }
  return payload.buffer.toString('utf-8');
};

export const normalizeFilePayload = async (file: File) => {
  const arrayBuffer = await file.arrayBuffer();
  return {
    fileName: file.name,
    fileType: file.type,
    buffer: Buffer.from(arrayBuffer)
  } satisfies FilePayload;
};
