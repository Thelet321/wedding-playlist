// Pure capacity calculation, used by the admin dashboard and parts form to
// show how many songs a part has room for. How many of those slots any
// given guest may fill is a manual per-person quota (Person.pickQuota), not
// derived from this.

export function computeTotalSlots(durationMinutes: number, avgSongSeconds: number): number {
  if (avgSongSeconds <= 0) return 0;
  return Math.floor((durationMinutes * 60) / avgSongSeconds);
}
