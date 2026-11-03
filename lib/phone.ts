// Pure phone-formatting helpers. The canonical *stored/displayed* form is
// the plain local Israeli format (0544557322, no spaces/dashes/+972) — any
// input format (with +972, dashes, spaces) gets normalized to that on save.
// wa.me needs the opposite (972-prefixed, no leading 0), derived from the
// stored local form only at link-build time.

/** Normalizes any common Israeli phone format to local form (0XXXXXXXXX). Returns null if unrecognizable. */
export function toLocalIsraeliPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  let local = digits;
  if (local.startsWith("972")) {
    local = `0${local.slice(3)}`;
  } else if (!local.startsWith("0") && local.length === 9) {
    local = `0${local}`;
  }

  // Israeli numbers are 9 digits (landline) or 10 digits (mobile), both
  // including the leading 0.
  if (!/^0\d{8,9}$/.test(local)) return null;
  return local;
}

/** Converts a stored local-form number to the digits-only, country-code form wa.me needs. */
export function toWhatsAppPhone(localPhone: string): string | null {
  const local = toLocalIsraeliPhone(localPhone);
  if (!local) return null;
  return `972${local.slice(1)}`;
}
