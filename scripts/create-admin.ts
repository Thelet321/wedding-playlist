/**
 * Creates or resets an admin login. Usage:
 *   npm run create-admin -- owner@example.com "a new password" [ADMIN|VIEWER]
 * Role defaults to ADMIN (full edit access); VIEWER is read-only.
 */
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { hashPassword } from "../lib/auth/password";

const [, , rawEmail, password, rawRole] = process.argv;
const email = rawEmail?.trim().toLowerCase();
const role = rawRole?.trim().toUpperCase() === "VIEWER" ? "VIEWER" : "ADMIN";

if (!email || !password) {
  console.error('Usage: npm run create-admin -- "email@example.com" "new-password" [ADMIN|VIEWER]');
  process.exit(1);
}

if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await hashPassword(password);
  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: { passwordHash, role },
    create: { email, passwordHash, role },
  });
  console.log(`${admin.role} credentials set for ${admin.email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
