// "Reminders" screen, shown after saving a new goal's plan, or opened from a saved plan
// (mode=edit) to change or turn off its reminders.
// Schedules repeating local notifications on the chosen days at the chosen time.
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
import { Clock } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import TimePickerModal, {
  formatTime,
  type TimeOfDay,
} from "../../components/TimePickerModal";
import { getReminders } from "../../data/planStore";
import {
  clearGoalReminders,
  goalTitle as titleFor,
  saveGoalReminders,
} from "../../lib/reminderSync";
import { ensurePermission, WEEKDAYS, type DayKey } from "../../lib/reminders";
import { colors, radius, weight } from "../../theme";

const FREQUENCIES = ["Daily", "Weekly", "Few times a week"] as const;
type Frequency = (typeof FREQUENCIES)[number];

const ALL_DAYS = WEEKDAYS.map((d) => d.key);

// Which "How often?" chip matches days that were saved before.
const frequencyFor = (days?: DayKey[]): Frequency | null =>
  !days?.length
    ? null
    : days.length === 7
      ? "Daily"
      : days.length === 1
        ? "Weekly"
        : "Few times a week";

export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const { goalId, mode } = useLocalSearchParams<{
    goalId: string;
    mode?: "edit";
  }>();
  const editing = mode === "edit";
  // Works for saved plans and for the sample goals from mockData.
  const goalTitle = titleFor(goalId);
  const existing = getReminders(goalId);

  const [frequency, setFrequency] = useState<Frequency | null>(() =>
    frequencyFor(existing?.days),
  );
  const [days, setDays] = useState<DayKey[]>(existing?.days ?? []);
  const [time, setTime] = useState<TimeOfDay>(
    existing?.time ?? { hour: 6, minute: 0 },
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  // If daily, set every day. Weekly, set one, otherwise choose.
  const chooseFrequency = (f: Frequency) => {
    setFrequency(f);
    if (f === "Daily") setDays(ALL_DAYS);
    else if (f === "Weekly") setDays((prev) => prev.slice(0, 1));
    else if (days.length === 7) setDays([]);
  };

  const toggleDay = (day: DayKey) => {
    const on = days.includes(day);
    if (frequency === "Weekly") {
      setDays(on ? [] : [day]);
      return;
    }
    // Picking days by hand (including unticking one from Daily) means "Few times a week".
    setFrequency("Few times a week");
    setDays(
      on
        ? days.filter((d) => d !== day)
        : ALL_DAYS.filter((d) => d === day || days.includes(d)),
    );
  };

  // When editing, go back to the plan; after creating a goal, go home.
  const finish = () => (editing ? router.back() : router.dismissAll());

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
      finish();
    } catch {
      Alert.alert("Couldn’t set reminders", "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Reminders" plain />

      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.heading}>How often?</Text>
          <View style={styles.chips}>
            {FREQUENCIES.map((f) => (
              <Chip
                key={f}
                label={f}
                filled
                selected={frequency === f}
                onPress={() => chooseFrequency(f)}
              />
            ))}
          </View>
        </View>

        <View>
          <Text style={styles.heading}>Which days?</Text>
          <View style={styles.chips}>
            {WEEKDAYS.map(({ key }) => (
              <Chip
                key={key}
                label={key}
                filled
                selected={days.includes(key)}
                onPress={() => toggleDay(key)}
              />
            ))}
          </View>
        </View>

        <View>
          <Text style={styles.label}>Time</Text>
          <Pressable
            style={styles.timeField}
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Reminder time, ${formatTime(time)}`}
          >
            <Text style={styles.timeText}>{formatTime(time)}</Text>
            <Clock size={24} />
          </Pressable>
          <Text style={styles.hint}>
            We’ll keep it light. You can change this anytime.
          </Text>
        </View>

        {denied && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Notifications are turned off for this app. Turn them on in
              Settings, then try again.
            </Text>
            <Pressable
              onPress={() => Linking.openSettings()}
              hitSlop={8}
              accessibilityRole="button"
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
          onPress={turnOn}
        />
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
  heading: {
    fontSize: 22,
    fontWeight: weight.bold,
    color: colors.heading,
    marginBottom: 14,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  label: {
    fontSize: 17,
    fontWeight: weight.medium,
    color: colors.text,
    marginBottom: 12,
    marginTop: 8,
  },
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
    marginTop: 22,
  },
  notice: {
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
  },
  noticeText: {
    fontWeight: weight.light,
    fontSize: 15,
    color: colors.text,
    lineHeight: 21,
  },
  link: { fontSize: 15, fontWeight: weight.semibold, color: colors.primary },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  skip: { alignSelf: "center" },
  skipText: { fontSize: 16, fontWeight: weight.semibold, color: colors.muted },
});
