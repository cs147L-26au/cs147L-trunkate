import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, weight } from "../theme";

// `filled` uses the solid purple selected style (e.g. single-choice options on New goal).
// Screen readers call a chip a radio button when only one can be picked, or a checkbox
// when several can (`multiple`, which defaults to true for unfilled chips).
type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  filled?: boolean;
  multiple?: boolean;
  accessibilityLabel?: string; // when the label is abbreviated ("Mon")
};

export default function Chip({
  label,
  selected,
  onPress,
  filled = false,
  multiple = !filled,
  accessibilityLabel,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected && (filled ? styles.filled : styles.selected),
      ]}
      accessibilityRole={multiple ? "checkbox" : "radio"}
      accessibilityState={multiple ? { checked: selected } : { selected }}
      accessibilityLabel={accessibilityLabel ?? label}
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
