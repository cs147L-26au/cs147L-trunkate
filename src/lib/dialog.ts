// A pop-up with a title, a message and buttons, like Alert.alert. iPhone keeps the
// native alert; Android's native one is a plain box with all-caps text buttons, so there
// <Dialog /> (in the root layout) draws one in the app's style instead.
import { useSyncExternalStore } from "react";
import { Alert, Platform } from "react-native";

export type DialogButton = {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
};

export type DialogState = {
  title: string;
  message?: string;
  buttons: DialogButton[];
} | null;

let current: DialogState = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// With no buttons it gets a single OK, as Alert.alert does.
export function showDialog(
  title: string,
  message?: string,
  buttons: DialogButton[] = [{ text: "OK" }],
) {
  if (Platform.OS !== "android") {
    Alert.alert(title, message, buttons);
    return;
  }
  current = { title, message, buttons };
  emit();
}

// Closes the dialog, then runs the button's action (if any).
export function closeDialog(button?: DialogButton) {
  current = null;
  emit();
  button?.onPress?.();
}

export const useDialog = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
