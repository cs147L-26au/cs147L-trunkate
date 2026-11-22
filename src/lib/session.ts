// Who is signed in. An account is just a SUNET ID: it's saved on the device so the app
// stays signed in, and sent with every Supabase request (see lib/supabase.ts).
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useSyncExternalStore } from "react";
import { clearCompletions, loadCompletions } from "../data/completionStore";
import { clearPlanStore, loadPlanStore } from "../data/planStore";
import { clearSettings, loadSettings } from "../data/settingsStore";
import { syncAllReminders } from "./reminderSync";
import { setSunetId } from "./supabase";

const KEY = "sunetId";
let current: string | null = null;
// The walkthrough shows after every sign-in (not when the app reopens still signed in).
let walkthrough = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function setCurrent(id: string | null) {
  current = id;
  setSunetId(id ?? "");
  listeners.forEach((l) => l());
}

// Loads the user's plans, reminders, check-offs and settings, then reschedules reminders
// on this device. If loading fails (e.g. offline) the app still opens with the defaults.
async function loadUserData() {
  try {
    await Promise.all([loadPlanStore(), loadCompletions(), loadSettings()]);
    // Start from a clean slate so reminders for goals deleted elsewhere (another device,
    // a migration) don't keep firing, then schedule the ones that still exist.
    await Notifications.cancelAllScheduledNotificationsAsync();
    await syncAllReminders();
  } catch (e) {
    console.warn("Couldn't load saved data from Supabase:", e);
  }
}

// At startup: signs back in as the SUNET ID saved on this device, if there is one.
export async function restoreSession() {
  const id = await AsyncStorage.getItem(KEY).catch(() => null);
  if (!id) return;
  setSunetId(id);
  await loadUserData();
  setCurrent(id);
}

export async function signIn(sunetId: string) {
  const id = sunetId.trim().toLowerCase();
  setSunetId(id);
  await loadUserData();
  await AsyncStorage.setItem(KEY, id);
  walkthrough = true;
  setCurrent(id);
}

// Forgets the SUNET ID and this user's data on the device (their rows stay in Supabase).
export async function signOut() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(KEY);
  clearPlanStore();
  clearCompletions();
  clearSettings();
  setCurrent(null);
}

export const useSunetId = () => useSyncExternalStore(subscribe, () => current);

// Whether to show the walkthrough; Settings → "Show walkthrough again" turns it back on.
export const useWalkthrough = () =>
  useSyncExternalStore(subscribe, () => walkthrough);
export function setWalkthrough(show: boolean) {
  walkthrough = show;
  listeners.forEach((l) => l());
}
