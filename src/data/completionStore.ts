// Daily check-offs: one per goal per day, made with the circle on Home's "Today's step".
// Kept in memory and written through to the Supabase `completions` table.
// Home's streak, week and journey are worked out from these (see lib/progress.ts).
import { useSyncExternalStore } from "react";
import { toISODate } from "../lib/dates";
import { logError, supabase } from "../lib/supabase";

export type Completion = { goalId: string; date: string }; // date is YYYY-MM-DD

let completions: Completion[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const isDone = (list: Completion[], goalId: string, date: string) =>
  list.some((c) => c.goalId === goalId && c.date === date);

// Checks or unchecks a goal for a day (today by default).
export function toggleCompletion(goalId: string, date = toISODate(new Date())) {
  if (isDone(completions, goalId, date)) {
    completions = completions.filter(
      (c) => !(c.goalId === goalId && c.date === date),
    );
    supabase
      .from("completions")
      .delete()
      .eq("goal_id", goalId)
      .eq("done_on", date)
      .then(logError("undo check-off"));
  } else {
    completions = [...completions, { goalId, date }];
    supabase
      .from("completions")
      .upsert({ goal_id: goalId, done_on: date })
      .then(logError("save check-off"));
  }
  emit();
}

export async function loadCompletions() {
  const { data, error } = await supabase
    .from("completions")
    .select("goal_id, done_on");
  if (error) throw error;
  completions = data.map((r) => ({ goalId: r.goal_id, date: r.done_on }));
  emit();
}

// Empties the in-memory list (Start over deletes the rows).
export function clearCompletions() {
  completions = [];
  emit();
}

// Every check-off. Re-renders when one is added or removed.
export function useCompletions(): Completion[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => completions,
  );
}
