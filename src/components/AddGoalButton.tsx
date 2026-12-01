// The purple "+ New goal" button floating in the bottom corner of the Today and Goals
// tabs; opens the New goal form. Labelled so it's clear what + adds.
import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius, shadow, weight } from "../theme";
import { Plus } from "./Icons";

export default function AddGoalButton() {
  return (
    <Pressable
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      onPress={() => router.push("/goal/new")}
      accessibilityRole="button"
      accessibilityLabel="New goal"
      accessibilityHint="Opens a form to plan a new goal"
    >
      <Plus size={20} />
      <Text style={styles.label}>New goal</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 20,
    bottom: 32,
    minHeight: 56, // grows with larger text sizes
    paddingVertical: 10,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    ...shadow,
    shadowOpacity: 0.2,
  },
  label: { fontSize: 17, fontWeight: weight.semibold, color: "#FFFFFF" },
});
