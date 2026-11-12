// Pure calculations shared by the admin dashboard (to preview quotas before
// song-picking opens) and the song-picking page (to enforce them). Nothing
// here touches the database — quotas are always derived, never stored, so
// they can never drift out of sync with the guest count or part settings.
//
// Every COMING person (head or member) gets the same flat per-person quota
// — a group's effective total naturally scales with its size because it has
// that many individual quotas, not because any one quota is multiplied.

export function computeTotalSlots(durationMinutes: number, avgSongSeconds: number): number {
  if (avgSongSeconds <= 0) return 0;
  return Math.floor((durationMinutes * 60) / avgSongSeconds);
}

export function computePerPersonQuota(
  totalSlots: number,
  coupleReservedCount: number,
  totalComingPeople: number,
): number {
  const remaining = Math.max(0, totalSlots - coupleReservedCount);
  if (totalComingPeople <= 0) return remaining;
  return Math.floor(remaining / totalComingPeople);
}
