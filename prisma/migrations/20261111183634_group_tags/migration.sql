/*
  Warnings:

  - You are about to drop the column `label` on the `Group` table.
  - Hand-edited from the Prisma-generated version: backfills the 4 existing
    enum values into GroupTag rows + Group.tagId instead of just dropping
    the data, so any group already tagged in production keeps its tag.

*/
-- CreateTable
CREATE TABLE "GroupTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "colorIndex" INTEGER NOT NULL
);

-- Seed the 4 former enum values as real tags, same color order as before.
INSERT INTO "GroupTag" ("id", "name", "colorIndex") VALUES
  ('tag-tchelet-family', 'משפחת תכלת', 0),
  ('tag-yotam-family', 'משפחת יותם', 1),
  ('tag-tchelet-friends', 'חברים של תכלת', 2),
  ('tag-yotam-friends', 'חברים של יותם', 3);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Group" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "familyName" TEXT,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "tagId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Group_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "GroupTag" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Group" ("id", "familyName", "childrenCount", "tagId", "createdAt")
SELECT
  "id",
  "familyName",
  "childrenCount",
  CASE "label"
    WHEN 'TCHELET_FAMILY' THEN 'tag-tchelet-family'
    WHEN 'YOTAM_FAMILY' THEN 'tag-yotam-family'
    WHEN 'TCHELET_FRIENDS' THEN 'tag-tchelet-friends'
    WHEN 'YOTAM_FRIENDS' THEN 'tag-yotam-friends'
    ELSE NULL
  END,
  "createdAt"
FROM "Group";
DROP TABLE "Group";
ALTER TABLE "new_Group" RENAME TO "Group";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "GroupTag_name_key" ON "GroupTag"("name");
