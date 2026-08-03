DELETE FROM "password_reset_tokens";

ALTER TABLE "users"
ADD COLUMN "emailVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "password_reset_tokens"
ADD COLUMN "emailVersion" INTEGER NOT NULL;
