-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Person" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "role" TEXT NOT NULL,
    "comingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "addedBy" TEXT NOT NULL DEFAULT 'ADMIN',
    "lastReminderSentAt" DATETIME,
    "pickQuota" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Person_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Person" ("addedBy", "comingStatus", "createdAt", "groupId", "id", "lastReminderSentAt", "name", "phone", "role", "token") SELECT "addedBy", "comingStatus", "createdAt", "groupId", "id", "lastReminderSentAt", "name", "phone", "role", "token" FROM "Person";
DROP TABLE "Person";
ALTER TABLE "new_Person" RENAME TO "Person";
CREATE UNIQUE INDEX "Person_token_key" ON "Person"("token");
CREATE INDEX "Person_groupId_idx" ON "Person"("groupId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
