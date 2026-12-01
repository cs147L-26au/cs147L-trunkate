// Step 2 of the weekly review: asks the LLM to adjust each saved goal's plan given this
// week's check-offs and what got in the way (step 1), then shows one suggestion per goal.
// "Review changes" opens the revised steps (before → after); "Keep my plan" leaves it as is.
// "Finish review" ends the review.
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BouncingDots } from "../../components/LoadingScreen";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import StepIndicator from "../../components/StepIndicator";
import { useCompletions } from "../../data/completionStore";
import { getPlan, useSavedPlans } from "../../data/planStore";
import {
  revisePlan,
  reviewSession,
  type GoalRevision,
} from "../../lib/revisePlan";
import { announce } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";

export default function ReviewStepTwo() {
  const plans = useSavedPlans();
  const completions = useCompletions();
  const [results, setResults] = useState<GoalRevision[]>(reviewSession.results);
  const loading = results.length === 0 && plans.length > 0;

  // Tell screen readers when the suggestions arrive (the loading text is replaced).
  useEffect(() => {
    if (!loading && results.length > 0 && results.every((r) => r.revision || r.error))
      announce("Suggestions ready");
  }, [loading, results]);

  const store = (next: GoalRevision[]) => {
    reviewSession.results = next;
    setResults(next);
  };

  // Asks for one goal's suggestion; a failure is kept so it can be retried.
  const ask = useCallback(
    async (goalId: string): Promise<GoalRevision> => {
      const plan = getPlan(goalId);
      if (!plan) return { goalId, error: "This goal no longer exists." };
      try {
        return {
          goalId,
          revision: await revisePlan(plan, completions, reviewSession.input),
        };
      } catch (e) {
        return {
          goalId,
          error: e instanceof Error ? e.message : "Something went wrong.",
        };
      }
    },
    [completions],
  );

  // First visit: ask about every goal at once.
  useEffect(() => {
    if (reviewSession.results.length > 0) return;
    let cancelled = false;
    Promise.all(plans.map((p) => ask(p.id))).then((next) => {
      if (!cancelled) store(next);
    });
    return () => {
      cancelled = true;
    };
    // Only once per review; plans/ask changing mid-review shouldn't re-ask.
  }, []);

  // Coming back from "See changes" picks up whether that plan was applied.
  useFocusEffect(
    useCallback(() => {
      if (reviewSession.results.length) setResults([...reviewSession.results]);
    }, []),
  );

  const retry = async (goalId: string) => {
    store(results.map((r) => (r.goalId === goalId ? { goalId } : r)));
    const fresh = await ask(goalId);
    store(reviewSession.results.map((r) => (r.goalId === goalId ? fresh : r)));
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Weekly review" />
      <ScrollView contentContainerStyle={styles.content}>
        <StepIndicator step={2} total={2} />

        {loading ? (
          <View style={styles.loading}>
            <Mascot size={110} />
            <Text style={styles.loadingTitle} accessibilityRole="header">
              Looking over your week…
            </Text>
            <BouncingDots />
          </View>
        ) : (
          results.map((r) => (
            <SuggestionCard
              key={r.goalId}
              result={r}
              title={getPlan(r.goalId)?.goal ?? "Goal"}
              onRetry={() => retry(r.goalId)}
              onKeep={() =>
                store(
                  results.map((x) =>
                    x.goalId === r.goalId ? { ...x, kept: true } : x,
                  ),
                )
              }
            />
          ))
        )}
      </ScrollView>

      {!loading && (
        <ScreenFooter
          title="Finish review"
          onPress={() => router.push("/review/done")}
        />
      )}
    </View>
  );
}

function SuggestionCard({
  result,
  title,
  onRetry,
  onKeep,
}: {
  result: GoalRevision;
  title: string;
  onRetry: () => void;
  onKeep: () => void;
}) {
  const { revision, error, applied, kept } = result;
  const pending = !revision && !error;

  return (
    <View style={styles.suggestion}>
      <Mascot size={40} />
      <View style={styles.body}>
        <Text style={styles.goal} accessibilityRole="header">
          {title}
        </Text>
        {pending ? (
          <BouncingDots />
        ) : error ? (
          <>
            <Text style={styles.text}>{error}</Text>
            <Action
              label="Try again"
              a11yLabel={`Try again for ${title}`}
              onPress={onRetry}
            />
          </>
        ) : (
          <>
            <Text style={styles.text}>{revision!.summary}</Text>
            {applied ? (
              <Text style={styles.applied} accessibilityLabel="Plan updated">
              ✓ Plan updated
            </Text>
            ) : kept ? (
              <Text style={styles.kept}>Keeping your current plan</Text>
            ) : revision!.changed ? (
              <View style={styles.buttons}>
                <PrimaryButton
                  title="Review changes"
                  accessibilityHint={`Shows the suggested steps for ${title}`}
                  onPress={() =>
                    router.push({
                      pathname: "/review/updated-plan",
                      params: { goalId: result.goalId },
                    })
                  }
                />
                <View style={styles.keep}>
                  <Action
                    label="Keep my plan"
                    a11yLabel={`Keep my plan for ${title}`}
                    onPress={onKeep}
                  />
                </View>
              </View>
            ) : (
              <Text style={styles.applied} accessibilityLabel="You’re on track">
              ✓ You’re on track
            </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function Action({
  label,
  a11yLabel,
  onPress,
}: {
  label: string;
  a11yLabel?: string; // when the label needs the goal's name to make sense alone
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
    >
      <Text style={styles.action}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  loading: { alignItems: "center", paddingTop: 48 },
  loadingTitle: {
    fontSize: 22,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 24,
  },
  suggestion: {
    flexDirection: "row",
    gap: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
  },
  body: { flex: 1, gap: 10 },
  goal: { fontSize: 18, fontWeight: weight.semibold, color: colors.heading },
  text: {
    fontWeight: weight.regular,
    fontSize: 17,
    lineHeight: 24,
    color: colors.heading,
  },
  action: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.primary,
    marginTop: 4,
  },
  buttons: { gap: 12, marginTop: 4 },
  keep: { alignItems: "center" },
  kept: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.muted,
    marginTop: 4,
  },
  applied: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.green,
    marginTop: 4,
  },
});
