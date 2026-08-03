import rateLimit from 'express-rate-limit';
import { PostgresRateLimitStore } from '../lib/rate-limit-store';

const accountKey = (value: unknown): string => {
  if (typeof value !== 'string') return 'missing-email';
  return value.trim().toLowerCase() || 'missing-email';
};

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  store: new PostgresRateLimitStore('auth-ip'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато спроб. Повторіть пізніше' },
});

export const authAccountRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  store: new PostgresRateLimitStore('auth-account'),
  keyGenerator: (req) => accountKey(req.body?.email),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато спроб для цього облікового запису. Повторіть пізніше' },
});

export const exchangeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  store: new PostgresRateLimitStore('exchange-user'),
  keyGenerator: (req) => req.user!.id,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато запитів на обмін. Повторіть пізніше' },
});

export const passwordResetRequestRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  store: new PostgresRateLimitStore('reset-ip'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато запитів на відновлення пароля. Повторіть пізніше' },
});

export const passwordResetAccountRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  store: new PostgresRateLimitStore('reset-account'),
  keyGenerator: (req) => accountKey(req.body?.email),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато запитів на відновлення пароля. Повторіть пізніше' },
});

export const passwordResetConfirmRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  store: new PostgresRateLimitStore('reset-confirm'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Забагато спроб зміни пароля. Повторіть пізніше' },
});
