/**
 * Read-only export of every table in the Turso database to a timestamped
 * JSON file, so a schema mistake or accidental deletion is always
 * recoverable from the last backup instead of starting from scratch.
 *
 * Usage:
 *   DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:backup:turso
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !url.startsWith("libsql://")) {
  console.error("Set DATABASE_URL to a libsql:// Turso URL before running this (refusing to run against a local file).");
  process.exit(1);
}
if (!authToken) {
  console.error("Set TURSO_AUTH_TOKEN.");
  process.exit(1);
}

const TABLES = ["Group", "GroupTag", "Person", "SongPick", "EventPart", "EventSettings", "AdminUser"];

async function main() {
  const client = createClient({ url: url!, authToken });

  const dump: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    try {
      const result = await client.execute(`SELECT * FROM "${table}"`);
      dump[table] = result.rows.map((row) => {
        const obj = { ...row } as Record<string, unknown>;
        // Never back up the admin password hash.
        if (table === "AdminUser") delete obj.passwordHash;
        return obj;
      });
    } catch {
      console.log(`Skipping ${table} (table doesn't exist yet)`);
    }
  }

  const dir = join(__dirname, "..", "backups");
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = join(dir, `turso-backup-${stamp}.json`);
  writeFileSync(outPath, JSON.stringify(dump, null, 2));

  for (const [table, rows] of Object.entries(dump)) {
    console.log(`${table}: ${rows.length} rows`);
  }
  console.log(`Saved to ${outPath}`);
  client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
