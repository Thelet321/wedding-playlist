// Pure calculations shared by the admin dashboard (to preview quotas before
// sending guest links) and the guest page (to enforce them). Nothing here
// touches the database — the per-guest quota is always derived, never stored,
// so it can never drift out of sync with the guest count or part settings.

export function computeTotalSlots(durationMinutes: number, avgSongSeconds: number): number {
  if (avgSongSeconds <= 0) return 0;
  return Math.floor((durationMinutes * 60) / avgSongSeconds);
}

export function computeGuestQuota(
  totalSlots: number,
  coupleReservedCount: number,
  guestCount: number,
): number {
  const remaining = Math.max(0, totalSlots - coupleReservedCount);
  if (guestCount <= 0) return remaining;
  return Math.floor(remaining / guestCount);
}
