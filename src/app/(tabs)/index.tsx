import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus } from "../../components/Icons";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import JourneyCard from "../../components/home/JourneyCard";
import StreakCard from "../../components/home/StreakCard";
import TodayStepCard from "../../components/home/TodayStepCard";
import WeekCard from "../../components/home/WeekCard";
import {
  isDone,
  toggleCompletion,
  useCompletions,
} from "../../data/completionStore";
import {
  commitmentLabel,
  currentStep,
  useSavedPlans,
} from "../../data/planStore";
import { useSettings } from "../../data/settingsStore";
import { toISODate } from "../../lib/dates";
import { journey, streak, thisWeek } from "../../lib/progress";
import { colors, radius, shadow, weight } from "../../theme";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const plans = useSavedPlans();
  const completions = useCompletions();
  const { showStreaks, name } = useSettings();
  const today = toISODate(new Date());
  // Bumped each time a step is checked off, to make the elephant cheer.
  const [cheers, setCheers] = useState(0);

  // The step each saved goal is working toward, in the order goals were saved.
  // Checking one off records today as done for that goal.
  const todaySteps = plans.flatMap((plan) => {
    const step = currentStep(plan);
    return step
      ? [
          {
            key: step.id,
            title: step.title,
            detail: step.detail,
            duration: commitmentLabel(plan),
            done: isDone(completions, plan.id, today),
            onToggle: () => {
              if (!isDone(completions, plan.id, today)) setCheers((n) => n + 1);
              toggleCompletion(plan.id);
            },
          },
        ]
      : [];
  });

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16 },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.greeting} numberOfLines={1}>
            Hi {name.trim() || "there"}
          </Text>
          <Mascot size={48} cheerKey={cheers} />
        </View>

        {showStreaks && <StreakCard days={streak(completions)} />}
        <WeekCard days={thisWeek(completions, plans)} />

        {plans.length === 0 && (
          <View style={styles.empty}>
            <Mascot size={72} sparkle />
            <Text style={styles.emptyText}>
              No goals yet. Tap + to add your first one.
            </Text>
          </View>
        )}

        {plans.map((plan) => {
          const { stepsDone, ...props } = journey(plan, completions);
          return <JourneyCard key={plan.id} title={plan.goal} {...props} />;
        })}

        {todaySteps.length > 0 && (
          <View style={styles.todayList}>
            <Text style={styles.sectionLabel}>Today’s step</Text>
            {todaySteps.map(({ key, ...step }) => (
              <TodayStepCard key={key} {...step} />
            ))}
          </View>
        )}

        {plans.length > 0 && (
          <PrimaryButton
            variant="secondary"
            title="Start weekly review"
            onPress={() => router.push("/review/step-1")}
          />
        )}
      </ScrollView>

      <Pressable
        style={styles.fab}
        onPress={() => router.push("/goal/new")}
        accessibilityRole="button"
        accessibilityLabel="Add goal"
      >
        <Plus size={24} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 110, gap: 18 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  greeting: {
    flex: 1,
    fontSize: 34,
    fontWeight: weight.bold,
    color: colors.heading,
  },
  empty: { alignItems: "center", gap: 12, paddingVertical: 12 },
  emptyText: {
    fontWeight: weight.light,
    fontSize: 17,
    color: colors.text,
    textAlign: "center",
  },
  todayList: { gap: 12 },
  sectionLabel: {
    fontSize: 17,
    fontWeight: weight.regular,
    color: colors.muted,
    marginBottom: 0,
    marginTop: 4,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 44,
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
    shadowOpacity: 0.2,
  },
});
