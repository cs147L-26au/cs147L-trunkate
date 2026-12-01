// The revised steps for one goal from the weekly review. Changed steps show the old
// title/date struck through above the new one; new steps are marked. Tap the pencil to
// tweak a suggested step before accepting. "Use this plan" saves; "Keep my plan" goes back.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pencil } from "../../components/Icons";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import StepEditModal from "../../components/StepEditModal";
import { getPlan, repeats, updateSteps } from "../../data/planStore";
import { formatShortDate, parseISODate } from "../../lib/dates";
import { reviewSession, stepChanged } from "../../lib/revisePlan";
import { showToast } from "../../lib/toast";
import { colors, radius, weight } from "../../theme";

const dueText = (iso: string) => {
  const d = parseISODate(iso);
  return d ? `Due ${formatShortDate(d)}` : "";
};

export default function UpdatedPlan() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const plan = getPlan(goalId);
  const result = reviewSession.results.find((r) => r.goalId === goalId);
  const [steps, setSteps] = useState(result?.revision?.steps ?? []);
  const [editing, setEditing] = useState<string | null>(null);

  if (!plan || !result?.revision) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Updated plan" />
        <Text style={styles.missing}>
          This suggestion is no longer available.
        </Text>
      </View>
    );
  }

  const before = new Map(plan.steps.map((s) => [s.id, s]));
  const kept = new Set(steps.map((s) => s.id));
  const removedSteps = plan.steps.filter((s) => !kept.has(s.id));
  const editingStep = steps.find((s) => s.id === editing) ?? null;
  // An ongoing habit's tasks repeat, with no due dates to show.
  const habit = repeats(plan);
  const dueChanged = (old: { dueDate: string }, step: { dueDate: string }) =>
    !habit && old.dueDate !== step.dueDate;

  const apply = () => {
    updateSteps(goalId, steps);
    result.applied = true;
    result.revision = { ...result.revision!, steps };
    showToast("Plan updated");
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Updated plan" subtitle={plan.goal} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          style={styles.intro}
          accessibilityLabel="Here’s what would change. Changed steps say what they were before."
        >
          Here’s what would change. Old values are crossed out.
        </Text>
        <View style={styles.list}>
          {steps.map((step, i) => {
            const old = before.get(step.id);
            const isNew = !old;
            const changed = !!old && stepChanged(old, step);
            // Screen readers can't see crossed-out text, so the row says what was there.
            const was = changed
              ? [
                  old.title !== step.title && old.title,
                  old.detail !== step.detail && old.detail,
                  dueChanged(old, step) && dueText(old.dueDate),
                ].filter(Boolean)
              : [];
            const label = [
              isNew ? "New step" : changed ? "Changed step" : `Step ${i + 1}`,
              step.title,
              step.detail,
              !habit && dueText(step.dueDate),
              was.length > 0 && `Was: ${was.join(". ")}`,
            ]
              .filter(Boolean)
              .join(". ");
            return (
              <View
                key={step.id}
                style={[
                  styles.row,
                  i === 0 && styles.first,
                  i === steps.length - 1 && styles.last,
                  (isNew || changed) && styles.highlight,
                ]}
              >
                <View style={styles.text} accessible accessibilityLabel={label}>
                  {(isNew || changed) && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {isNew ? "New" : "Changed"}
                      </Text>
                    </View>
                  )}
                  {changed && old.title !== step.title && (
                    <Text style={styles.old}>{old.title}</Text>
                  )}
                  <Text style={styles.title}>{step.title}</Text>
                  {changed && old.detail !== step.detail && (
                    <Text style={[styles.old, styles.oldDetail]}>
                      {old.detail}
                    </Text>
                  )}
                  <Text style={styles.detail}>{step.detail}</Text>
                  {!habit && (
                    <View style={styles.dueRow}>
                      {changed && dueChanged(old, step) && (
                        <Text style={[styles.old, styles.oldDue]}>
                          {dueText(old.dueDate)}
                        </Text>
                      )}
                      {changed && dueChanged(old, step) && (
                        <Text style={styles.arrow}>→</Text>
                      )}
                      <Text style={styles.due}>{dueText(step.dueDate)}</Text>
                    </View>
                  )}
                </View>
                <Pressable
                  onPress={() => setEditing(step.id)}
                  hitSlop={8}
                  style={styles.edit}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit "${step.title}"`}
                >
                  <Pencil color={colors.muted} size={18} />
                </Pressable>
              </View>
            );
          })}
        </View>
        {removedSteps.length > 0 && (
          <View
            style={styles.removed}
            accessible
            accessibilityLabel={`Removed: ${removedSteps.map((s) => s.title).join(", ")}`}
          >
            <Text style={styles.removedLabel}>Removed</Text>
            {removedSteps.map((s) => (
              <Text key={s.id} style={styles.old}>
                {s.title}
              </Text>
            ))}
          </View>
        )}
        <Pressable
          onPress={() => {
            result.kept = true;
            router.back();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityHint="Goes back without changing your plan"
          style={styles.keep}
        >
          <Text style={styles.keepText}>Keep my plan</Text>
        </Pressable>
      </ScrollView>
      <ScreenFooter title="Use this plan" onPress={apply} />

      <StepEditModal
        visible={editingStep !== null}
        step={editingStep}
        repeats={habit}
        onSave={(draft) => {
          setSteps(
            steps.map((s) => (s.id === editing ? { ...s, ...draft } : s)),
          );
          setEditing(null);
        }}
        onDelete={() => {
          setSteps(steps.filter((s) => s.id !== editing));
          setEditing(null);
        }}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 32 },
  missing: {
    fontSize: 17,
    fontWeight: weight.regular,
    color: colors.muted,
    textAlign: "center",
    marginTop: 40,
  },
  intro: { fontSize: 15, fontWeight: weight.regular, color: colors.muted },
  list: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  highlight: { backgroundColor: "#F3F0FD" },
  text: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: weight.semibold, color: colors.text },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  old: {
    fontSize: 15,
    fontWeight: weight.regular,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  oldDetail: { fontSize: 14 },
  oldDue: { fontSize: 14 },
  dueRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  arrow: { fontSize: 14, color: colors.muted },
  due: { fontSize: 14, fontWeight: weight.semibold, color: colors.primary },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.lavender,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: weight.semibold,
    color: colors.heading,
  },
  edit: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  removed: { gap: 6 },
  removedLabel: {
    fontSize: 15,
    fontWeight: weight.semibold,
    color: colors.muted,
  },
  keep: { alignSelf: "center" },
  keepText: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
});
