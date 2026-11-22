// "Today's tasks" checklist on the Today tab: one row per goal with the step to do today.
// Tap a row to check it off (tap again to undo). The top line and bar count what's done.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Check } from "../Icons";

export type ChecklistItem = {
  key: string;
  title: string; // the step
  detail?: string;
  goal: string;
  duration: string; // "30 min"
  done: boolean;
  onToggle: () => void;
};

export default function TodayChecklist({ items }: { items: ChecklistItem[] }) {
  const doneCount = items.filter((i) => i.done).length;
  const allDone = doneCount === items.length;

  return (
    <Card style={styles.card}>
      <Text style={[styles.count, allDone && styles.countDone]}>
        {allDone
          ? "All done for today!"
          : `${doneCount} of ${items.length} done`}
      </Text>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${(doneCount / items.length) * 100}%` },
          ]}
        />
      </View>

      {items.map((item, i) => (
        <Pressable
          key={item.key}
          onPress={item.onToggle}
          style={({ pressed }) => [
            styles.row,
            i > 0 && styles.divider,
            pressed && { opacity: 0.7 },
          ]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.done }}
          accessibilityLabel={`${item.title}, ${item.goal}`}
        >
          <View style={[styles.circle, item.done && styles.circleDone]}>
            {item.done && <Check size={14} />}
          </View>
          <View style={styles.text}>
            <Text style={[styles.title, item.done && styles.titleDone]}>
              {item.title}
            </Text>
            {item.detail && !item.done ? (
              <Text style={styles.detail}>{item.detail}</Text>
            ) : null}
            <Text style={styles.meta}>
              {item.goal} · {item.duration}
            </Text>
          </View>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 18, gap: 4 },
  count: { fontSize: 15, fontWeight: weight.medium, color: colors.muted },
  countDone: { color: colors.green },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginTop: 10,
    marginBottom: 6,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.green,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  circle: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  circleDone: { backgroundColor: colors.green, borderColor: colors.green },
  text: { flex: 1, gap: 3 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  titleDone: { color: colors.muted, textDecorationLine: "line-through" },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  meta: { fontSize: 14, fontWeight: weight.medium, color: colors.primarySoft },
});
