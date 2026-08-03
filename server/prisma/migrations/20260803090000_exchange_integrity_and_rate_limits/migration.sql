WITH duplicate_requests AS (
  SELECT "requestId"
  FROM "exchange_offered_books"
  WHERE "bookId" IS NOT NULL
  GROUP BY "requestId", "bookId"
  HAVING COUNT(*) > 1
)
UPDATE "exchange_requests"
SET
  "decisionStatus" = 'REJECTED',
  "decidedAt" = COALESCE("decidedAt", CURRENT_TIMESTAMP),
  "updatedAt" = CURRENT_TIMESTAMP
WHERE id IN (SELECT "requestId" FROM duplicate_requests)
  AND "decisionStatus" = 'PENDING';

WITH duplicate_offers AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY "requestId", "bookId"
      ORDER BY id
    ) AS position
  FROM "exchange_offered_books"
  WHERE "bookId" IS NOT NULL
)
UPDATE "exchange_offered_books"
SET "bookId" = NULL
WHERE id IN (
  SELECT id
  FROM duplicate_offers
  WHERE position > 1
);

CREATE UNIQUE INDEX "exchange_offered_books_requestId_bookId_key"
ON "exchange_offered_books"("requestId", "bookId");

CREATE TABLE "rate_limit_buckets" (
  "key" TEXT NOT NULL,
  "totalHits" INTEGER NOT NULL DEFAULT 0,
  "resetAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "rate_limit_buckets_resetAt_idx"
ON "rate_limit_buckets"("resetAt");

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "books_name_trgm_idx"
ON "books" USING GIN ("name" gin_trgm_ops);

CREATE INDEX "books_author_trgm_idx"
ON "books" USING GIN ("author" gin_trgm_ops);
