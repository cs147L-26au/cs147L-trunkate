// "Reminders" screen, shown after saving a new goal's plan, or opened from a saved plan
// (mode=edit) to change or turn off its reminders.
// Schedules repeating local notifications on the chosen days at the chosen time.
// Every day is picked to start with; untick the days you want off.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Chip from "../../components/Chip";
import { formStyles } from "../../components/GoalFields";
import TrunkSays from "../../components/TrunkSays";
import { showToast } from "../../lib/toast";
import { Clock } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import TimePickerModal, {
  formatTime,
  type TimeOfDay,
} from "../../components/TimePickerModal";
import { checkInStep, getPlan, getReminders } from "../../data/planStore";
import {
  clearGoalReminders,
  goalTitle as titleFor,
  saveGoalReminders,
} from "../../lib/reminderSync";
import {
  DAY_NAMES,
  ensurePermission,
  sendTestReminder,
  WEEKDAYS,
  type DayKey,
} from "../../lib/reminders";
import { colors, radius, weight } from "../../theme";

const ALL_DAYS = WEEKDAYS.map((d) => d.key);
// Read out in full by screen readers ("Mon" can be read as "mon").
const FULL_DAY_NAMES: Record<DayKey, string> = {
  M: "Monday",
  T: "Tuesday",
  W: "Wednesday",
  Th: "Thursday",
  F: "Friday",
  Sa: "Saturday",
  Su: "Sunday",
};

export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const { goalId, mode } = useLocalSearchParams<{
    goalId: string;
    mode?: "edit";
  }>();
  const editing = mode === "edit";
  // Works for any saved plan.
  const goalTitle = titleFor(goalId);
  const existing = getReminders(goalId);

  const [days, setDays] = useState<DayKey[]>(existing?.days ?? ALL_DAYS);
  const [time, setTime] = useState<TimeOfDay>(
    existing?.time ?? { hour: 6, minute: 0 },
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  const toggleDay = (day: DayKey) => {
    const on = days.includes(day);
    setDays(
      on
        ? days.filter((d) => d !== day)
        : ALL_DAYS.filter((d) => d === day || days.includes(d)),
    );
  };

  // When editing, go back to the plan; after creating a goal, go home.
  const finish = () => (editing ? router.back() : router.dismissAll());

  // Sends the reminder for this goal's next step right now, to see how it looks.
  // Tapping it opens the check-in.
  const plan = getPlan(goalId);
  const nextStep = plan ? checkInStep(plan) : undefined;
  const test = async () => {
    if (!plan || !nextStep) return;
    if (!(await ensurePermission())) {
      setDenied(true);
      return;
    }
    await sendTestReminder(plan.id, plan.goal, nextStep.title);
    showToast("Test reminder sent. Tap it to check in.");
  };

  const turnOff = async () => {
    await clearGoalReminders(goalId);
    finish();
  };

  const turnOn = async () => {
    if (!goalTitle) return finish();
    setBusy(true);
    try {
      if (!(await ensurePermission())) {
        setDenied(true);
        return;
      }
      await saveGoalReminders(goalId, days, time);
      showToast(
        editing ? "Reminders saved" : "All set! Your plan is on Today.",
      );
      finish();
    } catch {
      Alert.alert("Couldn’t set reminders", "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Reminders"
        subtitle={editing ? undefined : "Step 3 of 3"}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <TrunkSays
          message={
            goalTitle
              ? `When should I nudge you about “${goalTitle}”?`
              : "When should I nudge you?"
          }
        />

        <View>
          <Text style={formStyles.label} accessibilityRole="header">
            Which days?
          </Text>
          <View style={styles.chips}>
            {WEEKDAYS.map(({ key }) => (
              <Chip
                key={key}
                label={DAY_NAMES[key]}
                accessibilityLabel={FULL_DAY_NAMES[key]}
                filled
                multiple
                selected={days.includes(key)}
                onPress={() => toggleDay(key)}
              />
            ))}
          </View>
          {days.length === 0 && (
            <Text style={formStyles.hint} accessibilityLiveRegion="polite">
              Pick at least one day.
            </Text>
          )}
        </View>

        <View>
          <Text style={formStyles.label} accessibilityRole="header">
            What time?
          </Text>
          <Pressable
            style={styles.timeField}
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Reminder time, ${formatTime(time)}`}
            accessibilityHint="Opens a time picker"
          >
            <Text style={styles.timeText}>{formatTime(time)}</Text>
            <Clock size={24} />
          </Pressable>
          <Text style={styles.hint}>
            One gentle nudge on those days. You can change or turn these off
            later from the goal’s plan (Goals → tap the goal → Reminders).
          </Text>
        </View>

        {denied && (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeText}>
              Notifications are turned off for this app. Turn them on in
              Settings, then try again.
            </Text>
            <Pressable
              onPress={() => Linking.openSettings()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityHint="Opens this app’s settings on your phone"
            >
              <Text style={styles.link}>Open Settings</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        <PrimaryButton
          title={
            busy ? "Saving…" : existing ? "Save reminders" : "Turn on reminders"
          }
          disabled={days.length === 0 || busy}
          accessibilityHint={
            days.length === 0 ? "Pick at least one day first" : undefined
          }
          onPress={turnOn}
        />
        {nextStep && (
          <Pressable
            onPress={test}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityHint="Sends a reminder for this goal's next step right now"
            style={styles.skip}
          >
            <Text style={styles.testText}>Test reminder</Text>
          </Pressable>
        )}
        <Pressable
          onPress={existing ? turnOff : finish}
          hitSlop={8}
          accessibilityRole="button"
          style={styles.skip}
        >
          <Text style={styles.skipText}>
            {existing ? "Turn off reminders" : "Not now"}
          </Text>
        </Pressable>
      </View>

      <TimePickerModal
        visible={pickerOpen}
        value={time}
        onSelect={(t) => {
          setTime(t);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 28 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  timeField: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeText: { fontSize: 18, fontWeight: weight.medium, color: colors.text },
  hint: {
    fontSize: 14,
    fontWeight: weight.regular,
    color: colors.muted,
    marginTop: 14,
    lineHeight: 20,
  },
  notice: {
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
  },
  noticeText: {
    fontWeight: weight.regular,
    fontSize: 15,
    color: colors.text,
    lineHeight: 21,
  },
  link: { fontSize: 15, fontWeight: weight.semibold, color: colors.primary },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  skip: { alignSelf: "center" },
  skipText: { fontSize: 16, fontWeight: weight.semibold, color: colors.muted },
  testText: { fontSize: 16, fontWeight: weight.semibold, color: colors.primary },
});
