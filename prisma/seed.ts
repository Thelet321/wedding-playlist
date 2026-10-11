import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { hashPassword } from "../lib/auth/password";

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@example.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD ?? "change-me-now";

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash: await hashPassword(adminPassword) },
  });
  console.log(`Admin user ready: ${admin.email} (change the password after first login)`);

  // Defaults are starting recommendations, not fixed — the couple edits
  // these from /admin/parts before sending guest links.
  const parts = [
    { key: "OPENING" as const, label: "קבלת פנים", order: 1, durationMinutes: 60, coupleReservedCount: 3 },
    { key: "MAIN" as const, label: "חופה וסעודה", order: 2, durationMinutes: 90, coupleReservedCount: 4 },
    { key: "PARTY" as const, label: "ריקודים", order: 3, durationMinutes: 120, coupleReservedCount: 6 },
  ];

  for (const part of parts) {
    await prisma.eventPart.upsert({
      where: { key: part.key },
      update: {},
      create: { ...part, avgSongSeconds: 210 },
    });
  }
  console.log(`Seeded ${parts.length} event parts.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
