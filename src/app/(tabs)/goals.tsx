// Goals tab: your goals (tap one for its plan, steps and reminders; the bin asks to delete
// it), then a switch between "Upcoming" (what's left: overdue, due today and next up) and
// "Done" (every check-off, by day). Steps are marked complete from Upcoming or the plan
// screen.
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddGoalButton from "../../components/AddGoalButton";
import Card from "../../components/Card";
import { Check } from "../../components/Icons";
import Mascot from "../../components/Mascot";
import GoalCard from "../../components/upcoming/GoalCard";
import NextStepCard from "../../components/upcoming/NextStepCard";
import { checkOffStep } from "../../data/checkOff";
import { useCompletions } from "../../data/completionStore";
import {
  currentStep,
  isOverdue,
  overdueLabel,
  repeats,
  stepWeeks,
  useSavedPlans,
  type Plan,
  type Step,
} from "../../data/planStore";
import {
  addDays,
  formatShortDate,
  parseISODate,
  planLength,
  toISODate,
} from "../../lib/dates";
import { doneHistory, goalProgress } from "../../lib/progress";
import { showToast } from "../../lib/toast";
import { colors, radius, weight } from "../../theme";

const openPlan = (goalId: string) =>
  router.push({ pathname: "/plan/[goalId]", params: { goalId } });

const askToDelete = (goalId: string) =>
  router.push({ pathname: "/goal/delete", params: { goalId } });

const editStep = (goalId: string, step: string) =>
  router.push({ pathname: "/plan/[goalId]", params: { goalId, step } });

type ListView = "upcoming" | "done";

export default function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const plans = useSavedPlans();
  const completions = useCompletions();
  const [view, setView] = useState<ListView>("upcoming");

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={styles.title} accessibilityRole="header">Goals</Text>

        {plans.length === 0 ? (
          <View style={styles.empty}>
            <Mascot size={120} sparkle />
            <Text style={styles.emptyText}>
              No goals yet. Tap “New goal” and I’ll help you plan it.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.section}>
              {plans.map((plan) => (
                <GoalCard
                  key={plan.id}
                  title={plan.goal}
                  due={
                    plan.deadline
                      ? `${planLength(plan.createdAt, plan.deadline)} · ends ${formatShortDate(plan.deadline)}`
                      : `Ongoing · ${plan.commitment}`
                  }
                  {...goalProgress(plan, completions)}
                  onPress={() => openPlan(plan.id)}
                  onDelete={() => askToDelete(plan.id)}
                />
              ))}
            </View>

            <Segmented value={view} onChange={setView} />
            {view === "upcoming" ? <UpcomingList /> : <DoneList />}
          </>
        )}
      </ScrollView>

      <AddGoalButton />
    </View>
  );
}

// Two-way switch between Upcoming and Done.
function Segmented({
  value,
  onChange,
}: {
  value: ListView;
  onChange: (v: ListView) => void;
}) {
  const options: { key: ListView; label: string }[] = [
    { key: "upcoming", label: "Upcoming" },
    { key: "done", label: "Done" },
  ];
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = value === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[styles.segment, active && styles.segmentActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[styles.segmentText, active && styles.segmentTextActive]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Marks a step complete, with Undo in the toast. This checks the goal off on Today too
// (see data/checkOff.ts).
function completeStep(plan: Plan, step: Step) {
  const undo = checkOffStep(plan.id, step.id);
  showToast(`Completed “${step.title}”`, { label: "Undo", onPress: undo });
}

// What's left: overdue steps, steps due today and the next step for each goal. Overdue
// steps stay until they're marked complete, so you can always catch up. Goals already
// checked off on Today are done for the day, so their due-today and next-up steps drop
// off until tomorrow. An ongoing habit has no due dates: its next up is the next task in
// its routine.
function UpcomingList() {
  const plans = useSavedPlans();
  const completions = useCompletions();
  const today = toISODate(new Date());
  const checkedIn = new Set(
    completions.filter((c) => c.date === today).map((c) => c.goalId),
  );
  const numbered = (plan: Plan) =>
    plan.steps.map((step, i) => ({ plan, step, number: i + 1 }));
  const open = plans.filter((plan) => !checkedIn.has(plan.id));

  const overdue = plans.flatMap((plan) =>
    numbered(plan).filter(({ step }) => isOverdue(plan, step)),
  );
  const dueToday = open
    .filter((plan) => !repeats(plan))
    .flatMap((plan) =>
      numbered(plan).filter(
        ({ step }) => !step.completedOn && step.dueDate === today,
      ),
    );
  const upNext = open.flatMap((plan) => {
    if (repeats(plan)) {
      const step = currentStep(plan);
      return numbered(plan).filter((n) => n.step === step);
    }
    const next = numbered(plan).find(
      ({ step }) => !step.completedOn && !isOverdue(plan, step),
    );
    return next && next.step.dueDate !== today ? [next] : [];
  });
  const dueLabel = (dueDate: string) => {
    const d = parseISODate(dueDate);
    return d ? `Due ${formatShortDate(d)}` : undefined;
  };

  if (overdue.length === 0 && dueToday.length === 0 && upNext.length === 0) {
    return (
      <View style={styles.empty}>
        <Mascot size={120} />
        <Text style={styles.emptyText}>
          {checkedIn.size > 0
            ? "All done for today. Nice work!"
            : "Nothing left to do. Enjoy the break!"}
        </Text>
      </View>
    );
  }

  return (
    <>
      {overdue.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            Overdue
          </Text>
          {overdue.map(({ plan, step, number }) => (
            <NextStepCard
              key={step.id}
              number={number}
              weeks={stepWeeks(plan, number - 1)}
              title={step.title}
              detail={step.detail}
              overdueNote={overdueLabel(step)}
              due={plan.goal}
              onToggleComplete={() => completeStep(plan, step)}
              onEdit={() => editStep(plan.id, step.id)}
            />
          ))}
        </View>
      )}
      {dueToday.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            Due today
          </Text>
          {dueToday.map(({ plan, step, number }) => (
            <NextStepCard
              key={step.id}
              number={number}
              weeks={stepWeeks(plan, number - 1)}
              title={step.title}
              detail={step.detail}
              due={plan.goal}
              onToggleComplete={() => completeStep(plan, step)}
              onEdit={() => editStep(plan.id, step.id)}
            />
          ))}
        </View>
      )}
      {upNext.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            Next up
          </Text>
          {upNext.map(({ plan, step, number }) => (
            <NextStepCard
              key={step.id}
              number={number}
              weeks={stepWeeks(plan, number - 1)}
              title={step.title}
              detail={step.detail}
              due={`${plan.goal} · ${repeats(plan) ? "Repeats" : (dueLabel(step.dueDate) ?? "")}`}
              onToggleComplete={() => completeStep(plan, step)}
              onEdit={() => editStep(plan.id, step.id)}
            />
          ))}
        </View>
      )}
    </>
  );
}

// "Today", "Yesterday", or "Mon, Nov 17".
function dayLabel(iso: string) {
  const today = new Date();
  if (iso === toISODate(today)) return "Today";
  if (iso === toISODate(addDays(today, -1))) return "Yesterday";
  const d = parseISODate(iso);
  return d
    ? d.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : iso;
}

// Every check-off, newest day first.
function DoneList() {
  const plans = useSavedPlans();
  const completions = useCompletions();
  const days = doneHistory(plans, completions);
  const total = days.reduce((n, d) => n + d.items.length, 0);

  if (days.length === 0) {
    return (
      <View style={styles.empty}>
        <Mascot size={120} />
        <Text style={styles.emptyText}>
          Nothing checked off yet. Your finished steps will show up here.
        </Text>
      </View>
    );
  }

  return (
    <>
      <Text style={styles.sectionLabel} accessibilityRole="header">
        {total} check-off{total === 1 ? "" : "s"} so far
      </Text>
      {days.map(({ date, items }) => (
        <View key={date} style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            {dayLabel(date)}
          </Text>
          <Card style={styles.doneCard}>
            {items.map(({ plan, step, kind }, i) => (
              <Pressable
                key={plan.id}
                onPress={() => openPlan(plan.id)}
                style={[styles.doneRow, i > 0 && styles.doneDivider]}
                accessibilityRole="button"
                accessibilityLabel={`Done: ${step?.title ?? plan.goal}. ${plan.goal}${
                  kind === "short" ? ", 5-minute version" : ""
                }`}
                accessibilityHint="Opens the plan"
              >
                <View style={styles.doneCheck}>
                  <Check size={12} />
                </View>
                <View style={styles.doneText}>
                  <Text style={styles.doneTitle}>
                    {step?.title ?? plan.goal}
                  </Text>
                  <Text style={styles.doneGoal}>
                    {plan.goal}
                    {kind === "short" ? " · 5-min version" : ""}
                  </Text>
                </View>
              </Pressable>
            ))}
          </Card>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 120, gap: 24 },
  title: { fontSize: 34, fontWeight: weight.bold, color: colors.heading },
  empty: { alignItems: "center", gap: 12, marginTop: 8 },
  emptyText: {
    fontWeight: weight.regular,
    fontSize: 17,
    color: colors.text,
    textAlign: "center",
  },
  section: { gap: 14 },
  sectionLabel: {
    fontSize: 15,
    fontWeight: weight.semibold,
    color: colors.muted,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.border, // soft neutral track, so it doesn't compete with the cards
    borderRadius: radius.md, // a control, like buttons and the tab highlight
    padding: 4,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: radius.md - 4, // nested inside the 4px padding
  },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: {
    fontSize: 16,
    fontWeight: weight.medium,
    color: colors.muted,
  },
  segmentTextActive: { color: colors.heading, fontWeight: weight.semibold },
  doneCard: { paddingVertical: 4, paddingHorizontal: 18 },
  doneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  doneDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  doneCheck: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  doneText: { flex: 1, gap: 2 },
  doneTitle: { fontSize: 16, fontWeight: weight.semibold, color: colors.text },
  doneGoal: { fontSize: 14, fontWeight: weight.regular, color: colors.muted },
});
