CREATE TYPE "ExchangeDecisionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

ALTER TABLE "exchange_requests"
ADD COLUMN "decisionStatus" "ExchangeDecisionStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "decidedAt" TIMESTAMP(3);
