import { Pressable, StyleSheet, Text, View } from "react-native";
import { hidden } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Check, Pencil } from "../Icons";

type Props = {
  number: number;
  title: string;
  detail: string;
  due?: string;
  weeks?: string; // "Weeks 2–4", shown small above the title
  // Set when the step is complete (e.g. "Done today", "Completed"): the step is crossed
  // out, its number becomes a green check, and this note shows in green.
  completedNote?: string;
  checkIns?: string; // e.g. "Checked in 3 times", shown under the detail
  // false keeps the title readable while still showing the green check and note, for a
  // step done today that carries on tomorrow. Defaults to true when completedNote is set.
  crossedOut?: boolean;
  // Set when the step is past its due date and not complete (e.g. "Overdue · was due
  // 2 Dec"), shown in red. The step can still be marked complete.
  overdueNote?: string;
  // Shows "Mark complete" (or "Mark not complete" once completedNote is set).
  onToggleComplete?: () => void;
  onEdit?: () => void;
};

export default function NextStepCard({
  number,
  title,
  detail,
  due,
  weeks,
  completedNote,
  checkIns,
  crossedOut,
  overdueNote,
  onToggleComplete,
  onEdit,
}: Props) {
  const complete = !!completedNote;
  const crossed = complete && crossedOut !== false;
  // The card's text read as one item; "Mark complete" and the pencil stay separate buttons.
  const label = [
    `Step ${number}${complete ? ", complete" : ""}: ${title}`,
    detail,
    weeks,
    complete ? completedNote : overdueNote,
    checkIns,
    due,
  ]
    .filter(Boolean)
    .join(". ");
  return (
    <Card style={styles.card}>
      <View style={[styles.number, complete && styles.numberDone]} {...hidden}>
        {complete ? (
          <Check size={14} />
        ) : (
          <Text style={styles.numberText}>{number}</Text>
        )}
      </View>

      <View style={styles.text}>
        <View accessible accessibilityLabel={label} style={styles.textGroup}>
          {weeks ? <Text style={styles.weeks}>{weeks}</Text> : null}
          <Text style={[styles.title, crossed && styles.crossed]}>{title}</Text>
          <Text style={[styles.detail, crossed && styles.crossed]}>{detail}</Text>
          {complete ? <Text style={styles.doneNote}>{completedNote}</Text> : null}
          {!complete && overdueNote ? (
            <Text style={styles.overdueNote}>{overdueNote}</Text>
          ) : null}
          {checkIns ? <Text style={styles.checkIns}>{checkIns}</Text> : null}
          {due ? <Text style={styles.due}>{due}</Text> : null}
        </View>
        {onToggleComplete ? (
          <Pressable
            onPress={onToggleComplete}
            hitSlop={8}
            style={[styles.toggle, complete && styles.toggleUndo]}
            accessibilityRole="button"
            accessibilityLabel={
              complete
                ? `Mark "${title}" not complete`
                : `Mark "${title}" complete`
            }
          >
            {!complete && <Check size={12} color={colors.primary} />}
            <Text style={[styles.toggleText, complete && styles.toggleUndoText]}>
              {complete ? "Mark not complete" : "Mark complete"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        onPress={onEdit}
        hitSlop={8}
        style={styles.edit}
        accessibilityRole="button"
        accessibilityLabel={`Edit "${title}"`}
      >
        <Pencil color={colors.muted} size={18} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 18,
    gap: 14,
  },
  number: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  numberDone: { backgroundColor: colors.green },
  crossed: { color: colors.muted, textDecorationLine: "line-through" },
  checkIns: { fontSize: 14, fontWeight: weight.medium, color: colors.muted },
  doneNote: { fontSize: 14, fontWeight: weight.medium, color: colors.green },
  overdueNote: { fontSize: 14, fontWeight: weight.semibold, color: colors.danger },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  toggleUndo: { backgroundColor: "transparent", paddingHorizontal: 0 },
  toggleText: { fontSize: 14, fontWeight: weight.semibold, color: colors.primary },
  toggleUndoText: { color: colors.muted },
  numberText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.heading,
  },
  text: { flex: 1, gap: 4, paddingTop: 3 },
  textGroup: { gap: 4 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  detail: {
    fontWeight: weight.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
  },
  due: {
    fontSize: 13,
    fontWeight: weight.medium,
    color: colors.primary,
    marginTop: 2,
  },
  weeks: {
    fontSize: 13,
    fontWeight: weight.semibold,
    color: colors.primary,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  edit: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
