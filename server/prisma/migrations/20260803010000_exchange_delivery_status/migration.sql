CREATE TYPE "ExchangeRequestStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

ALTER TABLE "exchange_requests"
ADD COLUMN "status" "ExchangeRequestStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "deliveryError" TEXT,
ADD COLUMN "sentAt" TIMESTAMP(3),
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "exchange_requests_bookId_requesterId_createdAt_idx"
ON "exchange_requests"("bookId", "requesterId", "createdAt");
