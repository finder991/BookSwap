import fs from 'node:fs';
import path from 'node:path';
import {
  UPLOAD_DIR,
  getLocalUploadFilename,
  removeUploadedFile,
} from '../middleware/upload';
import { prisma } from './prisma';

const MINIMUM_ORPHAN_AGE_MS = 60 * 60 * 1000;

async function getReferencedFiles(): Promise<Set<string> | null> {
  let references;
  try {
    references = await Promise.all([
      prisma.book.findMany({
        where: { photoUrl: { not: null } },
        select: { photoUrl: true },
      }),
      prisma.exchangeOfferedBook.findMany({
        where: { photoUrl: { not: null } },
        select: { photoUrl: true },
      }),
      prisma.exchangeRequest.findMany({
        where: { bookPhotoUrl: { not: null } },
        select: { bookPhotoUrl: true },
      }),
    ]);
  } catch (error) {
    console.warn('[файли] Не вдалося перевірити посилання на зображення:', error);
    return null;
  }

  const [books, offeredBooks, targetBooks] = references;

  const photoUrls = [
    ...books.map(({ photoUrl }) => photoUrl),
    ...offeredBooks.map(({ photoUrl }) => photoUrl),
    ...targetBooks.map(({ bookPhotoUrl }) => bookPhotoUrl),
  ];

  return new Set(
    photoUrls.flatMap((photoUrl) => {
      const filename = getLocalUploadFilename(photoUrl);
      return filename ? [filename] : [];
    }),
  );
}

export async function removeUploadedPhotosIfUnreferenced(
  photoUrls: ReadonlyArray<string | null | undefined>,
): Promise<number> {
  const referencedFiles = await getReferencedFiles();
  if (!referencedFiles) return 0;
  const candidates = new Set(
    photoUrls.flatMap((photoUrl) => {
      const filename = getLocalUploadFilename(photoUrl);
      return filename && !referencedFiles.has(filename) ? [filename] : [];
    }),
  );
  const removals = await Promise.all([...candidates].map(removeUploadedFile));
  return removals.filter(Boolean).length;
}

export async function removeUploadedPhotoIfUnreferenced(
  photoUrl?: string | null,
): Promise<boolean> {
  return (await removeUploadedPhotosIfUnreferenced([photoUrl])) > 0;
}

export async function cleanupOrphanedUploads(): Promise<number> {
  const referencedFiles = await getReferencedFiles();
  if (!referencedFiles) return 0;
  const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
  const cutoff = Date.now() - MINIMUM_ORPHAN_AGE_MS;
  const orphanedFiles: string[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.') || referencedFiles.has(entry.name)) continue;
    const file = path.join(UPLOAD_DIR, entry.name);
    const stats = await fs.promises.stat(file);
    if (stats.mtimeMs < cutoff) orphanedFiles.push(entry.name);
  }

  const removals = await Promise.all(orphanedFiles.map(removeUploadedFile));
  return removals.filter(Boolean).length;
}
