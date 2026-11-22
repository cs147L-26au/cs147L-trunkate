// "Trunkating your goal…" screen. Asks the model for a plan while the dots bounce,
// then replaces itself with the plan screen so Back from the plan returns to the form.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import { newStepId, saveDraft } from "../../data/planStore";
import { generatePlan, type GoalInput } from "../../lib/generatePlan";
import { colors, radius, weight } from "../../theme";

type Params = {
  goal: string;
  deadline: string;
  goalType: GoalInput["goalType"];
  commitment: string;
};

export default function GoalLoading() {
  const params = useLocalSearchParams<Params>();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const deadline = new Date(params.deadline);

    generatePlan({ ...params, deadline })
      .then((steps) => {
        if (cancelled) return;
        const plan = saveDraft({
          goal: params.goal.trim(),
          deadline,
          goalType: params.goalType,
          commitment: params.commitment,
          steps: steps.map((s) => ({ ...s, id: newStepId() })),
        });
        router.replace({
          pathname: "/plan/[goalId]",
          params: { goalId: plan.id },
        });
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setError(
            e instanceof Error
              ? e.message
              : "Something went wrong. Try again and contact us if it does not improve.",
          );
      });

    return () => {
      cancelled = true;
    };
    // Re-run only when the user taps "Try again".
  }, [attempt]);

  return (
    <View style={styles.screen}>
      <Mascot size={120} />
      {error ? (
        <>
          <Text style={styles.title}>Hmm, that didn’t work</Text>
          <Text style={styles.error}>{error}</Text>
          <View style={styles.actions}>
            <PrimaryButton
              title="Try again"
              onPress={() => setAttempt((n) => n + 1)}
            />
            <Pressable
              onPress={() => router.back()}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Edit goal</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.title}>Trunkating your goal…</Text>
          <BouncingDots />
        </>
      )}
    </View>
  );
}

function BouncingDots() {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const bounce = (v: Animated.Value) =>
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 300,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.stagger(150, dots.map(bounce)),
        Animated.delay(200),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dots]);

  return (
    <View style={styles.dots} accessibilityLabel="Loading">
      {dots.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              opacity: v.interpolate({
                inputRange: [0, 1],
                outputRange: [0.5, 1],
              }),
              transform: [
                {
                  translateY: v.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 28,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginTop: 18,
    height: 16,
    alignItems: "flex-end",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  error: {
    fontWeight: weight.light,
    fontSize: 16,
    color: colors.muted,
    textAlign: "center",
    marginTop: 10,
  },
  actions: {
    alignSelf: "stretch",
    marginTop: 28,
    gap: 18,
    alignItems: "center",
  },
  link: { fontSize: 17, fontWeight: weight.semibold, color: colors.primary },
});
