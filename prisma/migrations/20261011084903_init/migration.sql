-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "EventPart" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "avgSongSeconds" INTEGER NOT NULL DEFAULT 210,
    "coupleReservedCount" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Guest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SongPick" (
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
    CONSTRAINT "SongPick_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "EventPart_key_key" ON "EventPart"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Guest_token_key" ON "Guest"("token");

-- CreateIndex
CREATE UNIQUE INDEX "SongPick_spotifyTrackId_key" ON "SongPick"("spotifyTrackId");

-- CreateIndex
CREATE INDEX "SongPick_eventPartId_idx" ON "SongPick"("eventPartId");

-- CreateIndex
CREATE INDEX "SongPick_guestId_idx" ON "SongPick"("guestId");
