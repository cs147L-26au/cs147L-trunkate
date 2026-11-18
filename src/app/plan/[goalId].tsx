// "Your plan": the goal's steps, each with a pencil to edit it.
// "Save plan" adds the plan to Home and Upcoming (or updates it if it's already there).
// Shows a plan Claude just generated (from planStore) or, for the sample goals on
// Upcoming, their mock steps. `step` in the params opens that step's editor right away.
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Card from "../../components/Card";
import { Pencil } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import SavedBanner from "../../components/SavedBanner";
import ScreenHeader from "../../components/ScreenHeader";
import StepEditModal, { type StepDraft } from "../../components/StepEditModal";
import NextStepCard from "../../components/upcoming/NextStepCard";
import { goals, nextSteps } from "../../data/mockData";
import {
  getPlan,
  newStepId,
  savePlan,
  stepOrder,
  updateSteps,
  useReminders,
} from "../../data/planStore";
import { describeReminders } from "../../lib/reminders";
import { formatShortDate, parseISODate } from "../../lib/dates";
import { colors } from "../../theme";

type Step = StepDraft & { id: string };

// Earliest due date first; steps without a date go last. Steps due the same day stay in
// the order they were created. YYYY-MM-DD strings sort correctly as plain strings.
const byDueDate = (steps: Step[]) =>
  [...steps].sort(
    (a, b) =>
      (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31") ||
      stepOrder(a.id) - stepOrder(b.id),
  );

function loadPlan(goalId: string) {
  const plan = getPlan(goalId);
  if (plan)
    return {
      title: plan.goal,
      deadline: formatShortDate(plan.deadline),
      steps: plan.steps,
      stored: true,
    };

  const goal = goals.find((g) => g.id === goalId);
  if (!goal) return null;
  const steps = nextSteps
    .filter((s) => s.goalId === goalId)
    .map((s) => ({ ...s, dueDate: "" }));
  return { title: goal.title, deadline: goal.due, steps, stored: false };
}

export default function PlanGoal() {
  const insets = useSafeAreaInsets();
  const { goalId, step } = useLocalSearchParams<{
    goalId: string;
    step?: string;
  }>();
  const [initial] = useState(() => loadPlan(goalId));
  const [steps, setSteps] = useState<Step[]>(initial?.steps ?? []);
  // "new" = adding a step, a step id = editing it, null = sheet closed.
  const [editing, setEditing] = useState<string | null>(step ?? null);
  // Bumped after each edit to flash the "Plan saved" banner.
  const [savedKey, setSavedKey] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const reminders = useReminders(goalId);
  // A new goal that hasn't been saved yet sets up reminders after "Save plan" instead.
  const isDraft = getPlan(goalId)?.saved === false;

  if (!initial) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Your plan" plain />
        <Text style={[styles.hint, { textAlign: "center", marginTop: 40 }]}>
          Goal not found.
        </Text>
      </View>
    );
  }

  const editingStep =
    editing && editing !== "new"
      ? (steps.find((s) => s.id === editing) ?? null)
      : null;

  // Every edit is stored right away (so the banner is true even if you leave with Back),
  // without adding a draft plan to Home/Upcoming — that still happens on "Save plan".
  const applyEdit = (next: Step[]) => {
    setSteps(next);
    if (initial.stored) updateSteps(goalId, next);
    setEditing(null);
    setSavedKey((k) => k + 1);
    // Scroll up so the banner is in view.
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const saveStep = (draft: StepDraft) =>
    applyEdit(
      byDueDate(
        editingStep
          ? steps.map((s) => (s.id === editingStep.id ? { ...s, ...draft } : s))
          : [...steps, { ...draft, id: newStepId() }],
      ),
    );

  const savePlanAndExit = () => {
    // Sample goals from mockData aren't stored, so only real plans are saved.
    if (!initial.stored) return router.dismissAll();
    const isNewGoal = !getPlan(goalId)?.saved;
    savePlan(goalId, steps);
    // A brand-new goal goes on to set up reminders; edits to an existing one just return.
    if (isNewGoal)
      router.push({ pathname: "/goal/reminders", params: { goalId } });
    else router.dismissAll();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Your plan" plain />

      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.title}>{initial.title}</Text>
          <Text style={styles.hint}>By {initial.deadline}</Text>
          <Text style={[styles.hint, { marginTop: 14 }]}>
            Tap the pencil to edit any step.
          </Text>
        </View>

        <SavedBanner showKey={savedKey} />

        {steps.map((s, i) => {
          const due = parseISODate(s.dueDate);
          return (
            <NextStepCard
              key={s.id}
              number={i + 1}
              title={s.title}
              detail={s.detail}
              due={due ? `Due ${formatShortDate(due)}` : undefined}
              onEdit={() => setEditing(s.id)}
            />
          );
        })}

        <Pressable
          onPress={() => setEditing("new")}
          hitSlop={8}
          style={styles.add}
          accessibilityRole="button"
        >
          <Text style={styles.addText}>+ Add step</Text>
        </Pressable>

        {!isDraft && (
          <Card style={styles.reminders}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.remindersLabel}>Reminders</Text>
              <Text
                style={[
                  styles.remindersValue,
                  !reminders && styles.remindersNone,
                ]}
              >
                {reminders
                  ? describeReminders(reminders.days, reminders.time)
                  : "No reminders"}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/goal/reminders",
                  params: { goalId, mode: "edit" },
                })
              }
              hitSlop={8}
              style={styles.remindersEdit}
              accessibilityRole="button"
              accessibilityLabel={
                reminders ? "Edit reminders" : "Set up reminders"
              }
            >
              <Pencil />
            </Pressable>
          </Card>
        )}

        <View style={{ paddingBottom: insets.bottom }}>
          <PrimaryButton title="Save plan" onPress={savePlanAndExit} />
        </View>
      </ScrollView>

      <StepEditModal
        visible={
          editing !== null && (editing === "new" || editingStep !== null)
        }
        step={editingStep}
        onSave={saveStep}
        onDelete={() => applyEdit(steps.filter((s) => s.id !== editing))}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 16 },
  intro: { marginBottom: 10 },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.heading,
    marginBottom: 8,
  },
  hint: { fontSize: 15, color: colors.muted },
  reminders: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    marginBottom: 8,
  },
  remindersLabel: { fontSize: 15, fontWeight: "500", color: colors.muted },
  remindersValue: { fontSize: 18, fontWeight: "700", color: colors.text },
  remindersNone: { color: colors.muted, fontWeight: "600" },
  remindersEdit: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  add: { alignSelf: "center", paddingVertical: 10, marginBottom: 8 },
  addText: { fontSize: 18, fontWeight: "700", color: colors.primary },
});
