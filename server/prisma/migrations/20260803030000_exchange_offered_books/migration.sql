DROP TABLE IF EXISTS "exchange_offered_books";

CREATE TABLE "exchange_offered_books" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "photoUrl" TEXT,

    CONSTRAINT "exchange_offered_books_pkey" PRIMARY KEY ("id")
);

INSERT INTO "exchange_offered_books" ("id", "requestId", "name", "author", "photoUrl")
SELECT gen_random_uuid()::text, request."id", book."name", book."author", book."photoUrl"
FROM "exchange_requests" AS request
JOIN "books" AS book ON book."ownerId" = request."requesterId";

CREATE INDEX "exchange_offered_books_requestId_idx" ON "exchange_offered_books"("requestId");

ALTER TABLE "exchange_offered_books"
ADD CONSTRAINT "exchange_offered_books_requestId_fkey"
FOREIGN KEY ("requestId") REFERENCES "exchange_requests"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
