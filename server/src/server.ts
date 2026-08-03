import { createApp } from './app';
import type { Server } from 'node:http';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { verifyMailConnection, waitForPendingMail } from './lib/mailer';
import { cleanupOrphanedUploads } from './lib/upload-cleanup';
import { cleanupExpiredRateLimitBuckets } from './lib/rate-limit-store';

const RATE_LIMIT_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const SHUTDOWN_TIMEOUT_MS = 10_000;
const app = createApp();
let server: Server | undefined;
let rateLimitCleanupTimer: NodeJS.Timeout | undefined;
let shutdownTimer: NodeJS.Timeout | undefined;
let shuttingDown = false;
let finishingShutdown = false;

async function cleanupRateLimits(): Promise<void> {
  try {
    const removedBuckets = await cleanupExpiredRateLimitBuckets();
    if (removedBuckets > 0) {
      console.info(`[ліміти] Видалено прострочених лічильників: ${removedBuckets}.`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'невідома помилка';
    console.warn(`[ліміти] Не вдалося очистити прострочені лічильники: ${message}`);
  }
}

function scheduleRateLimitCleanup(): void {
  rateLimitCleanupTimer = setInterval(() => {
    void cleanupRateLimits();
  }, RATE_LIMIT_CLEANUP_INTERVAL_MS);
  rateLimitCleanupTimer.unref();
}

async function start(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
  await cleanupRateLimits();
  scheduleRateLimitCleanup();
  const removedUploads = await cleanupOrphanedUploads();
  if (removedUploads > 0) {
    console.info(`[файли] Видалено сирітських зображень: ${removedUploads}.`);
  }
  server = app.listen(env.PORT, () => {
    console.info(`API доступний за адресою ${env.SERVER_URL} (порт ${env.PORT})`);
    void verifyMailConnection()
      .then(() => console.info('[пошта] З’єднання із SMTP-сервером встановлено.'))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'невідома помилка';
        console.warn(`[пошта] SMTP-сервер недоступний: ${message}`);
      });
  });
}

void start().catch(async (error: unknown) => {
  console.error('[запуск] Не вдалося запустити API:', error);
  try {
    await prisma.$disconnect();
  } finally {
    process.exit(1);
  }
});

async function finishShutdown(): Promise<void> {
  if (finishingShutdown) return;
  finishingShutdown = true;

  let exitCode = 0;
  try {
    await waitForPendingMail();
    await prisma.$disconnect();
  } catch (error) {
    exitCode = 1;
    console.error('[завершення] Не вдалося закрити з’єднання з базою даних:', error);
  } finally {
    if (shutdownTimer) clearTimeout(shutdownTimer);
    process.exit(exitCode);
  }
}

async function forceShutdown(): Promise<void> {
  console.warn('[завершення] Час очікування вичерпано, з’єднання буде закрито примусово.');
  server?.closeAllConnections();

  try {
    await prisma.$disconnect();
  } finally {
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  if (rateLimitCleanupTimer) clearInterval(rateLimitCleanupTimer);
  console.info(`\nОтримано ${signal} — сервер завершує роботу.`);

  shutdownTimer = setTimeout(() => {
    void forceShutdown();
  }, SHUTDOWN_TIMEOUT_MS);
  shutdownTimer.unref();

  if (!server) {
    await finishShutdown();
    return;
  }
  server.close(() => {
    void finishShutdown();
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
