import { StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../theme";

type Props = { step: number; total: number };

export default function StepIndicator({ step, total }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>
        Step {step} of {total}
      </Text>
      <View style={styles.dots}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={i < step ? styles.active : styles.inactive} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  label: { fontSize: 16, fontWeight: weight.medium, color: colors.muted },
  dots: { flexDirection: "row", gap: 5 },
  active: {
    width: 30,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  inactive: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
});
