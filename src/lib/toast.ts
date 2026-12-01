// A short message at the bottom of the screen, optionally with one action such as
// "Undo". Shown by <Toast /> in the root layout; disappears after a few seconds.
import { useSyncExternalStore } from "react";
import { isScreenReaderOn } from "./a11y";

export type ToastState = {
  id: number;
  message: string;
  action?: { label: string; onPress: () => void };
} | null;

let current: ToastState = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(
  message: string,
  action?: { label: string; onPress: () => void },
) {
  current = { id: nextId++, message, action };
  emit();
  clearTimeout(timer);
  // With a screen reader on, give time to hear the message and reach the action.
  const ms = action ? 5000 : 3000;
  timer = setTimeout(hideToast, isScreenReaderOn() ? ms * 2 : ms);
}

export function hideToast() {
  current = null;
  emit();
}

export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
