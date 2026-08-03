ALTER TABLE "exchange_requests"
ADD COLUMN "bookName" TEXT,
ADD COLUMN "bookAuthor" TEXT,
ADD COLUMN "bookPhotoUrl" TEXT;

UPDATE "exchange_requests" AS request
SET
  "bookName" = book."name",
  "bookAuthor" = book."author",
  "bookPhotoUrl" = book."photoUrl"
FROM "books" AS book
WHERE request."bookId" = book."id";

ALTER TABLE "exchange_requests"
ALTER COLUMN "bookName" SET NOT NULL,
ALTER COLUMN "bookAuthor" SET NOT NULL,
ALTER COLUMN "bookId" DROP NOT NULL;

ALTER TABLE "exchange_requests"
DROP CONSTRAINT "exchange_requests_bookId_fkey";

ALTER TABLE "exchange_requests"
ADD CONSTRAINT "exchange_requests_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "books"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
