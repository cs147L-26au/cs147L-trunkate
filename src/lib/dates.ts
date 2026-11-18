// Plan due dates are stored as YYYY-MM-DD strings and read as local dates (not UTC).

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const parseISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const formatShortDate = (d: Date) =>
  d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
