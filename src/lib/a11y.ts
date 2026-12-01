// Screen reader (VoiceOver / TalkBack) and Reduce Motion helpers shared across the app.
//
// Conventions used in the components:
// - Every tappable thing has accessibilityRole, and a label when its text alone isn't
//   clear (icon-only buttons, "⋯", the pencil).
// - Screen titles and section labels have accessibilityRole="header", so the rotor /
//   heading navigation can jump between them.
// - Decorative pieces (Trunk the mascot, icons, progress dots) are hidden with `hidden`.
//   Cards that are read as one item combine their text into a single label instead.
// - Things that change without moving focus (toasts, check-offs, loading) are announced
//   with `announce`.
import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";

// Hides a decorative view and everything inside it from screen readers.
export const hidden = {
  accessible: false,
  accessibilityElementsHidden: true, // iOS
  importantForAccessibility: "no-hide-descendants", // Android
} as const;

// Says a message out loud if a screen reader is running (does nothing otherwise).
// iOS drops an announcement made while VoiceOver is still reading the element that was
// just tapped, so it waits a moment before speaking.
export function announce(message: string) {
  if (!screenReaderOn) return;
  const speak = () => AccessibilityInfo.announceForAccessibility(message);
  if (Platform.OS === "ios") setTimeout(speak, 400);
  else speak();
}

// Whether a screen reader is on, kept up to date for code outside components (toasts
// stay up longer so there's time to reach their Undo button).
let screenReaderOn = false;
AccessibilityInfo.isScreenReaderEnabled()
  .then((on) => (screenReaderOn = on))
  .catch(() => {});
AccessibilityInfo.addEventListener("screenReaderChanged", (on) => {
  screenReaderOn = on;
});
export const isScreenReaderOn = () => screenReaderOn;

// True while the phone's Reduce Motion setting is on. Animations that move things
// around (bobbing, sliding, popping) are skipped or swapped for a plain fade.
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduce)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );
    return () => sub.remove();
  }, []);
  return reduce;
}
