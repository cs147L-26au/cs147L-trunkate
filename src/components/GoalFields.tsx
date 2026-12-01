// The goal form fields shared by New goal and Edit goal: what the goal is, a deadline or
// "No end date" (ongoing habit), and time per day from chips or "Other…" in minutes.
import { useState } from "react";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radius, weight } from "../theme";
import Chip from "./Chip";
import DatePickerModal from "./DatePickerModal";
import { CalendarIcon } from "./Icons";

export const COMMITMENT_OPTIONS = [
  "5 min/day",
  "15 min/day",
  "30 min/day",
  "1hr+/day",
];

export type GoalValues = {
  goal: string;
  deadline: Date | null;
  ongoing: boolean; // no end date
  commitment: string | null;
};

// What's still missing, for the hint under the button ("" when ready).
export function missingFields(v: GoalValues) {
  const missing = [
    !v.goal.trim() && "your goal",
    !v.ongoing && !v.deadline && "a deadline",
    !v.commitment && "time per day",
  ].filter(Boolean) as string[];
  if (missing.length === 0) return "";
  const list =
    missing.length === 1
      ? missing[0]
      : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Add ${list} to continue.`;
}

export default function GoalFields({
  value,
  onChange,
}: {
  value: GoalValues;
  onChange: (v: GoalValues) => void;
}) {
  const set = (patch: Partial<GoalValues>) => onChange({ ...value, ...patch });
  const [pickerOpen, setPickerOpen] = useState(false);
  const custom =
    value.commitment != null && !COMMITMENT_OPTIONS.includes(value.commitment);
  const [otherOpen, setOtherOpen] = useState(custom);
  const customMinutes = custom
    ? (/\d+/.exec(value.commitment ?? "")?.[0] ?? "")
    : "";

  return (
    <>
      <View>
        <Text style={styles.label} accessibilityRole="header">
          Goal
        </Text>
        <TextInput
          style={[styles.field, styles.goalInput]}
          value={value.goal}
          onChangeText={(goal) => set({ goal })}
          placeholder="e.g. Run a half marathon"
          placeholderTextColor={colors.muted}
          multiline
          textAlignVertical="top"
          accessibilityLabel="Goal"
          accessibilityHint="Be specific. What does done look like?"
        />
        <Text style={styles.hint}>
          Be specific. What does “done” look like?
        </Text>
      </View>

      <View>
        <Text style={styles.label} accessibilityRole="header">
          When do you want to finish?
        </Text>
        {!value.ongoing && (
          <Pressable
            style={[styles.field, styles.dateField]}
            onPress={() => {
              Keyboard.dismiss();
              setPickerOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Deadline: ${
              value.deadline
                ? value.deadline.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })
                : "not set"
            }`}
            accessibilityHint="Opens a calendar to pick a date"
          >
            <Text
              style={[
                styles.dateText,
                !value.deadline && { color: colors.muted },
              ]}
            >
              {value.deadline
                ? value.deadline.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Select a date"}
            </Text>
            <CalendarIcon size={24} />
          </Pressable>
        )}
        <Pressable
          onPress={() => set({ ongoing: !value.ongoing })}
          style={styles.checkRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: value.ongoing }}
        >
          <View style={[styles.box, value.ongoing && styles.boxOn]}>
            {value.ongoing && <Text style={styles.boxMark}>✓</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.checkText}>No end date</Text>
            <Text style={styles.hintTight}>
              For habits you want to keep up, like reading every day.
            </Text>
          </View>
        </Pressable>
      </View>

      <View>
        <Text style={styles.label} accessibilityRole="header">
          How much time a day can you give it?
        </Text>
        <View
          style={styles.chips}
          accessibilityRole="radiogroup"
          accessibilityLabel="Time per day"
        >
          {COMMITMENT_OPTIONS.map((option) => (
            <Chip
              key={option}
              label={option}
              filled
              selected={!otherOpen && value.commitment === option}
              onPress={() => {
                setOtherOpen(false);
                set({ commitment: option });
              }}
            />
          ))}
          <Chip
            label="Other…"
            filled
            selected={otherOpen}
            onPress={() => {
              setOtherOpen(true);
              set({ commitment: customMinutes ? value.commitment : null });
            }}
          />
        </View>
        {otherOpen && (
          <View style={styles.otherRow}>
            <TextInput
              style={[styles.field, styles.minutes]}
              value={customMinutes}
              onChangeText={(t) => {
                const n = t.replace(/[^0-9]/g, "").slice(0, 3);
                set({ commitment: n && Number(n) > 0 ? `${n} min/day` : null });
              }}
              keyboardType="number-pad"
              placeholder="20"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Minutes a day"
              autoFocus={!custom}
            />
            <Text style={styles.dateText}>minutes a day</Text>
          </View>
        )}
      </View>

      <DatePickerModal
        visible={pickerOpen}
        value={value.deadline}
        onSelect={(date) => {
          set({ deadline: date });
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

// One label style for every form in the app.
export const formStyles = StyleSheet.create({
  label: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.heading,
    marginBottom: 12,
  },
  hint: {
    fontWeight: weight.regular,
    fontSize: 14,
    color: colors.muted,
    marginTop: 10,
  },
});

const styles = StyleSheet.create({
  ...formStyles,
  hintTight: { fontWeight: weight.regular, fontSize: 14, color: colors.muted },
  field: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 18,
  },
  goalInput: {
    fontWeight: weight.regular,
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
    marginBottom: 12,
  },
  dateText: { fontWeight: weight.regular, fontSize: 18, color: colors.text },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxMark: { color: "#FFFFFF", fontSize: 14, fontWeight: weight.bold },
  checkText: { fontSize: 16, fontWeight: weight.medium, color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  otherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  minutes: { width: 90, height: 52, fontSize: 18, color: colors.text },
});
