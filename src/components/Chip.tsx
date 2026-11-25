import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, weight } from "../theme";

// `filled` uses the solid purple selected style (e.g. single-choice options on New goal).
type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  filled?: boolean;
};

export default function Chip({
  label,
  selected,
  onPress,
  filled = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected && (filled ? styles.filled : styles.selected),
      ]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
    >
      <Text
        style={[
          styles.label,
          selected && (filled ? styles.filledLabel : styles.selectedLabel),
        ]}
      >
        {label}
      </Text>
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
  filled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
  filledLabel: { color: "#FFFFFF" },
  // Dark text on lavender for contrast.
  selectedLabel: { color: colors.heading },
});
