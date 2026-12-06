// "Today's tasks" checklist on the Today tab: one row per goal with the step to do today.
// Tap a row to check it off, which also marks the step complete on Goals; tap again to
// undo both. "⋯" offers a 5-minute version (counts for the streak but leaves the step
// open) or moving the step to tomorrow (doesn't count, doesn't break it).
// A step past its due date shows as overdue.
// Screen readers hear each row as one checkbox with everything on it, and can reach the
// 5-minute version and "Move to tomorrow" as actions on the row (swipe up/down on iOS)
// as well as from the ⋯ button.
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CheckInKind } from "../../data/completionStore";
import { SHORT_VERSION_MINUTES } from "../../lib/progress";
import { hidden } from "../../lib/a11y";
import { showDialog } from "../../lib/dialog";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { ArrowRight, Check } from "../Icons";

export type ChecklistItem = {
  key: string;
  title: string; // the step
  detail?: string;
  goal: string;
  duration: string; // "30 min"
  checkIn?: CheckInKind;
  overdue?: string; // "Overdue · was due 2 Dec" when the step is past its due date
  onToggle: () => void;
  onShort: () => void;
  onMove: () => void;
};

const finished = (k?: CheckInKind) => k === "done" || k === "short";

export default function TodayChecklist({ items }: { items: ChecklistItem[] }) {
  const doneCount = items.filter((i) => finished(i.checkIn)).length;
  const settled = items.filter((i) => i.checkIn).length;
  const allDone = settled === items.length;

  return (
    <Card style={styles.card}>
      <Text
        style={[styles.count, allDone && styles.countDone]}
        accessibilityRole="progressbar"
        accessibilityLabel={
          allDone
            ? `All set for today! ${doneCount} of ${items.length} done`
            : `${doneCount} of ${items.length} done today`
        }
        accessibilityValue={{ min: 0, max: items.length, now: doneCount }}
      >
        {allDone
          ? "All set for today!"
          : `${doneCount} of ${items.length} done`}
      </Text>
      <View style={styles.track} {...hidden}>
        <View
          style={[
            styles.fill,
            { width: `${(doneCount / items.length) * 100}%` },
          ]}
        />
      </View>

      {items.map((item, i) => (
        <Row key={item.key} item={item} divider={i > 0} />
      ))}
    </Card>
  );
}

function Row({ item, divider }: { item: ChecklistItem; divider: boolean }) {
  const { checkIn } = item;
  const options = () =>
    showDialog(item.title, "Short on time today? That’s okay.", [
      {
        text: `I did a ${SHORT_VERSION_MINUTES}-minute version`,
        onPress: item.onShort,
      },
      { text: "Move to tomorrow", onPress: item.onMove },
      { text: "Cancel", style: "cancel" },
    ]);

  // Everything the row shows, read in one go.
  const status =
    checkIn === "done"
      ? "Done"
      : checkIn === "short"
        ? `Did a ${SHORT_VERSION_MINUTES}-minute version. Still counts`
        : checkIn === "moved"
          ? "Moved to tomorrow"
          : undefined;
  const label = [
    item.title,
    status ?? item.detail,
    item.overdue,
    `${item.goal}, ${item.duration}`,
  ]
    .filter(Boolean)
    .join(". ");
  const actions = checkIn
    ? []
    : [
        { name: "short", label: `I did a ${SHORT_VERSION_MINUTES}-minute version` },
        { name: "move", label: "Move to tomorrow" },
      ];

  return (
    <View style={[styles.row, divider && styles.divider]}>
      <Pressable
        onPress={item.onToggle}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.7 }]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: finished(checkIn) }}
        accessibilityLabel={label}
        accessibilityHint={
          checkIn ? "Double tap to undo" : "Double tap to check off"
        }
        accessibilityActions={actions}
        onAccessibilityAction={(e) =>
          e.nativeEvent.actionName === "short" ? item.onShort() : item.onMove()
        }
      >
        <View
          style={[
            styles.circle,
            checkIn === "done" && styles.circleDone,
            checkIn === "short" && styles.circleShort,
            checkIn === "moved" && styles.circleMoved,
          ]}
        >
          {checkIn === "done" && <Check size={14} />}
          {checkIn === "short" && <Text style={styles.short}>½</Text>}
          {checkIn === "moved" && <ArrowRight color={colors.gold} size={12} />}
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, checkIn && styles.titleSettled]}>
            {item.title}
          </Text>
          {checkIn === "short" ? (
            <Text style={styles.note}>
              Did a {SHORT_VERSION_MINUTES}-minute version. Still counts!
            </Text>
          ) : checkIn === "moved" ? (
            <Text style={[styles.note, { color: colors.gold }]}>
              Moved to tomorrow. Your streak is safe.
            </Text>
          ) : item.detail && !checkIn ? (
            <Text style={styles.detail}>{item.detail}</Text>
          ) : null}
          {item.overdue ? (
            <Text style={styles.overdue}>{item.overdue}</Text>
          ) : null}
          <Text style={styles.meta}>
            {item.goal} · {item.duration}
          </Text>
        </View>
      </Pressable>
      {!checkIn && (
        <Pressable
          onPress={options}
          hitSlop={10}
          style={styles.more}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${item.title}`}
        >
          <Text style={styles.moreText}>⋯</Text>
        </Pressable>
      )}
    </View>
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
  row: { flexDirection: "row", alignItems: "flex-start" },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  main: { flex: 1, flexDirection: "row", gap: 14, paddingVertical: 14 },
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
  circleShort: { backgroundColor: colors.greenSoft, borderColor: colors.green },
  circleMoved: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  // Android adds space above text for accents, which pushes "½" off-center; trim it.
  short: {
    fontSize: 14,
    lineHeight: 16,
    fontWeight: weight.bold,
    color: colors.green,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  text: { flex: 1, gap: 3 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  titleSettled: { color: colors.muted, textDecorationLine: "line-through" },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  note: { fontSize: 14, fontWeight: weight.medium, color: colors.green },
  overdue: { fontSize: 14, fontWeight: weight.semibold, color: colors.danger },
  meta: { fontSize: 14, fontWeight: weight.medium, color: colors.primary },
  more: {
    width: 36,
    height: 36,
    marginTop: 10,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: weight.bold,
    color: colors.muted,
  },
});
