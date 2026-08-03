import type { RequestHandler } from 'express';
import { verifyToken } from '../lib/jwt';
import { HttpError, unauthorized } from '../lib/http-error';
import { prisma } from '../lib/prisma';

const BEARER_PREFIX = 'Bearer ';

export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) {
    throw unauthorized();
  }

  try {
    const payload = verifyToken(header.slice(BEARER_PREFIX.length).trim());
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, tokenVersion: true },
    });
    if (!user) throw unauthorized('Обліковий запис більше не існує');
    if (payload.ver !== user.tokenVersion) throw unauthorized('Сесію завершено');

    req.user = { id: user.id, role: user.role };
    next();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw unauthorized('Недійсний або прострочений токен');
  }
};
