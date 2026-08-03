import type { RequestHandler } from 'express';
import { notFound } from '../lib/http-error';

export const notFoundHandler: RequestHandler = (req) => {
  throw notFound(`Маршрут ${req.method} ${req.originalUrl} не знайдено`);
};
