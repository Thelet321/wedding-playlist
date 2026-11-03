/*
  Warnings:

  - You are about to drop the `Guest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GuestMember` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `guestId` on the `SongPick` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Guest_token_key";

-- DropIndex
DROP INDEX "GuestMember_guestId_idx";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Guest";
PRAGMA foreign_keys=on;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "GuestMember";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "Group" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "familyName" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "role" TEXT NOT NULL,
    "comingStatus" TEXT NOT NULL DEFAULT 'COMING',
    "addedBy" TEXT NOT NULL DEFAULT 'ADMIN',
    "lastReminderSentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Person_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SongPick" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventPartId" TEXT NOT NULL,
    "personId" TEXT,
    "spotifyTrackId" TEXT NOT NULL,
    "trackName" TEXT NOT NULL,
    "artistName" TEXT NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "albumArtUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SongPick_eventPartId_fkey" FOREIGN KEY ("eventPartId") REFERENCES "EventPart" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SongPick_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SongPick" ("albumArtUrl", "artistName", "createdAt", "durationMs", "eventPartId", "id", "spotifyTrackId", "trackName") SELECT "albumArtUrl", "artistName", "createdAt", "durationMs", "eventPartId", "id", "spotifyTrackId", "trackName" FROM "SongPick";
DROP TABLE "SongPick";
ALTER TABLE "new_SongPick" RENAME TO "SongPick";
CREATE UNIQUE INDEX "SongPick_spotifyTrackId_key" ON "SongPick"("spotifyTrackId");
CREATE INDEX "SongPick_eventPartId_idx" ON "SongPick"("eventPartId");
CREATE INDEX "SongPick_personId_idx" ON "SongPick"("personId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Person_token_key" ON "Person"("token");

-- CreateIndex
CREATE INDEX "Person_groupId_idx" ON "Person"("groupId");
