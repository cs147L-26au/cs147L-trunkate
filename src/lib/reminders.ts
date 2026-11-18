// Local notifications for goal reminders. Each chosen weekday gets its own repeating
// weekly notification, so "Daily" is simply all seven days.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { formatTime, type TimeOfDay } from "../components/TimePickerModal";

// Day keys in display order (Monday first). expo-notifications numbers weekdays 1 = Sunday … 7 = Saturday.
export const WEEKDAYS = [
  { key: "M", weekday: 2 },
  { key: "T", weekday: 3 },
  { key: "W", weekday: 4 },
  { key: "Th", weekday: 5 },
  { key: "F", weekday: 6 },
  { key: "Sa", weekday: 7 },
  { key: "Su", weekday: 1 },
] as const;

export type DayKey = (typeof WEEKDAYS)[number]["key"];

const CHANNEL_ID = "reminders";

// Show reminders as banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Asks for permission if needed. Returns false if the user has turned notifications off.
export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Goal reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function cancelGoalReminders(ids: string[]) {
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

// "Every day at 6:00 AM", "M, W, F at 7:30 PM", ...
export function describeReminders(days: DayKey[], time: TimeOfDay) {
  const when =
    days.length === 7
      ? "Every day"
      : WEEKDAYS.filter((d) => days.includes(d.key))
          .map((d) => d.key)
          .join(", ");
  return `${when} at ${formatTime(time)}`;
}

const DAY_NAMES: Record<DayKey, string> = {
  M: "Mon",
  T: "Tue",
  W: "Wed",
  Th: "Thu",
  F: "Fri",
  Sa: "Sat",
  Su: "Sun",
};

// "Every day · 6:00 AM", "Mon, Wed, Thu · 6:00 AM" (for the Settings list).
export function describeSchedule(days: DayKey[], time: TimeOfDay) {
  const when =
    days.length === 7
      ? "Every day"
      : WEEKDAYS.filter((d) => days.includes(d.key))
          .map((d) => DAY_NAMES[d.key])
          .join(", ");
  return `${when} · ${formatTime(time)}`;
}

// Replaces any reminders previously scheduled for this goal. Returns the new notification ids.
export async function scheduleGoalReminders(opts: {
  goal: string;
  days: DayKey[];
  time: TimeOfDay;
  previousIds?: string[];
  silent?: boolean; // no sound, e.g. during quiet hours
}): Promise<string[]> {
  await cancelGoalReminders(opts.previousIds ?? []);

  const weekdays = WEEKDAYS.filter((d) => opts.days.includes(d.key)).map(
    (d) => d.weekday,
  );
  return Promise.all(
    weekdays.map((weekday) =>
      Notifications.scheduleNotificationAsync({
        content: {
          title: "Time for today’s step",
          body: `A little progress on “${opts.goal}” today.`,
          sound: !opts.silent,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: CHANNEL_ID,
          weekday,
          hour: opts.time.hour,
          minute: opts.time.minute,
        },
      }),
    ),
  );
}
