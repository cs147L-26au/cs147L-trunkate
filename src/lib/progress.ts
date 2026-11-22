// Works out Home's streak, week and journey from the saved check-offs, so they always
// match the history in Supabase.
//
// Journey amounts are time: each day checked off counts the daily minutes ("15 min/day").
// Milestones are the plan's steps; each is the time you'd have put in by its due date if
// you kept up the commitment every day from the day the goal was made.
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

// "15 min/day" -> 15, "1hr+/day" -> 60.
export function minutesPerDay(commitment: string) {
  const n = Number(/\d+(\.\d+)?/.exec(commitment)?.[0] ?? 0);
  return /hr/.test(commitment) ? n * 60 : n;
}

export function formatMinutes(value: number) {
  if (value < 60) return `${Math.round(value)} min`;
  const hours = value / 60;
  return `${hours < 10 ? Number(hours.toFixed(1)) : Math.round(hours)} h`;
}

// Everything the journey card needs for one plan. `stepsDone` is how many step
// milestones have been reached, which the Goals tab shows too.
export function journey(plan: Plan, completions: Completion[]) {
  const perDay = minutesPerDay(plan.commitment);
  const done = completions.filter((c) => c.goalId === plan.id).length * perDay;
  // Time you'd have put in by `date`, counting from the day the plan was made.
  const targetBy = (date: Date) =>
    Math.max(0, daysBetween(plan.createdAt, date) + 1) * perDay;
  // Start at 0, then one milestone per step. Never decreasing, so steps with
  // out-of-order dates still make a sensible track.
  const values = [0];
  for (const step of plan.steps) {
    const due = parseISODate(step.dueDate) ?? plan.deadline;
    values.push(Math.max(values[values.length - 1], targetBy(due)));
  }
  let currentIndex = 0;
  values.forEach((v, i) => {
    if (done >= v) currentIndex = i;
  });
  const total = values[values.length - 1];
  return {
    milestones: values.map((v, i) => (i === 0 ? "Start" : formatMinutes(v))),
    currentIndex,
    progressLabel: `${formatMinutes(done)} of ${formatMinutes(total)}`,
    stepsDone: currentIndex,
  };
}

// Every check-off, newest first and grouped by day, with the step that was being worked
// on that day (the first step not yet due). Check-offs for deleted goals are left out.
export function doneHistory(plans: Plan[], completions: Completion[]) {
  const byId = new Map(plans.map((p) => [p.id, p]));
  const days = new Map<
    string,
    { plan: Plan; step: Plan["steps"][number] | undefined }[]
  >();
  const sorted = [...completions].sort((a, b) => b.date.localeCompare(a.date));
  for (const c of sorted) {
    const plan = byId.get(c.goalId);
    if (!plan) continue;
    const step =
      plan.steps.find((s) => s.dueDate >= c.date) ?? plan.steps.at(-1);
    days.set(c.date, [...(days.get(c.date) ?? []), { plan, step }]);
  }
  return [...days].map(([date, items]) => ({ date, items }));
}
