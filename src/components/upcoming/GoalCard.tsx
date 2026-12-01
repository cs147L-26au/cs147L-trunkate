import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { ChevronRight, Trash } from "../Icons";

// One goal on the Goals tab with its progress bar (see goalProgress in lib/progress.ts):
// steps complete for a goal with a deadline, or days done this month for an ongoing
// habit, with the months it has completed under the bar. The bin button asks to delete
// the goal (screen readers get it as an action on the card).
type Props = {
  title: string;
  due: string;
  label: string; // "3 of 6 steps complete", "Month 2 · 12 of 30 days"
  percent: number;
  note?: string; // "2 months completed"
  onPress?: () => void;
  onDelete?: () => void;
};

export default function GoalCard({
  title,
  due,
  label,
  percent,
  note,
  onPress,
  onDelete,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
      accessibilityRole="button"
      accessibilityLabel={[title, due, `${label}, ${percent} percent`, note]
        .filter(Boolean)
        .join(". ")}
      accessibilityHint="Opens the plan"
      accessibilityActions={
        onDelete ? [{ name: "delete", label: "Delete goal" }] : undefined
      }
      onAccessibilityAction={(e) =>
        e.nativeEvent.actionName === "delete" && onDelete?.()
      }
    >
      <Card style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.actions}>
            {onDelete && (
              <Pressable
                onPress={onDelete}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.delete,
                  pressed && { backgroundColor: colors.dangerSoft },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${title}`}
              >
                <Trash size={18} />
              </Pressable>
            )}
            {onPress && <ChevronRight size={14} />}
          </View>
        </View>
        <Text style={styles.small}>{due}</Text>

        <View style={styles.row}>
          <Text style={styles.small}>{label}</Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>

        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
        >
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>

        {note ? <Text style={styles.note}>{note}</Text> : null}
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
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  delete: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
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
  note: { fontSize: 14, fontWeight: weight.semibold, color: colors.green },
});
