// The revised steps for one goal from the weekly review, with new and changed steps
// marked. "Looks good" saves them to the plan; "Keep my old plan" goes back unchanged.
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import { getPlan, updateSteps } from "../../data/planStore";
import { formatShortDate, parseISODate } from "../../lib/dates";
import { reviewSession, stepChanged } from "../../lib/revisePlan";
import { colors, radius, weight } from "../../theme";

export default function UpdatedPlan() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const plan = getPlan(goalId);
  const result = reviewSession.results.find((r) => r.goalId === goalId);
  const steps = result?.revision?.steps;

  if (!plan || !steps) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Updated plan" />
        <Text style={styles.missing}>
          This suggestion is no longer available.
        </Text>
      </View>
    );
  }

  const before = new Map(plan.steps.map((s) => [s.id, s]));
  const removed = plan.steps.length - steps.length;
  const apply = () => {
    updateSteps(goalId, steps);
    result!.applied = true;
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Updated plan" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>{plan.goal}</Text>
        <View style={styles.list}>
          {steps.map((step, i) => {
            const old = before.get(step.id);
            const badge = !old
              ? "New"
              : stepChanged(old, step)
                ? "Changed"
                : null;
            const due = parseISODate(step.dueDate);
            return (
              <View
                key={step.id}
                style={[
                  styles.row,
                  i === 0 && styles.first,
                  i === steps.length - 1 && styles.last,
                  badge && styles.moved,
                ]}
              >
                <View style={styles.text}>
                  <Text style={styles.title}>{step.title}</Text>
                  <Text style={styles.detail}>{step.detail}</Text>
                  {due && (
                    <Text style={styles.due}>Due {formatShortDate(due)}</Text>
                  )}
                </View>
                {badge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{badge}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
        {removed > 0 && (
          <Text style={styles.note}>
            {removed} step{removed > 1 ? "s" : ""} removed.
          </Text>
        )}
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          style={styles.keep}
        >
          <Text style={styles.keepText}>Keep my old plan</Text>
        </Pressable>
      </ScrollView>
      <ScreenFooter title="Looks good" onPress={apply} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 32 },
  missing: {
    fontSize: 17,
    fontWeight: weight.regular,
    color: colors.muted,
    textAlign: "center",
    marginTop: 40,
  },
  heading: { fontSize: 22, fontWeight: weight.bold, color: colors.heading },
  list: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    borderBottomWidth: 0,
  },
  moved: { backgroundColor: colors.lavender },
  text: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: weight.semibold, color: colors.text },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  due: { fontSize: 14, fontWeight: weight.medium, color: colors.primarySoft },
  badge: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: { fontSize: 14, fontWeight: weight.medium, color: colors.primary },
  note: { fontSize: 15, fontWeight: weight.regular, color: colors.muted },
  keep: { alignSelf: "center" },
  keepText: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
});
