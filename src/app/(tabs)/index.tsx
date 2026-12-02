// Today tab: Trunk's note for the day, your streak and week, today's tasks (with a
// callout while any steps are overdue), your journeys and the weekly review. The round
// initial top-right opens My information.
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddGoalButton from "../../components/AddGoalButton";
import { ChevronRight } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import TrunkSays from "../../components/TrunkSays";
import JourneyCard from "../../components/home/JourneyCard";
import StreakCard from "../../components/home/StreakCard";
import TodayChecklist, {
  type ChecklistItem,
} from "../../components/home/TodayChecklist";
import WeekCard from "../../components/home/WeekCard";
import {
  checkInFor,
  setCheckIn,
  useCompletions,
  type CheckInKind,
} from "../../data/completionStore";
import {
  commitmentLabel,
  isOverdue,
  overdueLabel,
  useSavedPlans,
  type Step,
} from "../../data/planStore";
import {
  checkOffStep,
  todayStep,
  undoCheckOff,
} from "../../data/checkOff";
import { useSettings } from "../../data/settingsStore";
import { startOfDay, toISODate } from "../../lib/dates";
import { journey, streak, thisWeek } from "../../lib/progress";
import {
  reviewedThisWeek as reviewedDay,
  setPlanNotice,
  usePlanNotice,
} from "../../lib/revisePlan";
import { showToast } from "../../lib/toast";
import { colors, radius, weight } from "../../theme";

function timeOfDayHello() {
  const hour = new Date().getHours();
  return hour < 12
    ? "Good morning"
    : hour < 18
      ? "Good afternoon"
      : "Good evening";
}

// What Trunk says at the top, based on how the day is going.
function trunkMessage(
  name: string,
  total: number,
  done: number,
  settled: number,
) {
  const hello = timeOfDayHello();
  if (total === 0)
    return `${hello}! Nothing left for today. Want to start a new goal?`;
  if (settled === total)
    return done === total
      ? "You finished everything today. I’m so proud of you!"
      : "All set for today. Moving a step is okay, rest up!";
  if (done === 0)
    return `${hello}, ${name}! Here’s what’s on deck. One small step at a time.`;
  return `Nice work! ${done} down, ${total - done} to go.`;
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const plans = useSavedPlans();
  const completions = useCompletions();
  const { showStreaks, name, lastReviewed } = useSettings();
  const notice = usePlanNotice();
  const today = toISODate(new Date());
  const displayName = name.trim() || "there";
  // Bumped on each check-off so Trunk cheers.
  const [cheers, setCheers] = useState(0);

  // Records how today went for a goal, with an Undo toast. A full check-off also marks
  // the step complete, so Goals updates too (see data/checkOff.ts).
  const checkIn = (goalId: string, step: Step, kind: CheckInKind) => {
    let undo = () => setCheckIn(goalId, null);
    if (kind === "done") undo = checkOffStep(goalId, step.id);
    else setCheckIn(goalId, kind);
    if (kind !== "moved") setCheers((n) => n + 1);
    showToast(
      kind === "done"
        ? `Checked off “${step.title}”`
        : kind === "short"
          ? "5-minute version logged. Streak kept!"
          : "Moved to tomorrow",
      { label: "Undo", onPress: undo },
    );
  };

  // Today's checklist: the step each goal is working toward (or checked off today), in
  // the order goals were saved.
  const checklist: ChecklistItem[] = plans.flatMap((plan) => {
    const step = todayStep(plan, completions);
    if (!step) return [];
    const current = checkInFor(completions, plan.id, today)?.kind;
    return [
      {
        key: plan.id,
        title: step.title,
        detail: step.detail,
        goal: plan.goal,
        duration: commitmentLabel(plan),
        checkIn: current,
        overdue: isOverdue(plan, step) ? overdueLabel(step) : undefined,
        onToggle: () =>
          current ? undoCheckOff(plan.id) : checkIn(plan.id, step, "done"),
        onShort: () => checkIn(plan.id, step, "short"),
        onMove: () => checkIn(plan.id, step, "moved"),
      },
    ];
  });
  const done = checklist.filter(
    (i) => i.checkIn === "done" || i.checkIn === "short",
  ).length;
  const settled = checklist.filter((i) => i.checkIn).length;

  // Every overdue step across goals, not just the ones on Today's rows: catching up one
  // can leave others waiting. The callout above the checklist points to Goals for which.
  const overdueCount = plans.reduce(
    (n, plan) => n + plan.steps.filter((s) => isOverdue(plan, s)).length,
    0,
  );
  const overdueText = `${overdueCount} step${overdueCount === 1 ? "" : "s"} overdue`;

  // Weekly review: done this week (since Monday)? Then a badge with the day, and you can
  // review again. Otherwise it stands out Fri–Sun.
  const now = startOfDay(new Date());
  const reviewedOn = reviewedDay(lastReviewed, true);
  const reviewedThisWeek = !!reviewedOn;
  const endOfWeek = [0, 5, 6].includes(now.getDay());

  const showReviewCard = plans.length > 0 && !reviewedThisWeek && endOfWeek;
  // With streaks hidden, nothing sits between Trunk's daily note and the review card,
  // so two bubbles in a row read oddly. Trunk greets you in the review card instead.
  const reviewGreets = showReviewCard && !showStreaks && !notice;
  const reviewMessage =
    "It’s the end of the week. Want to look back together and tune your plan?";

  const reviewCard = showReviewCard && (
    <TrunkSays
      message={
        reviewGreets
          ? `${timeOfDayHello()}, ${displayName}! ${reviewMessage}`
          : reviewMessage
      }
      tone="white"
      size={reviewGreets ? 56 : 48}
      cheerKey={reviewGreets ? cheers : undefined}
    >
      <PrimaryButton
        title="Start weekly review"
        onPress={() => router.push("/review/step-1")}
      />
    </TrunkSays>
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <View style={styles.header}>
          {/* Read as one heading: "Hi Alex, Monday, December 1". */}
          <View
            style={{ flex: 1 }}
            accessible
            accessibilityRole="header"
            accessibilityLabel={`Hi ${displayName}, ${new Date().toLocaleDateString(
              undefined,
              { weekday: "long", month: "long", day: "numeric" },
            )}`}
          >
            <Text style={styles.date}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </Text>
            <Text style={styles.greeting} numberOfLines={1}>
              Hi {displayName}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/settings/account")}
            style={styles.avatar}
            accessibilityRole="button"
            accessibilityLabel="My information"
            accessibilityHint="Change your first name"
          >
            <Text style={styles.avatarText}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </Pressable>
        </View>

        {notice ? (
          <TrunkSays message={notice} tone="green" cheerKey={cheers}>
            <Pressable
              onPress={() => setPlanNotice(null)}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Got it</Text>
            </Pressable>
          </TrunkSays>
        ) : plans.length === 0 ? (
          <TrunkSays
            message="Hi, I’m Trunk! Tell me a big goal and I’ll break it into small steps that fit your day."
            size={72}
            cheerKey={cheers}
          >
            <PrimaryButton
              title="Start my first goal"
              onPress={() => router.push("/goal/new")}
            />
          </TrunkSays>
        ) : reviewGreets ? null : (
          <TrunkSays
            message={trunkMessage(displayName, checklist.length, done, settled)}
            tone={
              checklist.length > 0 && settled === checklist.length
                ? "green"
                : "lavender"
            }
            cheerKey={cheers}
          />
        )}

        {showStreaks && (
          <>
            <StreakCard days={streak(completions)} />
            <WeekCard days={thisWeek(completions, plans)} />
          </>
        )}

        {reviewCard}

        {checklist.length > 0 && (
          <>
            <Text style={styles.sectionLabel} accessibilityRole="header">
              Today’s tasks
            </Text>
            {overdueCount > 0 && (
              <Pressable
                onPress={() => router.navigate("/goals")}
                style={({ pressed }) => [
                  styles.overdue,
                  pressed && { opacity: 0.8 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${overdueText}. See them on Goals.`}
              >
                <View style={styles.overdueDot} />
                <Text style={styles.overdueText}>{overdueText}</Text>
                <Text style={styles.overdueLink}>See Goals</Text>
                <ChevronRight size={10} />
              </Pressable>
            )}
            <TodayChecklist items={checklist} />
          </>
        )}

        {plans.length > 0 && (
          <>
            <Text style={styles.sectionLabel} accessibilityRole="header">
              Your journeys
            </Text>
            {plans.map((plan) => {
              const { stepsDone, ...props } = journey(plan, completions);
              return (
                <JourneyCard
                  key={plan.id}
                  title={plan.goal}
                  {...props}
                  onPress={() =>
                    router.push({
                      pathname: "/plan/[goalId]",
                      params: { goalId: plan.id },
                    })
                  }
                />
              );
            })}
          </>
        )}

        {plans.length > 0 &&
          (reviewedThisWeek ? (
            <View style={styles.reviewed}>
              <Text
                style={styles.reviewedText}
                accessibilityLabel={`Reviewed this week, ${reviewedDay(lastReviewed)}`}
              >
                ✓ Reviewed this week · {reviewedOn}
              </Text>
              <Pressable
                onPress={() => router.push("/review/step-1")}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Review again"
                accessibilityHint="Starts another weekly review"
              >
                <Text style={styles.reviewAgain}>Review again</Text>
              </Pressable>
            </View>
          ) : (
            !endOfWeek && (
              <PrimaryButton
                variant="secondary"
                title="Start weekly review"
                onPress={() => router.push("/review/step-1")}
              />
            )
          ))}
      </ScrollView>

      <AddGoalButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 120, gap: 18 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  date: { fontSize: 15, fontWeight: weight.medium, color: colors.muted },
  greeting: { fontSize: 34, fontWeight: weight.bold, color: colors.heading },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 18, fontWeight: weight.bold, color: colors.primary },
  link: { fontSize: 16, fontWeight: weight.semibold, color: colors.primary },
  overdue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  overdueDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  overdueText: {
    flex: 1,
    fontSize: 15,
    fontWeight: weight.semibold,
    color: colors.heading,
  },
  overdueLink: { fontSize: 15, fontWeight: weight.semibold, color: colors.primary },
  sectionLabel: {
    fontSize: 24,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 8,
  },
  reviewed: {
    alignItems: "center",
    paddingVertical: 14,
    gap: 8,
    borderRadius: radius.md,
    backgroundColor: colors.greenSoft,
  },
  reviewedText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.green,
  },
  reviewAgain: {
    fontSize: 15,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
});
