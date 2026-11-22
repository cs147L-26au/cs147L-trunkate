// The round purple + in the bottom corner of the Today and Goals tabs; opens "New goal".
import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { colors, radius, shadow } from "../theme";
import { Plus } from "./Icons";

export default function AddGoalButton() {
  return (
    <Pressable
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      onPress={() => router.push("/goal/new")}
      accessibilityRole="button"
      accessibilityLabel="Add goal"
    >
      <Plus size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 20,
    bottom: 44,
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
    shadowOpacity: 0.2,
  },
});
