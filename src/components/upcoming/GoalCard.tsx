import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { ChevronRight } from "../Icons";

type Props = {
  title: string;
  due: string;
  stepsDone: number;
  stepsTotal: number;
  percent?: number; // overrides stepsDone / stepsTotal, e.g. to count part-done steps
  onPress?: () => void;
};

export default function GoalCard({
  title,
  due,
  stepsDone,
  stepsTotal,
  percent: percentProp,
  onPress,
}: Props) {
  const percent =
    percentProp ??
    (stepsTotal > 0 ? Math.round((stepsDone / stepsTotal) * 100) : 0);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
      accessibilityRole="button"
      accessibilityLabel={`Open plan for "${title}"`}
    >
      <Card style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.title}>{title}</Text>
          {onPress && <ChevronRight size={14} />}
        </View>
        <Text style={styles.small}>{due}</Text>

        <View style={styles.row}>
          <Text style={styles.small}>
            {stepsDone} of {stepsTotal} steps complete
          </Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>

        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
        >
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  title: {
    flexShrink: 1,
    fontSize: 20,
    fontWeight: weight.semibold,
    color: colors.text,
  },
  small: { fontWeight: weight.regular, fontSize: 14, color: colors.muted },
  percent: { fontSize: 19, fontWeight: weight.semibold, color: colors.green },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    overflow: "hidden",
  },
  fill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.green },
});
