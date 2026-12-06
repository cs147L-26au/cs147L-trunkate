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
// Android ignores a notification's own "no sound" and uses its channel's settings, so
// reminders in quiet hours go to a second channel with no sound or vibration.
const QUIET_CHANNEL_ID = "reminders-quiet";
const CATEGORY_ID = "goal-reminder";
export const SNOOZE_ACTION = "snooze";

// Reminders carry a "Remind me in 1 hour" button. It opens the app, which then schedules
// the follow-up (see the root layout); that's the reliable path in Expo Go.
Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
  {
    identifier: SNOOZE_ACTION,
    buttonTitle: "Remind me in 1 hour",
    options: { opensAppToForeground: true },
  },
]).catch(() => {});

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
// Permission comes first: on Android, while notifications are off the "reminders" channel
// isn't created, and setting it up then crashes inside expo-notifications.
export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  const granted =
    current.granted ||
    (current.canAskAgain &&
      (await Notifications.requestPermissionsAsync()).granted);
  if (!granted) return false;
  await setUpChannels();
  return true;
}

// Android only: the normal reminders channel and the silent one for quiet hours. Safe to
// call again (an existing channel keeps its settings). Needs permission first, see above.
async function setUpChannels() {
  if (Platform.OS !== "android") return;
  // If a channel still can't be made, reminders fall back to the default channel.
  const warn = (e: unknown) =>
    console.warn("Couldn't set up the reminders channels", e);
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Goal reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
  }).catch(warn);
  await Notifications.setNotificationChannelAsync(QUIET_CHANNEL_ID, {
    name: "Goal reminders (quiet hours)",
    description: "Reminders during quiet hours: shown without sound or vibration.",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
    enableVibrate: false,
    vibrationPattern: null,
  }).catch(warn);
}

export async function cancelGoalReminders(ids: string[]) {
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

export const DAY_NAMES: Record<DayKey, string> = {
  M: "Mon",
  T: "Tue",
  W: "Wed",
  Th: "Thu",
  F: "Fri",
  Sa: "Sat",
  Su: "Sun",
};

// "Every day at 6:00 AM", "Mon, Wed, Fri at 7:30 PM", ...
export function describeReminders(days: DayKey[], time: TimeOfDay) {
  const when =
    days.length === 7
      ? "Every day"
      : WEEKDAYS.filter((d) => days.includes(d.key))
          .map((d) => DAY_NAMES[d.key])
          .join(", ");
  return `${when} at ${formatTime(time)}`;
}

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
  goalId: string; // tapping the reminder opens this goal's plan
  previousIds?: string[];
  silent?: boolean; // no sound, e.g. during quiet hours
}): Promise<string[]> {
  await cancelGoalReminders(opts.previousIds ?? []);
  // Reminders are also rescheduled at startup, before any screen asks for permission, so
  // make sure the channels exist (only possible once notifications are allowed).
  if (Platform.OS === "android") {
    const { granted } = await Notifications.getPermissionsAsync();
    if (granted) await setUpChannels();
  }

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
          data: { goalId: opts.goalId },
          categoryIdentifier: CATEGORY_ID,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: opts.silent ? QUIET_CHANNEL_ID : CHANNEL_ID,
          weekday,
          hour: opts.time.hour,
          minute: opts.time.minute,
        },
      }),
    ),
  );
}

// One reminder an hour from now, for "Remind me in 1 hour" on a reminder.
export function snoozeReminder(content: Notifications.NotificationContent) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: content.title ?? "Time for today’s step",
      body: content.body ?? undefined,
      data: content.data,
      categoryIdentifier: CATEGORY_ID,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 60 * 60,
      channelId: CHANNEL_ID,
    },
  });
}

// A one-off nudge about a specific step. Tapping it opens the check-in for that goal.
function stepContent(goalId: string, goal: string, stepTitle: string) {
  return {
    title: "Time for today’s step",
    body: `${stepTitle} · ${goal}`,
    data: { goalId },
    categoryIdentifier: CATEGORY_ID,
  };
}

// "Test reminder" on the Reminders screen: the same notification, sent right now.
export function sendTestReminder(goalId: string, goal: string, stepTitle: string) {
  return Notifications.scheduleNotificationAsync({
    content: stepContent(goalId, goal, stepTitle),
    trigger: null, // deliver immediately
  });
}

// "Remind me later" on the check-in: one nudge about the step an hour from now.
export function remindLater(goalId: string, goal: string, stepTitle: string) {
  return Notifications.scheduleNotificationAsync({
    content: stepContent(goalId, goal, stepTitle),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 60 * 60,
      channelId: CHANNEL_ID,
    },
  });
}
