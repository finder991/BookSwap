import { createHash } from 'node:crypto';
import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';
import { Prisma } from '../generated/prisma/client';
import { prisma } from './prisma';

export class PostgresRateLimitStore implements Store {
  readonly localKeys = false;
  readonly prefix: string;

  private windowMs = 60_000;

  constructor(prefix: string) {
    this.prefix = `${prefix}:`;
  }

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const bucket = await prisma.rateLimitBucket.findUnique({
      where: { key: this.toStoredKey(key) },
    });
    if (!bucket) return undefined;

    if (bucket.resetAt <= new Date()) return undefined;

    return { totalHits: bucket.totalHits, resetTime: bucket.resetAt };
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const now = new Date();
    const resetAt = new Date(now.getTime() + this.windowMs);
    const storedKey = this.toStoredKey(key);
    const rows = await prisma.$queryRaw<Array<{ totalHits: number; resetAt: Date }>>(Prisma.sql`
      INSERT INTO "rate_limit_buckets" ("key", "totalHits", "resetAt")
      VALUES (${storedKey}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "totalHits" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= ${now} THEN 1
          ELSE "rate_limit_buckets"."totalHits" + 1
        END,
        "resetAt" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= ${now} THEN ${resetAt}
          ELSE "rate_limit_buckets"."resetAt"
        END
      RETURNING "totalHits", "resetAt"
    `);

    const bucket = rows[0];
    if (!bucket) throw new Error('Не вдалося оновити лічильник запитів');

    return { totalHits: bucket.totalHits, resetTime: bucket.resetAt };
  }

  async decrement(key: string): Promise<void> {
    const storedKey = this.toStoredKey(key);
    await prisma.$executeRaw(Prisma.sql`
      UPDATE "rate_limit_buckets"
      SET "totalHits" = GREATEST("totalHits" - 1, 0)
      WHERE "key" = ${storedKey}
    `);
  }

  async resetKey(key: string): Promise<void> {
    await prisma.rateLimitBucket.deleteMany({ where: { key: this.toStoredKey(key) } });
  }

  async resetAll(): Promise<void> {
    await prisma.rateLimitBucket.deleteMany({ where: { key: { startsWith: this.prefix } } });
  }

  private toStoredKey(key: string): string {
    const digest = createHash('sha256').update(key).digest('hex');
    return `${this.prefix}${digest}`;
  }
}

export async function cleanupExpiredRateLimitBuckets(referenceTime = new Date()): Promise<number> {
  const result = await prisma.rateLimitBucket.deleteMany({
    where: { resetAt: { lte: referenceTime } },
  });

  return result.count;
}
