// Step 1 of the weekly review: a recap of the past 7 days for each goal, then "How did
// this week go?" (good and bad options) and optional notes. Step 2 sends this to the AI.
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Card from "../../components/Card";
import Chip from "../../components/Chip";
import { formStyles } from "../../components/GoalFields";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import StepIndicator from "../../components/StepIndicator";
import TrunkSays from "../../components/TrunkSays";
import { useCompletions } from "../../data/completionStore";
import { useSavedPlans } from "../../data/planStore";
import { pastWeek } from "../../lib/progress";
import { useSettings } from "../../data/settingsStore";
import { reviewedThisWeek, reviewSession } from "../../lib/revisePlan";
import { colors, radius, weight } from "../../theme";
import AndroidKeyboardSpace from "../../components/AndroidKeyboardSpace";

const GOOD = ["Went well", "Ahead of plan"];
const HARD = ["Busy", "Tired", "Too hard", "Weather", "Forgot", "Other"];

// One day of the recap in words, for screen readers.
const dayWord = (d: { active: boolean; kind?: string; isToday: boolean }) =>
  d.kind === "done"
    ? "done"
    : d.kind === "short"
      ? "5-minute version"
      : d.kind === "moved"
        ? "moved"
        : !d.active
          ? d.isToday
            ? "not yet"
            : "no step"
          : "missed";

export default function ReviewStepOne() {
  const plans = useSavedPlans();
  const completions = useCompletions();
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  // Reviewing again this week is fine; Trunk just mentions it.
  const reviewedOn = reviewedThisWeek(useSettings().lastReviewed);

  const toggle = (reason: string) =>
    setSelected((prev) =>
      prev.includes(reason)
        ? prev.filter((r) => r !== reason)
        : [...prev, reason],
    );

  const weeks = plans.map((plan) => {
    // A day whose step was moved to the next day counts as an empty day.
    const days = pastWeek(plan, completions).map((d) => ({
      ...d,
      active: d.active && d.kind !== "moved",
    }));
    const active = days.filter((d) => d.active);
    const done = active.filter(
      (d) => d.kind === "done" || d.kind === "short",
    ).length;
    return { plan, days, done, active: active.length };
  });
  const totalDone = weeks.reduce((n, w) => n + w.done, 0);
  const totalActive = weeks.reduce((n, w) => n + w.active, 0);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Weekly review" />

      <AndroidKeyboardSpace>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <StepIndicator step={1} total={2} />

          <TrunkSays
            message={
              reviewedOn
                ? `You already reviewed this week${reviewedOn === "today" ? " today" : ` on ${reviewedOn}`}. Want another look? I’ll tune your plan from where it is now.`
                : totalActive === 0
                ? "Let’s look at your week together."
                : totalDone / totalActive >= 0.7
                  ? `What a week! You did ${totalDone} of ${totalActive} goal-days. Let’s look back.`
                  : totalDone > 0
                    ? `You showed up ${totalDone} of ${totalActive} goal-days. Every one counts. Let’s look back.`
                    : "A quiet week happens. Let’s see what got in the way and make next week easier."
            }
          />

          <Text style={formStyles.label} accessibilityRole="header">
            Your last 7 days
          </Text>
          <Card style={styles.recap}>
            {weeks.map(({ plan, days, done, active }, i) => (
              <View
                key={plan.id}
                style={[styles.recapRow, i > 0 && styles.divider]}
                // Read as one line: the goal, the count, then each day in words.
                accessible
                accessibilityLabel={`${plan.goal}: ${done} of ${active} days. ${days
                  .map((d) => `${d.isToday ? "Today" : d.label} ${dayWord(d)}`)
                  .join(", ")}`}
              >
                <View style={styles.recapHead}>
                  <Text style={styles.recapGoal} numberOfLines={1}>
                    {plan.goal}
                  </Text>
                  <Text style={styles.recapCount}>
                    {done} of {active} days
                  </Text>
                </View>
                <View style={styles.dots}>
                  {days.map((d) => (
                    <View key={d.iso} style={styles.dotCol}>
                      <View
                        style={[
                          styles.dot,
                          !d.active && styles.dotOff,
                          d.kind === "done" && styles.dotDone,
                          d.kind === "short" && styles.dotShort,
                        ]}
                      />
                      <Text
                        style={[styles.dotLabel, d.isToday && styles.dotToday]}
                      >
                        {d.isToday ? "Today" : d.label.charAt(0)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </Card>

          <Text style={styles.question} accessibilityRole="header">
            How did this week go?
          </Text>
          <Text style={[formStyles.hint, { marginTop: -8 }]}>
            Pick any that fit.
          </Text>
          <View style={styles.chips}>
            {[...GOOD, ...HARD].map((reason) => (
              <Chip
                key={reason}
                label={reason}
                selected={selected.includes(reason)}
                onPress={() => toggle(reason)}
              />
            ))}
          </View>

          <View>
            <Text style={formStyles.label} accessibilityRole="header">
              Anything else?
            </Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional, e.g. I have exams next week"
              accessibilityLabel="Anything else about your week? Optional"
              placeholderTextColor={colors.muted}
              multiline
              textAlignVertical="top"
            />
          </View>
        </ScrollView>
      </AndroidKeyboardSpace>

      <ScreenFooter
        title="Next"
        onPress={() => {
          reviewSession.input = { reasons: selected, notes };
          reviewSession.results = [];
          router.push("/review/step-2");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 32 },
  question: { fontSize: 24, fontWeight: weight.bold, color: colors.heading },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  recap: { paddingVertical: 6, marginTop: -8 },
  recapRow: { paddingVertical: 14, gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  recapHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  recapGoal: {
    flex: 1,
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.text,
  },
  recapCount: { fontSize: 14, fontWeight: weight.medium, color: colors.muted },
  dots: { flexDirection: "row", justifyContent: "space-between" },
  dotCol: { alignItems: "center", gap: 4 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  dotOff: { borderColor: colors.border },
  dotDone: { backgroundColor: colors.green, borderColor: colors.green },
  dotShort: { backgroundColor: colors.greenSoft, borderColor: colors.green },
  dotLabel: { fontSize: 12, fontWeight: weight.medium, color: colors.muted },
  dotToday: { color: colors.heading, fontWeight: weight.semibold },
  input: {
    fontWeight: weight.regular,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 110,
    padding: 16,
    paddingTop: 16,
    fontSize: 17,
    color: colors.text,
  },
});
