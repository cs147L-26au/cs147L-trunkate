import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Mascot from "../../components/Mascot";
import GoalCard from "../../components/upcoming/GoalCard";
import NextStepCard from "../../components/upcoming/NextStepCard";
import { useCompletions } from "../../data/completionStore";
import { currentStep, useSavedPlans } from "../../data/planStore";
import { formatShortDate, parseISODate, toISODate } from "../../lib/dates";
import { journey } from "../../lib/progress";
import { colors, weight } from "../../theme";

// Open plan by providing only goal ID, use router to move to plan page
const openPlan = (goalId: string) =>
  router.push({ pathname: "/plan/[goalId]", params: { goalId } });

// Edit plan by providing goal ID with step, use router to move to plan page
const editStep = (goalId: string, step: string) =>
  router.push({ pathname: "/plan/[goalId]", params: { goalId, step } });

export default function UpcomingScreen() {
  const insets = useSafeAreaInsets();
  const plans = useSavedPlans();
  const completions = useCompletions();
  const today = toISODate(new Date());

  // Steps from saved plans that are due today.
  const dueToday = plans.flatMap((plan) =>
    plan.steps
      .map((step, i) => ({ plan, step, number: i + 1 }))
      .filter(({ step }) => step.dueDate === today),
  );
  // The step each saved plan is working toward next.
  const upNext = plans.flatMap((plan) => {
    const step = currentStep(plan);
    return step ? [{ plan, step, number: plan.steps.indexOf(step) + 1 }] : [];
  });
  const dueLabel = (dueDate: string) => {
    const d = parseISODate(dueDate);
    return d ? `Due ${formatShortDate(d)}` : undefined;
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Text style={styles.title}>Upcoming</Text>

      {dueToday.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Due today</Text>
          {dueToday.map(({ plan, step, number }) => (
            <NextStepCard
              key={step.id}
              number={number}
              title={step.title}
              detail={step.detail}
              due={plan.goal}
              onEdit={() => editStep(plan.id, step.id)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <Mascot size={64} />
          <Text style={styles.emptyText}>
            Nothing due today. Enjoy the break!
          </Text>
        </View>
      )}

      {plans.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Your goals</Text>
          {plans.map((plan) => (
            <GoalCard
              key={plan.id}
              title={plan.goal}
              due={formatShortDate(plan.deadline)}
              stepsDone={journey(plan, completions).stepsDone}
              stepsTotal={plan.steps.length}
              onPress={() => openPlan(plan.id)}
            />
          ))}
        </View>
      )}

      {upNext.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Next up</Text>
          {upNext.map(({ plan, step, number }) => (
            <NextStepCard
              key={step.id}
              number={number}
              title={step.title}
              detail={step.detail}
              due={dueLabel(step.dueDate)}
              onEdit={() => editStep(plan.id, step.id)}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 24 },
  title: {
    fontSize: 20,
    fontWeight: weight.bold,
    color: colors.text,
    textAlign: "center",
  },
  empty: { alignItems: "center", gap: 12, marginTop: 8 },
  emptyText: {
    fontWeight: weight.light,
    fontSize: 17,
    color: colors.text,
    textAlign: "center",
  },
  section: { gap: 14 },
  sectionLabel: {
    fontSize: 15,
    fontWeight: weight.regular,
    color: colors.muted,
  },
});
