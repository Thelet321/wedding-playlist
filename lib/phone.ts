// Pure phone-formatting helpers. The canonical *stored* form is either the
// plain local Israeli format (0544557322, no spaces/dashes/+972) or, for
// guests calling in from abroad, a bare "+"-prefixed international number
// (+13474060608) — kept distinguishable so toWhatsAppPhone knows which rule
// to apply. Any input format (dashes, spaces, parens, +972) gets normalized
// to one of these two forms on save.

/** Normalizes any phone input to its canonical stored form. Returns null if unrecognizable. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  // An explicit "+" with a non-Israeli country code is a guest calling in
  // from abroad — kept as international rather than forced into the local
  // Israeli shape below.
  if (trimmed.startsWith("+") && !digits.startsWith("972")) {
    return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
  }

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

/** Converts a stored number to the digits-only, country-code form wa.me needs. */
export function toWhatsAppPhone(storedPhone: string): string | null {
  if (storedPhone.startsWith("+")) {
    const digits = storedPhone.slice(1);
    return /^\d{8,15}$/.test(digits) ? digits : null;
  }
  const local = normalizePhone(storedPhone);
  if (!local) return null;
  return `972${local.slice(1)}`;
}
