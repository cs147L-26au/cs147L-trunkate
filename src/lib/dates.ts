// Plan due dates are stored as YYYY-MM-DD strings and read as local dates (not UTC).

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const parseISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "Mar 14", or "Mar 14, 2027" when it isn't this year (so long plans stay unambiguous).
export const formatShortDate = (d: Date) =>
  d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });

export const addDays = (d: Date, days: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

// The same day n months later, or the month's last day if it's shorter (Jan 31 -> Feb 28).
export function addMonths(d: Date, n: number) {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), lastDay));
}

// Whole calendar days from `a` to `b` (negative if `b` is earlier).
export const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);

// "12-week plan" from the day a goal was made to its deadline.
export function planLength(start: Date, end: Date) {
  const weeks = Math.max(1, Math.ceil((daysBetween(start, end) + 1) / 7));
  return `${weeks}-week plan`;
}

// Which weeks of the plan a step covers, counting from the day the goal was made:
// "Week 1", "Weeks 2–4". `from` is the day after the previous step was due.
export function weekRange(start: Date, from: Date, to: Date) {
  const week = (d: Date) =>
    Math.max(1, Math.floor(daysBetween(start, d) / 7) + 1);
  const a = week(from);
  const b = Math.max(a, week(to));
  return a === b ? `Week ${a}` : `Weeks ${a}–${b}`;
}
