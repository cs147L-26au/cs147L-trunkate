// "Start over" in Settings: deletes the signed-in user's goals, reminder and check-off, cancels all
// scheduled notifications and puts settings back to their defaults, in Supabase too.
import * as Notifications from "expo-notifications";
import { clearCompletions } from "../data/completionStore";
import { clearPlanStore } from "../data/planStore";
import { resetSettings } from "../data/settingsStore";
import { logError, supabase } from "./supabase";

export async function startOver() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  clearPlanStore();
  clearCompletions();
  resetSettings();
  // Supabase only deletes with a filter, so match every row.
  const results = await Promise.all([
    supabase.from("plans").delete().neq("id", ""),
    supabase.from("reminders").delete().neq("goal_id", ""),
    supabase.from("completions").delete().neq("goal_id", ""),
  ]);
  results.forEach(logError("clear saved data"));
}
