// "Delete goal?": opened from the bin on a goal in the Goals tab. Laid out like the
// first-name screen, with Trunk in the middle. Deleting removes the goal's plan,
// reminders and check-ins for good; "Keep goal" goes back.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import { deleteGoal } from "../../data/deleteGoal";
import { getPlan } from "../../data/planStore";
import { showToast } from "../../lib/toast";
import { colors, weight } from "../../theme";

export default function DeleteGoal() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  // Read once, so the title stays put while the screen closes after deleting.
  const [plan] = useState(() => getPlan(goalId));

  const remove = () => {
    if (!plan) return router.back();
    router.back();
    deleteGoal(plan.id);
    showToast(`Deleted “${plan.goal}”`);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.mascot}>
        <Mascot size={120} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        Are you sure you want to delete this goal?
      </Text>
      {plan && <Text style={styles.goal}>“{plan.goal}”</Text>}
      <Text style={styles.subtitle}>
        Its plan, reminders and check-ins will be gone for good.
      </Text>
      <View style={styles.buttons}>
        <PrimaryButton
          title="Delete goal"
          variant="danger"
          onPress={remove}
          accessibilityHint="Deletes the goal. This can’t be undone."
        />
        <PrimaryButton
          title="Keep goal"
          variant="secondary"
          onPress={() => router.back()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "stretch",
    padding: 24,
    gap: 16,
  },
  mascot: { alignItems: "center" },
  title: {
    fontSize: 28,
    fontWeight: weight.bold,
    color: colors.heading,
    textAlign: "center",
  },
  goal: {
    fontSize: 20,
    fontWeight: weight.semibold,
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 17,
    fontWeight: weight.regular,
    color: colors.muted,
    textAlign: "center",
  },
  buttons: { gap: 12, marginTop: 8 },
});
