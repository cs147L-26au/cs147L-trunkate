// "Edit goal": change the goal's name, deadline (or no end date) and time per day.
// Changing the time per day always has the AI rework the steps to fit. Changing only
// the deadline offers a "Rework my steps to fit" switch (on by default).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GoalFields, {
  formStyles,
  missingFields,
  type GoalValues,
} from "../../components/GoalFields";
import { BouncingDots } from "../../components/LoadingScreen";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import {
  keepCompleted,
  newStepId,
  updateGoal,
  usePlan,
} from "../../data/planStore";
import { toISODate } from "../../lib/dates";
import { refinePlan } from "../../lib/generatePlan";
import { showToast } from "../../lib/toast";
import { announce, hidden } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";

export default function EditGoal() {
  const insets = useSafeAreaInsets();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const plan = usePlan(goalId);
  const [values, setValues] = useState<GoalValues>({
    goal: plan?.goal ?? "",
    deadline: plan?.deadline ?? null,
    ongoing: plan ? !plan.deadline : false,
    commitment: plan?.commitment ?? null,
  });
  const [replan, setReplan] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!plan) return null;
  const missing = missingFields(values);
  const deadline = values.ongoing ? null : values.deadline;
  const deadlineChanged =
    (deadline ? toISODate(deadline) : "") !==
    (plan.deadline ? toISODate(plan.deadline) : "");
  const timeChanged = values.commitment !== plan.commitment;
  const rework = timeChanged || (deadlineChanged && replan);
  // A habit's steps only record when they were last done. Once the goal gets a deadline
  // that would count as complete for good, so its steps start fresh instead.
  const steps =
    !plan.deadline && deadline
      ? plan.steps.map(({ completedOn: _, ...s }) => s)
      : plan.steps;

  const save = async () => {
    if (missing || !values.commitment) return;
    const changes = {
      goal: values.goal.trim(),
      deadline,
      commitment: values.commitment,
    };
    if (rework) {
      setWorking(true);
      setError(null);
      announce("Reworking your plan");
      try {
        const result = await refinePlan(
          { ...changes },
          steps,
          `I changed my goal settings to: deadline ${deadline ? toISODate(deadline) : "none (ongoing)"}, ${values.commitment}. Rework the upcoming steps to fit.`,
        );
        updateGoal(goalId, {
          ...changes,
          warning: result.warning,
          steps: keepCompleted(
            steps,
            result.steps.map((s, i) => ({
              ...s,
              id: steps[i]?.id ?? newStepId(),
            })),
          ),
        });
        showToast("Goal updated and steps reworked");
      } catch (e) {
        setWorking(false);
        const message =
          e instanceof Error ? e.message : "Something went wrong.";
        setError(message);
        announce(message);
        return;
      }
    } else {
      updateGoal(goalId, { ...changes, steps, warning: "" });
      showToast("Goal updated");
    }
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Edit goal" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <GoalFields value={values} onChange={setValues} />

        {deadlineChanged && !timeChanged && (
          <Pressable
            style={styles.replan}
            onPress={() => setReplan((r) => !r)}
            accessibilityRole="switch"
            accessibilityLabel="Rework my steps to fit"
            accessibilityHint="Trunk will adjust the steps for the new date"
            accessibilityState={{ checked: replan }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.replanTitle}>Rework my steps to fit</Text>
              <Text style={formStyles.hint}>
                Trunk will adjust the steps for the new date.
              </Text>
            </View>
            {/* The row above is the switch for screen readers; this is just its look. */}
            <Switch
              value={replan}
              onValueChange={setReplan}
              trackColor={{ true: colors.primary, false: colors.border }}
              {...hidden}
            />
          </Pressable>
        )}
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        {working ? (
          <View style={styles.working}>
            <Text style={styles.workingText}>Reworking your plan</Text>
            <BouncingDots style={styles.dots} />
          </View>
        ) : (
          <>
            {missing ? (
              <Text style={[formStyles.hint, styles.missing]}>{missing}</Text>
            ) : null}
            <PrimaryButton
              title="Save changes"
              disabled={!!missing}
              accessibilityHint={missing || undefined}
              onPress={save}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 26 },
  replan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  replanTitle: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.text,
  },
  error: { fontSize: 15, fontWeight: weight.regular, color: colors.danger },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  missing: { textAlign: "center", marginTop: 0, marginBottom: 10 },
  working: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  workingText: { fontSize: 16, fontWeight: weight.medium, color: colors.muted },
  dots: { marginTop: 0, height: 10, alignItems: "center" },
});
