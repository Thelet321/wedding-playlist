// A fixed, literal list of badge color classes — Tailwind's build-time
// scanner needs to see class names written out in source, so a tag's color
// can't be assembled from a DB value at runtime (e.g. `bg-${x}-100` would
// never make it into the generated CSS). Each GroupTag instead stores a
// `colorIndex` into this array, assigned once when the tag is created.
// Colors are otherwise-unused elsewhere in the admin UI (green/amber/blush/
// gold already mean coming/pending/not-coming/brand) so tags stay visually
// distinct from status badges too.
export const TAG_COLORS = [
  "bg-sky-100 text-sky-700",
  "bg-indigo-100 text-indigo-700",
  "bg-teal-100 text-teal-700",
  "bg-purple-100 text-purple-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
  "bg-fuchsia-100 text-fuchsia-700",
  "bg-lime-100 text-lime-700",
] as const;

export function tagColorClass(colorIndex: number): string {
  return TAG_COLORS[colorIndex % TAG_COLORS.length];
}
