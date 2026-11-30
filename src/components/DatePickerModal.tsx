// Month-grid date picker in a bottom sheet, built with plain Views so the app
// needs no native date-picker dependency. Past days are disabled.
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, weight } from "../theme";
import { ChevronLeft, ChevronRight } from "./Icons";

type Props = {
  visible: boolean;
  value: Date | null;
  onSelect: (date: Date) => void;
  onClose: () => void;
};

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) =>
  startOfDay(a).getTime() === startOfDay(b).getTime();

export default function DatePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const today = startOfDay(new Date());
  const initial = value ?? today;
  const [month, setMonth] = useState(
    new Date(initial.getFullYear(), initial.getMonth(), 1),
  );

  const firstWeekday = month.getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1),
    ),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) =>
    cells.slice(w * 7, w * 7 + 7),
  );

  const canGoBack =
    month.getFullYear() > today.getFullYear() ||
    (month.getFullYear() === today.getFullYear() &&
      month.getMonth() > today.getMonth());

  const shiftMonth = (delta: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close date picker"
      />
      <View
        style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
      >
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => canGoBack && shiftMonth(-1)}
            hitSlop={12}
            style={[styles.arrow, !canGoBack && { opacity: 0.3 }]}
            accessibilityLabel="Previous month"
          >
            <ChevronLeft />
          </Pressable>
          <Text style={styles.monthLabel}>
            {month.toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            hitSlop={12}
            style={styles.arrow}
            accessibilityLabel="Next month"
          >
            <ChevronRight />
          </Pressable>
        </View>

        {/* One row per week, each with seven equal cells, so a week never wraps. */}
        <View style={styles.row}>
          {WEEKDAYS.map((d, i) => (
            <Text key={i} style={[styles.cell, styles.weekday]}>
              {d}
            </Text>
          ))}
        </View>
        {weeks.map((week, w) => (
          <View key={w} style={styles.row}>
            {week.map((date, i) => {
              if (!date) return <View key={i} style={styles.cell} />;
              const past = date < today;
              const selected = value != null && sameDay(date, value);
              const isToday = sameDay(date, today);
              return (
                <Pressable
                  key={i}
                  disabled={past}
                  onPress={() => onSelect(date)}
                  style={styles.cell}
                  accessibilityLabel={date.toDateString()}
                  accessibilityState={{ selected, disabled: past }}
                >
                  <View
                    style={[
                      styles.day,
                      isToday && styles.today,
                      selected && styles.selected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        past && styles.past,
                        selected && styles.selectedText,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(28, 26, 46, 0.35)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  arrow: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: { fontSize: 18, fontWeight: weight.bold, color: colors.heading },
  row: { flexDirection: "row" },
  cell: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  weekday: {
    fontSize: 13,
    fontWeight: weight.medium,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 44,
  },
  day: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  today: { borderWidth: 2, borderColor: colors.lavender },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 16, fontWeight: weight.regular, color: colors.text },
  past: { color: colors.border },
  selectedText: { color: "#FFFFFF", fontWeight: weight.semibold },
});
