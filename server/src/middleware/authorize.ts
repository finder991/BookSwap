import type { RequestHandler } from 'express';
import { forbidden, unauthorized } from '../lib/http-error';
import type { Role } from '../generated/prisma/enums';

export const authorize = (...roles: Role[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
};

export const requireAdmin = authorize('ADMIN');
