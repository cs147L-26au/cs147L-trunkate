// "How Trunkate works": a short guide to the app, opened from Settings → Help.
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Card from "../../components/Card";
import ScreenHeader from "../../components/ScreenHeader";
import TrunkSays from "../../components/TrunkSays";
import { colors, weight } from "../../theme";

const TOPICS: { title: string; body: string }[] = [
  {
    title: "Goals and plans",
    body: "Tap “New goal”, say what you want to do, when you want to finish (or pick “No end date” for a habit) and how much time a day you can give it. Trunk breaks it into steps. Edit any step with the pencil, or tell Trunk what to change under “Want changes?”.",
  },
  {
    title: "Today’s tasks",
    body: "Each goal shows the step you’re working on. Tap it when you’ve put in your time today. Tap again to undo. Short on time? Tap ⋯ to log a 5-minute version or move it to tomorrow.",
  },
  {
    title: "Streaks",
    body: "Your streak counts days in a row where you finished at least one step. A 5-minute version counts. Moving a step to tomorrow doesn’t count, but it won’t break your streak either. Turn off streak in Settings.",
  },
  {
    title: "Your week",
    body: "Green days are fully done, light green days are partly done, and gold dots are missed. A step moved to tomorrow doesn’t count for that day either way. Tap a day to see each goal.",
  },
  {
    title: "Journeys",
    body: "“Time put in” adds up the minutes you’ve checked off against the time the whole plan needs. Each dot on the track is a step of your plan.",
  },
  {
    title: "Weekly review",
    body: "At the end of the week, look back on how it went. Trunk suggests changes to your upcoming steps. You see every change before it’s saved and can keep your plan as it is.",
  },
  {
    title: "Reminders",
    body: "Pick days and a time when you save a plan. To change them later: Goals → tap the goal → Reminders. Tap a reminder to check in for that goal, or choose “Remind me in 1 hour”. Quiet hours in Settings keep reminders silent at night.",
  },
];

export default function Help() {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="How Trunkate works" />
      <ScrollView contentContainerStyle={styles.content}>
        <TrunkSays message="Hi, I’m Trunk! Big goals are easier in small steps. Here’s how we’ll get there together." />
        {TOPICS.map((t) => (
          <Card key={t.title} style={styles.card}>
            <Text style={styles.title} accessibilityRole="header">
              {t.title}
            </Text>
            <Text style={styles.body}>{t.body}</Text>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  card: { gap: 6 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.heading },
  body: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: weight.regular,
    color: colors.text,
  },
});
