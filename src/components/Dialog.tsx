// Draws the pop-up from lib/dialog.ts on Android, laid out like the iOS alert: a rounded
// card with the title and message, and rounded buttons. Two buttons sit side by side with
// Cancel on the left; three or more stack, with Cancel last. A destructive button
// ("Start over", "Sign out") is red on a light red background. A message longer than a
// line is left-aligned, as on iOS. Tapping outside the card or pressing Back works like
// Cancel. Screen readers hear it as an alert and stay inside it until it closes.
import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { closeDialog, useDialog } from "../lib/dialog";
import { colors, radius, weight } from "../theme";

export default function Dialog() {
  const dialog = useDialog();
  // Whether the message wraps onto more than one line (then it's left-aligned).
  const [long, setLong] = useState(false);
  useEffect(() => setLong(false), [dialog]);
  if (!dialog) return null;
  const cancel = dialog.buttons.find((b) => b.style === "cancel");
  const others = dialog.buttons.filter((b) => b !== cancel);
  const side = dialog.buttons.length === 2;
  // iOS order: Cancel first when side by side, last when stacked.
  const buttons = cancel ? (side ? [cancel, ...others] : [...others, cancel]) : others;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => closeDialog(cancel)}
    >
      <View style={styles.screen}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => closeDialog(cancel)}
          accessible={false}
        />
        <View
          style={styles.card}
          accessibilityRole="alert"
          accessibilityViewIsModal
        >
          <Text style={[styles.title, long && styles.left]} accessibilityRole="header">
            {dialog.title}
          </Text>
          {dialog.message ? (
            <Text
              style={[styles.message, long && styles.left]}
              onTextLayout={(e) => setLong(e.nativeEvent.lines.length > 1)}
            >
              {dialog.message}
            </Text>
          ) : null}
          <View style={[styles.buttons, side && styles.row]}>
            {buttons.map((b) => (
              <Pressable
                key={b.text}
                onPress={() => closeDialog(b)}
                accessibilityRole="button"
                // The background never changes (only the opacity when pressed): Android
                // drops rounded corners when a view's background colour changes.
                style={({ pressed }) => [
                  styles.button,
                  side && styles.half,
                  b.style === "destructive" && styles.destructive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.buttonText,
                    b.style === "cancel" && styles.cancelText,
                    b.style === "destructive" && styles.destructiveText,
                  ]}
                >
                  {b.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "rgba(28, 26, 46, 0.35)",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    padding: 20,
    paddingTop: 24,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    elevation: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: weight.semibold,
    color: colors.heading,
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
    textAlign: "center",
  },
  left: { textAlign: "left" },
  buttons: { marginTop: 20, gap: 8 },
  row: { flexDirection: "row", gap: 12 },
  half: { flex: 1 },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  pressed: { opacity: 0.6 },
  buttonText: {
    fontSize: 16,
    fontWeight: weight.medium,
    color: colors.text,
    textAlign: "center",
  },
  destructive: { backgroundColor: colors.dangerSoft },
  cancelText: { color: colors.text },
  destructiveText: { color: colors.danger },
});
