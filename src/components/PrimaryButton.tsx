import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius } from "../theme";

type Props = { title: string; onPress: () => void; disabled?: boolean };

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Text style={styles.label}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { backgroundColor: colors.lavenderDeep },
  label: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
});
