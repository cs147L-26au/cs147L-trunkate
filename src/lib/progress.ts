// Works out Today's streak, week and journey from the saved check-ins, so they always
// match the history in Supabase.
//
// Check-ins (see completionStore): "done" = the full step, "short" = a 5-minute version
// (counts for the streak and adds 5 minutes), "moved" = pushed to tomorrow (doesn't count,
// doesn't break the streak).
// Journey amounts are time: a done day adds the daily minutes ("15 min/day").
// Milestones are the plan's steps; each is the time you'd have put in by its due date if
// you kept up the commitment every day from the day the goal was made.
import type { CheckInKind, Completion } from "../data/completionStore";
import type { Plan } from "../data/planStore";
import {
  addDays,
  addMonths,
  daysBetween,
  parseISODate,
  startOfDay,
  toISODate,
} from "./dates";

export const SHORT_VERSION_MINUTES = 5;

const finished = (kind: CheckInKind) => kind === "done" || kind === "short";

// Days in a row with a finished step, ending today (or yesterday, so the streak doesn't
// drop to 0 in the morning). Days where steps were only moved are skipped over.
export function streak(completions: Completion[], today = new Date()) {
  const done = new Set(
    completions.filter((c) => finished(c.kind)).map((c) => c.date),
  );
  const moved = new Set(
    completions.filter((c) => c.kind === "moved").map((c) => c.date),
  );
  let d = startOfDay(today);
  if (!done.has(toISODate(d))) d = addDays(d, -1);
  let count = 0;
  for (let guard = 0; guard < 3660; guard++) {
    const iso = toISODate(d);
    if (done.has(iso)) count++;
    else if (!moved.has(iso)) break;
    d = addDays(d, -1);
  }
  return count;
}

export type DayStatus =
  | "done" // every goal active that day was finished
  | "partial" // some were
  | "missed"
  | "today"
  | "upcoming";

// A goal is active from the day it was made until its deadline (ongoing goals never end).
const activeOn = (plan: Plan, day: Date) =>
  startOfDay(plan.createdAt) <= day && (!plan.deadline || day <= plan.deadline);

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Monday to Sunday of the current week, with each active goal's check-in that day so
// tapping a day can show which goals were done. A goal moved to the next day doesn't
// count for that day at all: the day is judged on the goals that were left, and a day
// where everything was moved is shown empty.
export function thisWeek(
  completions: Completion[],
  plans: Plan[],
  today = new Date(),
) {
  const t = startOfDay(today);
  const monday = addDays(t, -((t.getDay() + 6) % 7));
  return DAY_LABELS.map((label, i) => {
    const d = addDays(monday, i);
    const iso = toISODate(d);
    const goals = plans
      .filter((p) => activeOn(p, d))
      .map((p) => ({
        id: p.id,
        title: p.goal,
        kind: completions.find((c) => c.goalId === p.id && c.date === iso)
          ?.kind,
      }))
      .filter((g) => g.kind !== "moved");
    const doneCount = goals.filter((g) => g.kind && finished(g.kind)).length;
    const status: DayStatus =
      goals.length > 0 && doneCount === goals.length
        ? "done"
        : doneCount > 0
          ? "partial"
          : d.getTime() === t.getTime()
            ? "today"
            : d < t && goals.length > 0
              ? "missed"
              : "upcoming";
    return { label, iso, date: d.getDate(), status, goals, doneCount };
  });
}

export type WeekDay = ReturnType<typeof thisWeek>[number];

// "15 min/day" -> 15, "1hr+/day" -> 60, "45 min/day" -> 45.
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
  const done = completions
    .filter((c) => c.goalId === plan.id)
    .reduce(
      (sum, c) =>
        sum +
        (c.kind === "done"
          ? perDay
          : c.kind === "short"
            ? Math.min(SHORT_VERSION_MINUTES, perDay)
            : 0),
      0,
    );
  // Time you'd have put in by `date`, counting from the day the plan was made.
  const targetBy = (date: Date) =>
    Math.max(0, daysBetween(plan.createdAt, date) + 1) * perDay;
  // Start at 0, then one milestone per step. Each is at least one session more than
  // the one before, so steps with out-of-order dates, or dates on or before the day
  // the goal was made, still make a rising track instead of repeating a value.
  // Ongoing habits' steps repeat with no due dates, so their milestones are spread over
  // 12 weeks from the day the goal was made.
  const values = [0];
  for (const [i, step] of plan.steps.entries()) {
    const due =
      parseISODate(step.dueDate) ??
      plan.deadline ??
      addDays(plan.createdAt, Math.round((84 * (i + 1)) / plan.steps.length));
    values.push(Math.max(values[values.length - 1] + perDay, targetBy(due)));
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

// Every finished step (done or short version), newest first and grouped by day, with the
// step that was being worked on that day (the first step not yet due). Check-ins for
// deleted goals and moved steps are left out.
export function doneHistory(plans: Plan[], completions: Completion[]) {
  const byId = new Map(plans.map((p) => [p.id, p]));
  const days = new Map<
    string,
    {
      plan: Plan;
      step: Plan["steps"][number] | undefined;
      kind: CheckInKind;
    }[]
  >();
  const sorted = completions
    .filter((c) => finished(c.kind))
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const c of sorted) {
    const plan = byId.get(c.goalId);
    if (!plan) continue;
    // The step completed that day if there is one (a full check-off completes it, even
    // a late one); otherwise the step that was due next. An ongoing habit's steps repeat
    // and only remember the last day they were done, so older days show just the goal.
    const step =
      plan.steps.find((s) => s.completedOn === c.date) ??
      (plan.deadline
        ? (plan.steps.find((s) => s.dueDate >= c.date) ?? plan.steps.at(-1))
        : undefined);
    days.set(c.date, [
      ...(days.get(c.date) ?? []),
      { plan, step, kind: c.kind },
    ]);
  }
  return [...days].map(([date, items]) => ({ date, items }));
}

// The last 7 days for one goal, ending today, with how each went ("done", "short", ...).
// Today only counts once something is checked off, so an unfinished today isn't "missed".
// Used by the weekly review's recap and its AI prompt.
export function pastWeek(plan: Plan, completions: Completion[]) {
  const today = startOfDay(new Date());
  return [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = addDays(today, -n);
    const iso = toISODate(d);
    const kind = completions.find(
      (c) => c.goalId === plan.id && c.date === iso,
    )?.kind;
    return {
      iso,
      label: n === 0 ? "Today" : DAY_LABELS[(d.getDay() + 6) % 7],
      isToday: n === 0,
      active: activeOn(plan, d) && (n > 0 || (!!kind && finished(kind))),
      kind,
    };
  });
}

// How many days you checked in (fully or the 5-minute version) while each step was the
// one to do. A check-in counts toward the first step due on or after its date, the same
// step Today showed that day. After the last due date, an ongoing goal keeps counting
// toward its last step. Returns step id -> count; steps with none are left out.
export function checkInsByStep(plan: Plan, completions: Completion[]) {
  const steps = plan.steps
    .filter((s) => parseISODate(s.dueDate))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const counts = new Map<string, number>();
  for (const c of completions) {
    if (c.goalId !== plan.id || !finished(c.kind)) continue;
    const step =
      steps.find((s) => s.dueDate >= c.date) ??
      (plan.deadline ? undefined : steps.at(-1));
    if (step) counts.set(step.id, (counts.get(step.id) ?? 0) + 1);
  }
  return counts;
}

// An ongoing habit has no last step to reach, so it's tracked a month at a time, counting
// from the day the goal was made (made Nov 14: month 1 is Nov 14 – Dec 13). Returns how
// many months have been completed, and how many days of the current month the habit was
// done (fully or the 5-minute version) out of the month's days.
export function habitMonth(
  plan: Plan,
  completions: Completion[],
  today = new Date(),
) {
  const start = startOfDay(plan.createdAt);
  const t = startOfDay(today);
  let monthsDone = 0;
  while (addMonths(start, monthsDone + 1) <= t) monthsDone++;
  const from = addMonths(start, monthsDone);
  const to = addMonths(start, monthsDone + 1);
  const [fromISO, toISO] = [toISODate(from), toISODate(to)];
  const daysDone = new Set(
    completions
      .filter(
        (c) =>
          c.goalId === plan.id &&
          finished(c.kind) &&
          c.date >= fromISO &&
          c.date < toISO,
      )
      .map((c) => c.date),
  ).size;
  return { monthsDone, daysDone, days: daysBetween(from, to) };
}

// The Goals tab's progress bar for a goal, with the text beside it and (for an ongoing
// habit) a note under it.
// - A goal with a deadline: steps complete out of the total. Only steps the person marked
//   complete count, whether they finished them on time or caught up after the due date,
//   so every goal can still reach 100%.
// - An ongoing habit: days done this month out of the month's days, plus how many months
//   have been completed.
export function goalProgress(
  plan: Plan,
  completions: Completion[],
  today = new Date(),
): { label: string; percent: number; note?: string } {
  if (plan.deadline) {
    const done = plan.steps.filter((s) => s.completedOn).length;
    const total = plan.steps.length;
    return {
      label: `${done} of ${total} steps complete`,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }
  const { monthsDone, daysDone, days } = habitMonth(plan, completions, today);
  return {
    label: `Month ${monthsDone + 1} · ${daysDone} of ${days} days`,
    percent: Math.round((daysDone / days) * 100),
    note:
      monthsDone === 0
        ? "First month in progress"
        : `${monthsDone} month${monthsDone === 1 ? "" : "s"} completed`,
  };
}
