import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { badRequest } from '../lib/http-error';
import { env } from '../config/env';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, _file, cb) => cb(null, `${randomUUID()}.upload`),
});

const receiveBookPhoto = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
    else cb(badRequest('Дозволені лише зображення JPEG, PNG, WEBP або GIF'));
  },
}).single('photo');

interface DetectedImage {
  extension: '.jpg' | '.png' | '.webp' | '.gif';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
}

function detectImage(buffer: Buffer): DetectedImage | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: '.jpg', mimeType: 'image/jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { extension: '.png', mimeType: 'image/png' };
  }
  const signature = buffer.subarray(0, 6).toString('ascii');
  if (signature === 'GIF87a' || signature === 'GIF89a') {
    return { extension: '.gif', mimeType: 'image/gif' };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: '.webp', mimeType: 'image/webp' };
  }
  return null;
}

async function validateAndRenameImage(file: Express.Multer.File): Promise<void> {
  const handle = await fs.promises.open(file.path, 'r');
  const header = Buffer.alloc(16);
  let bytesRead = 0;
  try {
    ({ bytesRead } = await handle.read(header, 0, header.length, 0));
  } finally {
    await handle.close();
  }

  const detected = detectImage(header.subarray(0, bytesRead));
  if (!detected) {
    throw badRequest('Файл не є коректним зображенням JPEG, PNG, WEBP або GIF');
  }

  const filename = `${path.parse(file.filename).name}${detected.extension}`;
  const target = path.join(UPLOAD_DIR, filename);
  await fs.promises.rename(file.path, target);
  file.filename = filename;
  file.path = target;
  file.mimetype = detected.mimeType;
}

export const uploadBookPhoto: RequestHandler = (req, res, next) => {
  receiveBookPhoto(req, res, (uploadError) => {
    if (uploadError) {
      next(uploadError);
      return;
    }
    if (!req.file) {
      next();
      return;
    }

    const temporaryFilename = req.file.filename;
    void validateAndRenameImage(req.file)
      .then(() => next())
      .catch(async (error: unknown) => {
        await removeUploadedFile(req.file?.filename ?? temporaryFilename);
        req.file = undefined;
        next(error);
      });
  });
};

export async function removeUploadedFile(filename?: string): Promise<boolean> {
  if (!filename) return false;

  const target = path.resolve(UPLOAD_DIR, path.basename(filename));
  if (path.dirname(target) !== UPLOAD_DIR) return false;

  try {
    await fs.promises.unlink(target);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    console.error(`Не вдалося видалити файл ${filename}:`, error);
    return false;
  }
}

export function getLocalUploadFilename(photoUrl?: string | null): string | null {
  if (!photoUrl) return null;

  try {
    const url = new URL(photoUrl);
    const server = new URL(env.SERVER_URL);
    if (url.origin !== server.origin || !url.pathname.startsWith('/uploads/')) return null;
    return path.basename(decodeURIComponent(url.pathname));
  } catch {
    return null;
  }
}
