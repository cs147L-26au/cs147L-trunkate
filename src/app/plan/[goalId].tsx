// Placeholder for the goal planner, which hasn't been designed yet.
// The pencil buttons on the Upcoming screen already link here with the goal's id
// (and the step that was tapped), so building the planner only means replacing
// the body of this screen.
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenHeader from "../../components/ScreenHeader";
import { goals, nextSteps } from "../../data/mockData";
import { colors } from "../../theme";

export default function PlanGoal() {
  const { goalId, step } = useLocalSearchParams<{ goalId: string; step?: string }>();
  const goal = goals.find((g) => g.id === goalId);
  const editing = nextSteps.find((s) => s.id === step);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Edit plan" />

      <View style={styles.center}>
        <Mascot size={110} />
        <Text style={styles.title}>{goal ? goal.title : "Goal not found"}</Text>
        {editing && <Text style={styles.subtitle}>Editing “{editing.title}”</Text>}
        <Text style={styles.note}>The goal planner is coming soon.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 24 },
  title: { fontSize: 26, fontWeight: "800", color: colors.heading, textAlign: "center", marginTop: 12 },
  subtitle: { fontSize: 18, color: colors.text, textAlign: "center" },
  note: { fontSize: 16, color: colors.muted, textAlign: "center", marginTop: 8 },
});
