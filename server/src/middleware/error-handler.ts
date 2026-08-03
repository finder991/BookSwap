import type { ErrorRequestHandler } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/http-error';
import { isProduction } from '../config/env';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, details: err.details });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Помилка валідації',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Файл завеликий (максимум 5 МБ)' : err.message;
    res.status(400).json({ message });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2034') {
      res.status(409).json({
        message: 'Дані змінилися одночасно з вашим запитом. Повторіть дію',
      });
      return;
    }
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'Запис із такими даними вже існує' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Ресурс не знайдено' });
      return;
    }
  }

  console.error('[помилка]', err);
  res.status(500).json({
    message: isProduction ? 'Внутрішня помилка сервера' : String((err as Error)?.message ?? err),
  });
};
