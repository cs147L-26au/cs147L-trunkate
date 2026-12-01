// Deleting a goal (from the Goals tab, after "Delete goal?"): cancels its reminders and
// removes its plan, reminder settings and check-ins, on the device and in Supabase.
// It can't be undone.
import { cancelGoalReminders } from "../lib/reminders";
import { logError, supabase } from "../lib/supabase";
import { removeGoalCompletions } from "./completionStore";
import { getReminders, removePlan } from "./planStore";

export async function deleteGoal(goalId: string) {
  const reminders = getReminders(goalId);
  removePlan(goalId);
  removeGoalCompletions(goalId);
  if (reminders) await cancelGoalReminders(reminders.notificationIds);
  const results = await Promise.all([
    supabase.from("reminders").delete().eq("goal_id", goalId),
    supabase.from("completions").delete().eq("goal_id", goalId),
    supabase.from("plans").delete().eq("id", goalId),
  ]);
  results.forEach(logError("delete goal"));
}
