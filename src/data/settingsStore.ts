// App-wide preferences from the Settings tab. Read from memory, written through to the
// user's row of the Supabase `settings` table, and loaded by loadSettings() at startup.
import { useSyncExternalStore } from "react";
import { logError, supabase } from "../lib/supabase";
import type { TimeOfDay } from "../components/TimePickerModal";

export type Settings = {
  name: string; // for the Home greeting; "" shows "Hi there"
  notificationsEnabled: boolean;
  quietHours: { start: TimeOfDay; end: TimeOfDay };
  showStreaks: boolean;
  lastReviewed: string; // YYYY-MM-DD of the last finished weekly review, "" if never
};

const DEFAULTS: Settings = {
  name: "",
  notificationsEnabled: true,
  quietHours: { start: { hour: 22, minute: 0 }, end: { hour: 7, minute: 0 } },
  showStreaks: true,
  lastReviewed: "",
};
let settings = DEFAULTS;
const listeners = new Set<() => void>();

export const getSettings = () => settings;

// Puts every setting back to its default and saves that (used by Start over).
export const resetSettings = () => updateSettings(DEFAULTS);

// Back to defaults in memory only, without saving (used when signing out).
export function clearSettings() {
  settings = DEFAULTS;
  listeners.forEach((l) => l());
}

export function updateSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch };
  listeners.forEach((l) => l());
  supabase
    .from("settings")
    .upsert({
      name: settings.name,
      notifications_enabled: settings.notificationsEnabled,
      quiet_hours: settings.quietHours,
      show_streaks: settings.showStreaks,
      last_reviewed: settings.lastReviewed || null,
    })
    .then(logError("save settings"));
}

// Loads settings from Supabase. Keeps the defaults if nothing has been saved yet.
export async function loadSettings() {
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .maybeSingle();
  if (error) throw error;
  if (!data) return;
  settings = {
    name: data.name ?? "",
    notificationsEnabled: data.notifications_enabled,
    quietHours: data.quiet_hours,
    showStreaks: data.show_streaks,
    lastReviewed: data.last_reviewed ?? "",
  };
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => settings,
  );
}

// True if `time` falls inside quiet hours. Handles ranges that cross midnight (10 PM – 7 AM).
export function isQuietTime(
  time: TimeOfDay,
  { start, end }: Settings["quietHours"],
) {
  const t = time.hour * 60 + time.minute;
  const s = start.hour * 60 + start.minute;
  const e = end.hour * 60 + end.minute;
  return s <= e ? t >= s && t < e : t >= s || t < e;
}
