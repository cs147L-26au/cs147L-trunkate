// A short message at the bottom of the screen, optionally with one action such as
// "Undo". Shown by <Toast /> in the root layout; disappears after a few seconds.
import { useSyncExternalStore } from "react";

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
  timer = setTimeout(hideToast, action ? 5000 : 3000);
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
