// Works out Home's streak, week and journey from the saved check-offs, so they always
// match the history in Supabase.
//
// Journey amounts depend on the goal type:
// - General goals ("15 min/day"): each day checked off counts the daily minutes.
// - Saving goals ("$25/week"): each week with at least one check-off counts the weekly amount.
// Milestones are the plan's steps; each is the amount you'd have by its due date if you
// kept up the commitment every day (or week) from the day the goal was made.
import type { Completion } from "../data/completionStore";
import type { Plan } from "../data/planStore";
import {
  addDays,
  daysBetween,
  parseISODate,
  startOfDay,
  toISODate,
} from "./dates";

export type DayStatus = "done" | "missed" | "today" | "upcoming";

// Days in a row with at least one check-off, ending today (or yesterday, so the
// streak doesn't drop to 0 in the morning before today's step is done).
export function streak(completions: Completion[], today = new Date()) {
  const days = new Set(completions.map((c) => c.date));
  let d = startOfDay(today);
  if (!days.has(toISODate(d))) d = addDays(d, -1);
  let count = 0;
  while (days.has(toISODate(d))) {
    count++;
    d = addDays(d, -1);
  }
  return count;
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Monday to Sunday of the current week. A past day is "missed" if a goal was active then
// (made on or before it, deadline not yet passed) and nothing was checked off.
export function thisWeek(
  completions: Completion[],
  plans: Plan[],
  today = new Date(),
) {
  const t = startOfDay(today);
  const monday = addDays(t, -((t.getDay() + 6) % 7));
  const doneDays = new Set(completions.map((c) => c.date));
  return DAY_LABELS.map((label, i) => {
    const d = addDays(monday, i);
    const active = plans.some(
      (p) => startOfDay(p.createdAt) <= d && d <= p.deadline,
    );
    const status: DayStatus = doneDays.has(toISODate(d))
      ? "done"
      : d.getTime() === t.getTime()
        ? "today"
        : d < t && active
          ? "missed"
          : "upcoming";
    return { label, date: d.getDate(), status };
  });
}

type Rate =
  { kind: "time"; minutesPerDay: number } | { kind: "money"; perWeek: number };

// "15 min/day" -> 15 min a day, "1hr+/day" -> 60, "$25/week" -> $25 a week.
export function commitmentRate(commitment: string): Rate {
  const n = Number(/\d+(\.\d+)?/.exec(commitment)?.[0] ?? 0);
  if (commitment.trim().startsWith("$")) return { kind: "money", perWeek: n };
  return { kind: "time", minutesPerDay: /hr/.test(commitment) ? n * 60 : n };
}

export function formatAmount(rate: Rate, value: number) {
  if (rate.kind === "money") return `$${Math.round(value)}`;
  if (value < 60) return `${Math.round(value)} min`;
  const hours = value / 60;
  return `${hours < 10 ? Number(hours.toFixed(1)) : Math.round(hours)} h`;
}

// What the commitment adds up to from the day the plan was made through `date`.
function targetBy(plan: Plan, rate: Rate, date: Date) {
  const days = Math.max(0, daysBetween(plan.createdAt, date) + 1);
  return rate.kind === "time"
    ? days * rate.minutesPerDay
    : Math.ceil(days / 7) * rate.perWeek;
}

// What the check-offs for this plan add up to.
function amountDone(plan: Plan, rate: Rate, completions: Completion[]) {
  const mine = completions.filter((c) => c.goalId === plan.id);
  if (rate.kind === "time") return mine.length * rate.minutesPerDay;
  // Saving: count each week (counted from the day the plan was made) once.
  const weeks = new Set(
    mine.map((c) =>
      Math.floor(
        daysBetween(plan.createdAt, parseISODate(c.date) ?? new Date()) / 7,
      ),
    ),
  );
  return weeks.size * rate.perWeek;
}

// Everything the journey card needs for one plan. `stepsDone` is how many step
// milestones have been reached, which the Upcoming tab shows too.
export function journey(plan: Plan, completions: Completion[]) {
  const rate = commitmentRate(plan.commitment);
  const done = amountDone(plan, rate, completions);
  // Start at 0, then one milestone per step. Never decreasing, so steps with
  // out-of-order dates still make a sensible track.
  const values = [0];
  for (const step of plan.steps) {
    const due = parseISODate(step.dueDate) ?? plan.deadline;
    values.push(Math.max(values[values.length - 1], targetBy(plan, rate, due)));
  }
  let currentIndex = 0;
  values.forEach((v, i) => {
    if (done >= v) currentIndex = i;
  });
  const total = values[values.length - 1];
  return {
    milestones: values.map((v, i) =>
      i === 0 ? "Start" : formatAmount(rate, v),
    ),
    currentIndex,
    progressLabel: `${formatAmount(rate, done)} of ${formatAmount(rate, total)}`,
    stepsDone: currentIndex,
  };
}
