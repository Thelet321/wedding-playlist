-- AlterTable
ALTER TABLE "Payer" ADD COLUMN "side" TEXT NOT NULL DEFAULT 'TCHELET';

-- Backfill the two payers seeded so far to their correct side
UPDATE "Payer" SET "side" = 'TCHELET' WHERE "id" = 'payer-tchelet-father';
UPDATE "Payer" SET "side" = 'YOTAM' WHERE "id" = 'payer-yotam-father';
