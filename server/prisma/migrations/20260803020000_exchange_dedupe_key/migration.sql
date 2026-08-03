ALTER TABLE "exchange_requests" ADD COLUMN "dedupeKey" TEXT;

UPDATE "exchange_requests" SET "dedupeKey" = "id" WHERE "dedupeKey" IS NULL;

ALTER TABLE "exchange_requests" ALTER COLUMN "dedupeKey" SET NOT NULL;

CREATE UNIQUE INDEX "exchange_requests_dedupeKey_key" ON "exchange_requests"("dedupeKey");
