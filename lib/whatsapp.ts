// Pure helpers for the "manual click-to-send" WhatsApp flow: no Business API
// account needed — this just builds a wa.me deep link with a pre-filled
// message, and the admin presses send themselves from their own WhatsApp.
// Phone normalization itself lives in lib/phone.ts (shared with guest
// storage, not just messaging).

// Phase 1 (registration open) — confirming who's in the group. Song
// selection isn't mentioned here since it doesn't open until phase 2.
export function buildRsvpMessage(guestName: string, link: string, isReminder: boolean): string {
  if (isReminder) {
    return `היי ${guestName}, רק תזכורת קטנה 🙂 נשמח שתעדכנו מי מגיע מהמשפחה שלכם: ${link}`;
  }
  return `היי ${guestName}! 🎉 מוזמנים לחתונה שלנו. נשמח שתעדכנו מי מגיע מהמשפחה שלכם בלינק הזה: ${link}`;
}

// Phase 2 (registration closed) — the group list is final, time to pick songs.
export function buildSongsOpenMessage(guestName: string, link: string): string {
  return `היי ${guestName}! 🎶 אפשר עכשיו לבחור שירים לחתונה שלנו בלינק האישי שלכם: ${link}`;
}

export function buildWhatsAppUrl(whatsAppPhone: string, message: string): string {
  return `https://wa.me/${whatsAppPhone}?text=${encodeURIComponent(message)}`;
}
