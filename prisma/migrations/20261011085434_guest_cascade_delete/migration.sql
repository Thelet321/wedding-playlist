-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SongPick" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventPartId" TEXT NOT NULL,
    "guestId" TEXT,
    "spotifyTrackId" TEXT NOT NULL,
    "trackName" TEXT NOT NULL,
    "artistName" TEXT NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "albumArtUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SongPick_eventPartId_fkey" FOREIGN KEY ("eventPartId") REFERENCES "EventPart" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SongPick_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SongPick" ("albumArtUrl", "artistName", "createdAt", "durationMs", "eventPartId", "guestId", "id", "spotifyTrackId", "trackName") SELECT "albumArtUrl", "artistName", "createdAt", "durationMs", "eventPartId", "guestId", "id", "spotifyTrackId", "trackName" FROM "SongPick";
DROP TABLE "SongPick";
ALTER TABLE "new_SongPick" RENAME TO "SongPick";
CREATE UNIQUE INDEX "SongPick_spotifyTrackId_key" ON "SongPick"("spotifyTrackId");
CREATE INDEX "SongPick_eventPartId_idx" ON "SongPick"("eventPartId");
CREATE INDEX "SongPick_guestId_idx" ON "SongPick"("guestId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
