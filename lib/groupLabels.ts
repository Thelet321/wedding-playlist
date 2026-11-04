// Shared between the add-group form and the admin table so both agree on
// the same four options/colors — a group label is purely a display tag, no
// effect on RSVP or song logic. Each color is otherwise-unused elsewhere in
// the admin UI (green/amber/blush/gold already mean coming/pending/not-
// coming/brand) so the four stay visually distinct from status badges too.
export const GROUP_LABELS = {
  TCHELET_FAMILY: { text: "משפחת תכלת", className: "bg-sky-100 text-sky-700" },
  YOTAM_FAMILY: { text: "משפחת יותם", className: "bg-indigo-100 text-indigo-700" },
  TCHELET_FRIENDS: { text: "חברים של תכלת", className: "bg-teal-100 text-teal-700" },
  YOTAM_FRIENDS: { text: "חברים של יותם", className: "bg-purple-100 text-purple-700" },
} as const;

export type GroupLabelKey = keyof typeof GROUP_LABELS;
