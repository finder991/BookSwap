ALTER TABLE "exchange_offered_books"
ADD COLUMN "bookId" TEXT;

UPDATE "exchange_offered_books" AS offered
SET "bookId" = (
  SELECT book.id
  FROM "books" AS book
  INNER JOIN "exchange_requests" AS request ON request.id = offered."requestId"
  WHERE book."ownerId" = request."requesterId"
    AND book.name = offered.name
    AND book.author = offered.author
  ORDER BY book."createdAt" ASC
  LIMIT 1
);

CREATE INDEX "exchange_offered_books_bookId_idx" ON "exchange_offered_books"("bookId");

ALTER TABLE "exchange_offered_books"
ADD CONSTRAINT "exchange_offered_books_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;
