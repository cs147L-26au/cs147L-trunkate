// App-wide preferences from the Settings tab. Kept in memory while the app is open;
// swap for real storage later.
import { useSyncExternalStore } from "react";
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
