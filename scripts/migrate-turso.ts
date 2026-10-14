/**
 * Applies the local migration SQL files directly to a Turso database.
 *
 * Why this exists: `prisma migrate deploy` cannot run against a libsql://
 * URL — Prisma's migration engine connects over a different mechanism than
 * the query engine, and doesn't understand the libsql:// scheme. The
 * @libsql/client library used at runtime *does* speak libsql:// natively, so
 * this runs the same migration.sql files through that instead. Prisma's own
 * `_prisma_migrations` bookkeeping table isn't created — this only applies
 * schema, so `prisma migrate status` won't recognize it, but the app doesn't
 * care (it queries through the driver adapter either way).
 *
 * Usage:
 *   DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:migrate:turso
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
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

async function main() {
  const client = createClient({ url: url!, authToken });

  // Prisma's own _prisma_migrations bookkeeping isn't available here (see
  // the note above), so this script keeps its own minimal record of which
  // migration folders have already run — without it, re-running this script
  // would try to re-apply already-applied migrations and fail on "table
  // already exists" errors.
  await client.execute(
    "CREATE TABLE IF NOT EXISTS _turso_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  );
  const appliedRows = await client.execute("SELECT name FROM _turso_migrations");
  const applied = new Set(appliedRows.rows.map((row) => row.name as string));

  const migrationsDir = join(__dirname, "..", "prisma", "migrations");
  const folders = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  let appliedCount = 0;
  for (const folder of folders) {
    if (applied.has(folder)) {
      console.log(`Skipping ${folder} (already applied)`);
      continue;
    }
    const sqlPath = join(migrationsDir, folder, "migration.sql");
    const sql = readFileSync(sqlPath, "utf-8");
    console.log(`Applying ${folder}...`);
    await client.executeMultiple(sql);
    await client.execute({ sql: "INSERT INTO _turso_migrations (name) VALUES (?)", args: [folder] });
    appliedCount++;
  }

  console.log(`Applied ${appliedCount} new migration(s) to Turso (${folders.length} total on disk).`);
  client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
