import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Mascot from "../../components/Mascot";
import GoalCard from "../../components/upcoming/GoalCard";
import NextStepCard from "../../components/upcoming/NextStepCard";
import { goals, nextSteps } from "../../data/mockData";
import { colors } from "../../theme";

export default function UpcomingScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Text style={styles.title}>Upcoming</Text>

      <View style={styles.empty}>
        <Mascot size={64} />
        <Text style={styles.emptyText}>Nothing due today. Enjoy the break!</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Your goals</Text>
        {goals.map((goal) => (
          <GoalCard key={goal.id} {...goal} />
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Next up</Text>
        {nextSteps.map((step, i) => (
          <NextStepCard
            key={step.id}
            number={i + 1}
            title={step.title}
            detail={step.detail}
            onEdit={() =>
              router.push({
                pathname: "/plan/[goalId]",
                params: { goalId: step.goalId, step: step.id },
              })
            }
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 24 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, textAlign: "center" },
  empty: { alignItems: "center", gap: 12, marginTop: 8 },
  emptyText: { fontSize: 17, color: colors.text, textAlign: "center" },
  section: { gap: 14 },
  sectionLabel: { fontSize: 15, fontWeight: "500", color: colors.muted },
});
