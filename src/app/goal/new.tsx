// "New goal" form, opened from the + button on Home.
// "Break it down" is enabled once the goal, deadline and time/savings amount are filled in.
// It opens the loading screen, which asks Claude for a plan and then shows it.
import { router } from "expo-router";
import { useState } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Chip from "../../components/Chip";
import DatePickerModal from "../../components/DatePickerModal";
import { CalendarIcon } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import { colors, radius, weight } from "../../theme";

const GOAL_TYPES = ["General", "Saving"] as const;
type GoalType = (typeof GOAL_TYPES)[number];

// The commitment question changes with the goal type: time for General, money for Saving.
const COMMITMENT: Record<GoalType, { question: string; options: string[] }> = {
  General: {
    question: "How much can you give it?",
    options: ["5 min/day", "15 min/day", "30 min/day", "1hr+/day"],
  },
  Saving: {
    question: "How much can you save?",
    options: ["$10/week", "$25/week", "$50/week", "$100+/week"],
  },
};

export default function NewGoal() {
  const insets = useSafeAreaInsets();
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [goalType, setGoalType] = useState<GoalType>("General");
  const [commitment, setCommitment] = useState<string | null>(null);

  const ready =
    goal.trim().length > 0 && deadline != null && commitment != null;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="New goal" plain />

      {/* The keyboard covers the footer instead of pushing "Break it down" up. */}
      <View style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>What’s your goal?</Text>

          <View>
            <Text style={styles.label}>Goal</Text>
            <TextInput
              style={[styles.field, styles.goalInput]}
              value={goal}
              onChangeText={setGoal}
              placeholder="e.g. Run a half marathon"
              placeholderTextColor={colors.muted}
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.hint}>
              Be specific. What does ‘done’ look like?
            </Text>
          </View>

          <View>
            <Text style={styles.label}>Deadline</Text>
            <Pressable
              style={[styles.field, styles.dateField]}
              onPress={() => {
                Keyboard.dismiss();
                setPickerOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Select a deadline"
            >
              <Text
                style={[styles.dateText, !deadline && { color: colors.muted }]}
              >
                {deadline
                  ? deadline.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Select a date"}
              </Text>
              <CalendarIcon size={24} />
            </Pressable>
          </View>

          <View>
            <Text style={styles.smallLabel}>Goal type</Text>
            <View style={styles.chips}>
              {GOAL_TYPES.map((type) => (
                <Chip
                  key={type}
                  label={type}
                  filled
                  selected={goalType === type}
                  onPress={() => {
                    if (type !== goalType) setCommitment(null);
                    setGoalType(type);
                  }}
                />
              ))}
            </View>
          </View>

          <View>
            <Text style={styles.subtitle}>{COMMITMENT[goalType].question}</Text>
            <View style={styles.chips}>
              {COMMITMENT[goalType].options.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  filled
                  selected={commitment === option}
                  onPress={() => setCommitment(option)}
                />
              ))}
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <PrimaryButton
            title="Break it down"
            disabled={!ready}
            onPress={() =>
              deadline &&
              commitment &&
              router.push({
                pathname: "/goal/loading",
                params: {
                  goal,
                  deadline: deadline.toISOString(),
                  goalType,
                  commitment,
                },
              })
            }
          />
        </View>
      </View>

      <DatePickerModal
        visible={pickerOpen}
        value={deadline}
        onSelect={(date) => {
          setDeadline(date);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 26 },
  title: { fontSize: 28, fontWeight: weight.bold, color: colors.heading },
  label: {
    fontSize: 17,
    fontWeight: weight.medium,
    color: colors.text,
    marginBottom: 12,
  },
  smallLabel: {
    fontWeight: weight.light,
    fontSize: 14,
    color: colors.muted,
    marginBottom: 12,
    marginTop: -4,
  },
  subtitle: {
    fontSize: 22,
    fontWeight: weight.bold,
    color: colors.heading,
    marginBottom: 18,
  },
  hint: {
    fontWeight: weight.light,
    fontSize: 14,
    color: colors.muted,
    marginTop: 10,
  },
  field: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 18,
  },
  goalInput: {
    fontWeight: weight.light,
    minHeight: 100,
    paddingTop: 16,
    paddingBottom: 16,
    fontSize: 18,
    color: colors.text,
  },
  dateField: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: { fontWeight: weight.light, fontSize: 18, color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
