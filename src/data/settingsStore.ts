// App-wide preferences from the Settings tab. Read from memory, written through to the
// single row of the Supabase `settings` table, and loaded by loadSettings() at startup.
import { useSyncExternalStore } from "react";
import { logError, supabase } from "../lib/supabase";
import type { TimeOfDay } from "../components/TimePickerModal";

export type Settings = {
  notificationsEnabled: boolean;
  quietHours: { start: TimeOfDay; end: TimeOfDay };
  showStreaks: boolean;
};

let settings: Settings = {
  notificationsEnabled: true,
  quietHours: { start: { hour: 22, minute: 0 }, end: { hour: 7, minute: 0 } },
  showStreaks: true,
};
const listeners = new Set<() => void>();

export const getSettings = () => settings;

export function updateSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch };
  listeners.forEach((l) => l());
  supabase
    .from("settings")
    .upsert({
      id: 1,
      notifications_enabled: settings.notificationsEnabled,
      quiet_hours: settings.quietHours,
      show_streaks: settings.showStreaks,
    })
    .then(logError("save settings"));
}

// Loads settings from Supabase. Keeps the defaults if nothing has been saved yet.
export async function loadSettings() {
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return;
  settings = {
    notificationsEnabled: data.notifications_enabled,
    quietHours: data.quiet_hours,
    showStreaks: data.show_streaks,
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
