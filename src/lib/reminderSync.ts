// Keeps scheduled notifications in line with each goal's reminders and the Settings tab:
// "Allow notifications" off cancels them all (the schedules are kept), and reminders that
// fall in quiet hours arrive without sound.
import { goals } from "../data/mockData";
import {
  getPlan,
  getReminders,
  getRemindedGoalIds,
  setReminders,
} from "../data/planStore";
import {
  getSettings,
  isQuietTime,
  updateSettings,
} from "../data/settingsStore";
import type { TimeOfDay } from "../components/TimePickerModal";
import {
  cancelGoalReminders,
  scheduleGoalReminders,
  type DayKey,
} from "./reminders";

export const goalTitle = (goalId: string) =>
  getPlan(goalId)?.goal ?? goals.find((g) => g.id === goalId)?.title;

async function schedule(
  goalId: string,
  days: DayKey[],
  time: TimeOfDay,
  previousIds: string[],
) {
  const { notificationsEnabled, quietHours } = getSettings();
  const title = goalTitle(goalId);
  await cancelGoalReminders(previousIds);
  const notificationIds =
    notificationsEnabled && title
      ? await scheduleGoalReminders({
          goal: title,
          days,
          time,
          silent: isQuietTime(time, quietHours),
        })
      : [];
  setReminders(goalId, { days, time, notificationIds });
}

// Re-schedules every goal's reminders from the current settings.
export async function syncAllReminders() {
  for (const goalId of getRemindedGoalIds()) {
    const r = getReminders(goalId);
    if (r) await schedule(goalId, r.days, r.time, r.notificationIds);
  }
}

// Saves one goal's schedule. Setting a reminder turns notifications back on if they were off.
export async function saveGoalReminders(
  goalId: string,
  days: DayKey[],
  time: TimeOfDay,
) {
  const wasOff = !getSettings().notificationsEnabled;
  if (wasOff) updateSettings({ notificationsEnabled: true });
  await schedule(
    goalId,
    days,
    time,
    getReminders(goalId)?.notificationIds ?? [],
  );
  if (wasOff) await syncAllReminders();
}

export async function clearGoalReminders(goalId: string) {
  const r = getReminders(goalId);
  if (r) await cancelGoalReminders(r.notificationIds);
  setReminders(goalId, undefined);
}
