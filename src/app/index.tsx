import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus } from "../components/Icons";
import Mascot from "../components/Mascot";
import PrimaryButton from "../components/PrimaryButton";
import JourneyCard from "../components/home/JourneyCard";
import StreakCard from "../components/home/StreakCard";
import TabBar from "../components/home/TabBar";
import TodayStepCard from "../components/home/TodayStepCard";
import WeekCard from "../components/home/WeekCard";
import { journey, todayStep, user, week } from "../data/mockData";
import { colors, shadow } from "../theme";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Hi {user.name}</Text>
          <Mascot size={48} />
        </View>

        <StreakCard days={user.streak} />
        <WeekCard days={week} />
        <JourneyCard {...journey} />

        <View>
          <Text style={styles.sectionLabel}>Today’s step</Text>
          <TodayStepCard {...todayStep} />
        </View>

        <PrimaryButton title="Start weekly review" onPress={() => router.push("/review/step-1")} />
      </ScrollView>

      <Pressable style={styles.fab} accessibilityLabel="Add step">
        <Plus size={24} />
      </Pressable>

      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 110, gap: 18 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  greeting: { fontSize: 34, fontWeight: "800", color: colors.heading },
  sectionLabel: {
    fontSize: 17,
    fontWeight: "500",
    color: colors.muted,
    marginBottom: 12,
    marginTop: 4,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 140,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
    shadowOpacity: 0.2,
  },
});
