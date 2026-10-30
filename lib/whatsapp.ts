// Pure helpers for the "manual click-to-send" WhatsApp flow: no Business API
// account needed — this just builds a wa.me deep link with a pre-filled
// message, and the admin presses send themselves from their own WhatsApp.

/** Normalizes common Israeli phone formats to the digits-only, country-code-prefixed form wa.me needs. */
export function normalizeIsraeliPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `972${digits.slice(1)}`;
  if (digits.length === 9) return `972${digits}`;
  return null;
}

export function buildRsvpMessage(guestName: string, link: string, isReminder: boolean): string {
  if (isReminder) {
    return `היי ${guestName}, רק תזכורת קטנה 🙂 נשמח לדעת אם תגיעו לחתונה: ${link}`;
  }
  return `היי ${guestName}! 🎉 מוזמנים לחתונה שלנו. נשמח לדעת אם תגיעו, ואם כן גם לבחור שירים: ${link}`;
}

export function buildWhatsAppUrl(normalizedPhone: string, message: string): string {
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
