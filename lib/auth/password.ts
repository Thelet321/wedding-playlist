import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// A precomputed hash of no real password, used only to keep bcrypt.compare's
// timing constant when the account being logged into doesn't exist —
// without this, a login attempt for a real email takes measurably longer
// than one for a made-up email, letting an attacker enumerate accounts.
const DUMMY_HASH = "$2b$12$VmtHY8W7oCGz3odpPoD3/.DAjmI6aM.x1BnDnp45uNgx/Yo6eIo3G";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
