import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, weight } from "../theme";

// "secondary" is a softer lavender button, for when a screen already has a solid purple
// action (like Home's + button).
type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  accessibilityHint?: string; // what happens on tap, when the title doesn't say
};

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  variant = "primary",
  accessibilityHint,
}: Props) {
  const secondary = variant === "secondary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        disabled && (secondary ? styles.secondaryDisabled : styles.disabled),
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
    >
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 56, // grows with larger text sizes instead of clipping the label
    paddingVertical: 12,
    paddingHorizontal: 24, // keeps the label clear of the edges if the button sizes to fit
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { backgroundColor: colors.lavenderDeep },
  secondary: { backgroundColor: colors.lavender },
  secondaryDisabled: { opacity: 0.5 },
  secondaryLabel: { color: colors.heading },
  label: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: weight.semibold,
  },
});
