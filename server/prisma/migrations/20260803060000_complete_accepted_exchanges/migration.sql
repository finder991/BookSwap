DO $$
DECLARE
  exchange_record RECORD;
  offered_count INTEGER;
  available_offered_count INTEGER;
  available_target_count INTEGER;
BEGIN
  FOR exchange_record IN
    SELECT id, "bookId", "ownerId", "requesterId", "decidedAt", "createdAt"
    FROM "exchange_requests"
    WHERE "decisionStatus" = 'ACCEPTED'
    ORDER BY "decidedAt" ASC NULLS LAST, "createdAt" ASC
  LOOP
    SELECT
      COUNT(*),
      COUNT(*) FILTER (
        WHERE offered."bookId" IS NOT NULL
          AND book."ownerId" = exchange_record."requesterId"
      )
    INTO offered_count, available_offered_count
    FROM "exchange_offered_books" AS offered
    LEFT JOIN "books" AS book ON book.id = offered."bookId"
    WHERE offered."requestId" = exchange_record.id;

    SELECT COUNT(*)
    INTO available_target_count
    FROM "books"
    WHERE id = exchange_record."bookId"
      AND "ownerId" = exchange_record."ownerId";

    IF offered_count > 0
      AND offered_count = available_offered_count
      AND available_target_count = 1
    THEN
      UPDATE "books"
      SET
        "ownerId" = exchange_record."requesterId",
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id = exchange_record."bookId"
        AND "ownerId" = exchange_record."ownerId";

      UPDATE "books"
      SET
        "ownerId" = exchange_record."ownerId",
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE "ownerId" = exchange_record."requesterId"
        AND id IN (
          SELECT "bookId"
          FROM "exchange_offered_books"
          WHERE "requestId" = exchange_record.id
            AND "bookId" IS NOT NULL
        );

      UPDATE "exchange_requests"
      SET
        "decisionStatus" = 'REJECTED',
        "decidedAt" = COALESCE(exchange_record."decidedAt", CURRENT_TIMESTAMP),
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id <> exchange_record.id
        AND status = 'SENT'
        AND "decisionStatus" = 'PENDING'
        AND (
          "bookId" = exchange_record."bookId"
          OR "bookId" IN (
            SELECT "bookId"
            FROM "exchange_offered_books"
            WHERE "requestId" = exchange_record.id
              AND "bookId" IS NOT NULL
          )
        );
    END IF;
  END LOOP;
END $$;
