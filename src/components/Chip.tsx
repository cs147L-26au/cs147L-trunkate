import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius } from "../theme";

type Props = { label: string; selected: boolean; onPress: () => void };

export default function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 2,
    borderColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.surface,
  },
  selected: {
    backgroundColor: colors.lavender,
    borderColor: colors.primary,
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
});
