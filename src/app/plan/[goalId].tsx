// "Your plan": the goal's steps, each with a pencil to edit it, plus "Edit goal" for the
// name, deadline and time per day. Each step shows which weeks of the plan it covers.
// An ongoing habit's steps are a repeating routine instead: no due dates or weeks, and
// each shows when it was last done.
// "Save plan" adds the plan to Today and Goals (or updates it if it's already there).
// Shows a plan the LLM just generated or one already saved (both from planStore).
// `step` in the params opens that step's editor right away.
// "Want changes?" sends feedback in your own words to the LLM, which rewrites the steps
// and replies with what it changed.
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Card from "../../components/Card";
import { Pencil } from "../../components/Icons";
import { BouncingDots } from "../../components/LoadingScreen";
import PrimaryButton from "../../components/PrimaryButton";
import SavedBanner from "../../components/SavedBanner";
import { takePlanSaved } from "../../lib/planSaved";
import ScreenHeader from "../../components/ScreenHeader";
import StepEditModal, { type StepDraft } from "../../components/StepEditModal";
import TrunkSays from "../../components/TrunkSays";
import NextStepCard from "../../components/upcoming/NextStepCard";
import {
  commitmentLabel,
  currentStep,
  getPlan,
  isOverdue,
  isStepDone,
  keepCompleted,
  newStepId,
  overdueLabel,
  repeats,
  savePlan,
  stepOrder,
  stepWeeks,
  updateGoal,
  updateSteps,
  usePlan,
  useReminders,
} from "../../data/planStore";
import { refinePlan } from "../../lib/generatePlan";
import AndroidKeyboardSpace from "../../components/AndroidKeyboardSpace";
import { checkInsByStep } from "../../lib/progress";
import { describeReminders } from "../../lib/reminders";
import {
  formatShortDate,
  parseISODate,
  planLength,
  startOfDay,
} from "../../lib/dates";
import { checkOffStep, reopenStep } from "../../data/checkOff";
import { useCompletions } from "../../data/completionStore";
import { showToast } from "../../lib/toast";
import { announce } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";

type Step = StepDraft & { id: string; completedOn?: string };

// "Completed 2 Dec", or undefined if the step isn't complete.
const completedLabel = (completedOn?: string) => {
  if (!completedOn) return undefined;
  const d = parseISODate(completedOn);
  return d ? `Completed ${formatShortDate(d)}` : "Completed";
};

// For a habit's task: "Last done 2 Dec", or undefined if it hasn't been done yet.
const lastDoneLabel = (completedOn?: string) => {
  const d = completedOn ? parseISODate(completedOn) : null;
  return d ? `Last done ${formatShortDate(d)}` : undefined;
};

// Earliest due date first; steps without a date go last. Steps due the same day stay in
// the order they were created. YYYY-MM-DD strings sort correctly as plain strings.
const byDueDate = (steps: Step[]) =>
  [...steps].sort(
    (a, b) =>
      (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31") ||
      stepOrder(a.id) - stepOrder(b.id),
  );

export default function PlanGoal() {
  const insets = useSafeAreaInsets();
  const { goalId, step } = useLocalSearchParams<{
    goalId: string;
    step?: string;
  }>();
  const plan = usePlan(goalId);
  const steps: Step[] = plan?.steps ?? [];
  // "new" = adding a step, a step id = editing it, null = sheet closed.
  const [editing, setEditing] = useState<string | null>(step ?? null);
  // Bumped after each edit to flash the "Plan saved" banner.
  const [savedKey, setSavedKey] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Back from Edit goal after saving: flash the same banner, at the top of the plan.
  useFocusEffect(
    useCallback(() => {
      if (!takePlanSaved(goalId)) return;
      setSavedKey((k) => k + 1);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }, [goalId]),
  );
  const reminders = useReminders(goalId);
  // A new goal that hasn't been saved yet sets up reminders after "Save plan" instead.
  const isDraft = plan?.saved === false;
  // The step being worked on: the first one not marked complete.
  const completions = useCompletions();
  const current = plan ? currentStep(plan) : undefined;
  // Check-ins made while each step was the one to do.
  const stepCheckIns = plan ? checkInsByStep(plan, completions) : new Map<string, number>();
  const checkInLabel = (stepId: string, started: boolean) => {
    const n = stepCheckIns.get(stepId) ?? 0;
    if (n > 0) return `Checked in ${n} time${n === 1 ? "" : "s"}`;
    return started ? "No check-ins yet" : undefined; // nothing for steps not started yet
  };
  // Feedback for the LLM, its reply to the last round, and whether it's working.
  const [feedback, setFeedback] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [refining, setRefining] = useState(false);

  if (!plan) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Your plan" />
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
  // without adding a draft plan to Today/Goals — that still happens on "Save plan".
  const applyEdit = (next: Step[]) => {
    updateSteps(goalId, next);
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

  const revise = async () => {
    if (!feedback.trim() || refining) return;
    setRefining(true);
    setRefineError(null);
    announce("Reworking your plan");
    try {
      const result = await refinePlan(plan, steps, feedback);
      // Steps keep their ids by position; extra ones get new ids. Unchanged steps stay
      // complete.
      applyEdit(
        byDueDate(
          keepCompleted(
            steps,
            result.steps.map((s, i) => ({
              ...s,
              id: steps[i]?.id ?? newStepId(),
            })),
          ),
        ),
      );
      // Feedback like "make it Korea instead", "move the deadline to March 1" or "I only
      // have 10 minutes a day" changes the goal's name, deadline or time per day too.
      updateGoal(goalId, {
        warning: result.warning,
        ...(result.goal && { goal: result.goal }),
        ...(result.deadline && { deadline: result.deadline }),
        ...(result.commitment && { commitment: result.commitment }),
      });
      setReply(result.reply);
      announce(`Plan revised. ${result.reply}`);
      setFeedback("");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong.";
      setRefineError(message);
      announce(message);
    } finally {
      setRefining(false);
    }
  };

  // Deleting a step can be undone from the toast.
  const deleteStep = () => {
    const before = steps;
    const removed = steps.find((s) => s.id === editing);
    applyEdit(steps.filter((s) => s.id !== editing));
    showToast(`Deleted “${removed?.title ?? "step"}”`, {
      label: "Undo",
      onPress: () => updateSteps(goalId, before),
    });
  };

  const savePlanAndExit = () => {
    const isNewGoal = !getPlan(goalId)?.saved;
    savePlan(goalId, steps);
    showToast(isNewGoal ? "Plan saved. Find it in Goals." : "Plan saved");
    // A brand-new goal goes on to set up reminders; edits to an existing one just return.
    if (isNewGoal)
      router.push({ pathname: "/goal/reminders", params: { goalId } });
    else router.dismissAll();
  };

  const editGoal = () =>
    router.push({ pathname: "/goal/edit", params: { goalId } });
  const perSession = commitmentLabel(plan);
  // An ongoing habit's steps repeat, with no due dates (see repeats in planStore).
  const habit = repeats(plan);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Your plan"
        subtitle={isDraft ? "Step 2 of 3" : undefined}
      />

      <AndroidKeyboardSpace>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.intro}>
            <Text style={styles.title} accessibilityRole="header">
              {plan.goal}
            </Text>
            <Text style={styles.meta}>
              {plan.deadline
                ? `${planLength(plan.createdAt, plan.deadline)} · ends ${formatShortDate(plan.deadline)}`
                : "Ongoing habit"}{" "}
              · {plan.commitment}
            </Text>
            <Pressable
              onPress={editGoal}
              hitSlop={8}
              style={styles.editGoal}
              accessibilityRole="button"
              accessibilityLabel="Edit goal"
              accessibilityHint="Change the goal’s name, deadline or time per day"
            >
              <Pencil color={colors.primary} size={14} />
              <Text style={styles.editGoalText}>Edit goal</Text>
            </Pressable>
          </View>

          <SavedBanner showKey={savedKey} />

          {plan.warning ? (
            <TrunkSays message={plan.warning} tone="gold" size={48}>
              <Pressable
                onPress={editGoal}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.editGoalText}>Change time or deadline</Text>
              </Pressable>
            </TrunkSays>
          ) : null}

          <Card style={styles.feedback}>
            <Text style={styles.feedbackTitle} accessibilityRole="header">
              Want changes?
            </Text>
            <Text style={styles.hint}>
              Tell me in your own words and I’ll rework the steps.
            </Text>
            <TextInput
              style={styles.feedbackInput}
              value={feedback}
              onChangeText={setFeedback}
              placeholder="e.g. I can only run on weekends, and make week 1 easier"
              placeholderTextColor={colors.muted}
              multiline
              textAlignVertical="top"
              editable={!refining}
              accessibilityLabel="Feedback on your plan"
              accessibilityHint="Tell Trunk in your own words, then choose Revise plan"
            />
            {refineError && (
              <Text style={styles.error} accessibilityRole="alert">
                {refineError}
              </Text>
            )}
            {refining ? (
              <View style={styles.refining}>
                <Text style={styles.hint}>Reworking your plan</Text>
                <BouncingDots style={styles.inlineDots} />
              </View>
            ) : (
              <PrimaryButton
                variant="secondary"
                title="Revise plan"
                onPress={revise}
                disabled={!feedback.trim()}
              />
            )}
          </Card>

          {reply && <TrunkSays message={reply} size={48} cheerKey={savedKey} />}

          <Text style={styles.stepsHint}>
            {habit
              ? "These tasks repeat: do one a day and they come around again. Tap the pencil to edit any task."
              : "Tap the pencil to edit any step."}
          </Text>
          {steps.map((s, i) => {
            const due = parseISODate(s.dueDate);
            const done = isStepDone(plan, s);
            return (
              <NextStepCard
                key={s.id}
                number={i + 1}
                title={s.title}
                detail={s.detail}
                weeks={stepWeeks(plan, i)}
                checkIns={
                  habit
                    ? done
                      ? undefined
                      : lastDoneLabel(s.completedOn)
                    : checkInLabel(
                        s.id,
                        // Started: its date has come, or it's the step being worked on now.
                        s.id === current?.id ||
                          (!!due && due < startOfDay(new Date())),
                      )
                }
                completedNote={
                  habit
                    ? done
                      ? "Done today"
                      : undefined
                    : completedLabel(s.completedOn)
                }
                // A habit's task done today comes around again, so it isn't crossed out.
                crossedOut={!habit}
                overdueNote={isOverdue(plan, s) ? overdueLabel(s) : undefined}
                due={
                  habit
                    ? `Repeats · ${perSession} a session`
                    : due
                      ? `Due ${formatShortDate(due)} · ${perSession} a session`
                      : undefined
                }
                // A draft's steps can't be done yet; it isn't on Today until it's saved.
                // Completing a step checks the goal off on Today too (data/checkOff.ts).
                onToggleComplete={
                  isDraft
                    ? undefined
                    : () => {
                        if (done) reopenStep(goalId, s.id);
                        else checkOffStep(goalId, s.id);
                        announce(
                          `${s.title} marked ${done ? "not complete" : "complete"}`,
                        );
                      }
                }
                onEdit={() => setEditing(s.id)}
              />
            );
          })}

          <Pressable
            onPress={() => setEditing("new")}
            hitSlop={8}
            style={styles.add}
            accessibilityRole="button"
            accessibilityLabel={habit ? "Add task" : "Add step"}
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
                <Pencil color={colors.muted} size={18} />
              </Pressable>
            </Card>
          )}

          <View style={{ paddingBottom: insets.bottom }}>
            <PrimaryButton
              title={isDraft ? "Save plan" : "Done"}
              onPress={savePlanAndExit}
            />
          </View>
        </ScrollView>
      </AndroidKeyboardSpace>

      <StepEditModal
        visible={
          editing !== null && (editing === "new" || editingStep !== null)
        }
        step={editingStep}
        repeats={habit}
        onSave={saveStep}
        onDelete={deleteStep}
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
    fontWeight: weight.bold,
    color: colors.heading,
    marginBottom: 8,
  },
  hint: { fontWeight: weight.regular, fontSize: 15, color: colors.muted },
  meta: { fontWeight: weight.medium, fontSize: 15, color: colors.muted },
  editGoal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    alignSelf: "flex-start",
  },
  editGoalText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
  stepsHint: {
    fontWeight: weight.semibold,
    fontSize: 15,
    color: colors.muted,
    marginTop: 4,
  },
  reminders: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    marginBottom: 8,
  },
  remindersLabel: {
    fontSize: 15,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  remindersValue: {
    fontSize: 18,
    fontWeight: weight.semibold,
    color: colors.text,
  },
  remindersNone: { color: colors.muted, fontWeight: weight.medium },
  remindersEdit: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  add: { alignSelf: "center", paddingVertical: 10, marginBottom: 8 },
  reply: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    padding: 16,
  },
  replyText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: weight.regular,
    color: colors.heading,
  },
  feedback: { gap: 10 },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: weight.semibold,
    color: colors.heading,
  },
  feedbackInput: {
    fontWeight: weight.regular,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 90,
    padding: 14,
    paddingTop: 14,
    fontSize: 16,
    color: colors.text,
    marginTop: 4,
  },
  refining: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  // Dots centred on the text line; the bounce rises above it.
  inlineDots: { marginTop: 0, height: 10, alignItems: "center" },
  error: { fontSize: 15, fontWeight: weight.regular, color: colors.danger },
  addText: { fontSize: 18, fontWeight: weight.semibold, color: colors.primary },
});
