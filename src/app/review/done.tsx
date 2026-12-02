// End of the weekly review: Trunk celebrates, the review date is saved (so Today shows
// "Reviewed this week ✓"), and if any plan changed Today shows a note about it.
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenFooter from "../../components/ScreenFooter";
import { getPlan } from "../../data/planStore";
import { getSettings, updateSettings } from "../../data/settingsStore";
import { toISODate } from "../../lib/dates";
import {
  reviewedThisWeek,
  reviewSession,
  setPlanNotice,
} from "../../lib/revisePlan";
import { colors, weight } from "../../theme";

export default function ReviewDone() {
  const updated = reviewSession.results
    .filter((r) => r.applied)
    .map((r) => getPlan(r.goalId)?.goal)
    .filter(Boolean) as string[];
  const [cheer, setCheer] = useState(0);
  // Read before this review's date is saved below: was there already one this week?
  const [again] = useState(() => !!reviewedThisWeek(getSettings().lastReviewed));

  useEffect(() => {
    updateSettings({ lastReviewed: toISODate(new Date()) });
    setPlanNotice(
      updated.length
        ? `I updated your plan for ${updated.map((g) => `“${g}”`).join(" and ")}. Today’s steps reflect the changes.`
        : null,
    );
    const t = setTimeout(() => setCheer(1), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Mascot size={140} sparkle cheerKey={cheer} />
        <Text style={styles.title} accessibilityRole="header">
          {again ? "Plan tuned again!" : "Week reviewed!"}
        </Text>
        <Text style={styles.subtitle}>
          {updated.length
            ? "Your plan is updated for next week."
            : "Your plan stays the same. Keep it up!"}
        </Text>
      </View>

      <ScreenFooter
        title="Back to Today"
        onPress={() => router.dismissTo("/")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 12,
  },
  subtitle: {
    fontWeight: weight.regular,
    fontSize: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
