// Makes room for the keyboard on Android. On iOS the scroll views do this themselves with
// automaticallyAdjustKeyboardInsets, but Android ignores that prop and, since the app is
// drawn edge to edge, doesn't shrink the screen for the keyboard either. Wrap a screen's
// ScrollView (not its fixed footer) so the field being typed in stays above the keyboard.
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";

export default function AndroidKeyboardSpace({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      enabled={Platform.OS === "android"}
    >
      {children}
    </KeyboardAvoidingView>
  );
}
