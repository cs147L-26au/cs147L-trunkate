// Daily check-ins: at most one per goal per day, made from Today's checklist.
// `kind` says how the day went: "done" (the full step), "short" (a quick 5-minute
// version, which counts for the streak) or "moved" (pushed to tomorrow, which neither
// counts nor breaks the streak). Kept in memory and written through to the Supabase
// `completions` table. The streak, week and journey are worked out from these
// (see lib/progress.ts).
import { useSyncExternalStore } from "react";
import { toISODate } from "../lib/dates";
import { logError, supabase } from "../lib/supabase";

export type CheckInKind = "done" | "short" | "moved";
export type Completion = { goalId: string; date: string; kind: CheckInKind }; // date is YYYY-MM-DD

let completions: Completion[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// Every check-in right now, for code outside components (components use useCompletions).
export const getCompletions = () => completions;

// The check-in for a goal on a day, if any.
export const checkInFor = (list: Completion[], goalId: string, date: string) =>
  list.find((c) => c.goalId === goalId && c.date === date);

// True if the goal's step was finished that day (fully or the short version).
export const isDone = (list: Completion[], goalId: string, date: string) => {
  const kind = checkInFor(list, goalId, date)?.kind;
  return kind === "done" || kind === "short";
};

// Records how a day went for a goal (today by default), or clears it with null.
export function setCheckIn(
  goalId: string,
  kind: CheckInKind | null,
  date = toISODate(new Date()),
) {
  completions = completions.filter(
    (c) => !(c.goalId === goalId && c.date === date),
  );
  if (kind) {
    completions = [...completions, { goalId, date, kind }];
    supabase
      .from("completions")
      .upsert({ goal_id: goalId, done_on: date, kind })
      .then(logError("save check-in"));
  } else {
    supabase
      .from("completions")
      .delete()
      .eq("goal_id", goalId)
      .eq("done_on", date)
      .then(logError("undo check-in"));
  }
  emit();
}

// Tapping a checklist row: checks it off, or clears whatever was recorded today.
export function toggleCompletion(goalId: string, date = toISODate(new Date())) {
  setCheckIn(
    goalId,
    checkInFor(completions, goalId, date) ? null : "done",
    date,
  );
}

export async function loadCompletions() {
  const { data, error } = await supabase
    .from("completions")
    .select("goal_id, done_on, kind");
  if (error) throw error;
  completions = data.map((r) => ({
    goalId: r.goal_id,
    date: r.done_on,
    kind: r.kind ?? "done",
  }));
  emit();
}

// Removes every check-in for a deleted goal (the goal's delete removes the rows).
export function removeGoalCompletions(goalId: string) {
  completions = completions.filter((c) => c.goalId !== goalId);
  emit();
}

// Empties the in-memory list (Start over deletes the rows).
export function clearCompletions() {
  completions = [];
  emit();
}

// Every check-in. Re-renders when one is added, changed or removed.
export function useCompletions(): Completion[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => completions,
  );
}
