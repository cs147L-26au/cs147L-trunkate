// Hour, minute and AM/PM wheels drawn in JS, for Android, where the system time picker is a
// plain dialog. Looks and works like the iOS wheel: scroll a column (or tap a number) and it
// snaps to the row in the highlighted band. Screen readers treat each column as an
// adjustable control (swipe up/down to change it) and hear the value.
import { useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { colors, radius, weight } from "../theme";
import type { TimeOfDay } from "./TimePickerModal";

const ROW = 32; // height of one row (iOS wheel rows are about 32pt)
const VISIBLE = 7; // rows shown; the middle one is the selected value
const COPIES = 9; // times a looping wheel repeats its items

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1)); // 1 … 12
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"];

export default function WheelTimePicker({
  value,
  onChange,
}: {
  value: TimeOfDay;
  onChange: (time: TimeOfDay) => void;
}) {
  const hourIndex = (value.hour % 12 || 12) - 1;
  const periodIndex = value.hour < 12 ? 0 : 1;
  const set = (h: number, m: number, p: number) =>
    onChange({ hour: ((h + 1) % 12) + p * 12, minute: m });

  return (
    <View style={styles.wheels}>
      {/* The highlighted band behind the middle row, like the iOS picker. */}
      <View style={styles.band} pointerEvents="none" />
      <Wheel
        label="Hour"
        items={HOURS}
        index={hourIndex}
        onChange={(i) => set(i, value.minute, periodIndex)}
        loop
        align="flex-end"
      />
      <Wheel
        label="Minute"
        items={MINUTES}
        index={value.minute}
        onChange={(i) => set(hourIndex, i, periodIndex)}
        loop
      />
      <Wheel
        label="AM or PM"
        items={PERIODS}
        index={periodIndex}
        onChange={(i) => set(hourIndex, value.minute, i)}
        align="flex-start"
      />
    </View>
  );
}

function Wheel({
  label,
  items,
  index,
  onChange,
  loop = false,
  align = "center",
}: {
  label: string;
  items: string[];
  index: number;
  onChange: (index: number) => void;
  loop?: boolean; // wraps around (12 → 1, 59 → 00) like the iOS wheel
  align?: "flex-start" | "center" | "flex-end";
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const n = items.length;
  // A looping wheel lists its items several times over and starts in the middle copy, so it
  // can be scrolled either way. Once it stops, it jumps back to the middle copy unseen.
  const copies = loop ? COPIES : 1;
  const middle = loop ? Math.floor(COPIES / 2) * n : 0;
  const rows = Array.from({ length: n * copies }, (_, r) => items[r % n]);
  // `centered` is a row position (not a value): the row under the band while scrolling,
  // so it turns dark before the wheel settles.
  const [centered, setCentered] = useState(middle + index);
  const clamp = (r: number) => Math.max(0, Math.min(rows.length - 1, r));
  const rowAt = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    clamp(Math.round(e.nativeEvent.contentOffset.y / ROW));

  // Start on the current value.
  useEffect(() => {
    ref.current?.scrollTo({ y: (middle + index) * ROW, animated: false });
    // Only when the sheet opens; afterwards the wheel itself is the source of truth.
  }, []);

  const recenter = (r: number) => {
    if (!loop || (r >= n * 2 && r < n * (copies - 2))) return;
    const same = middle + (r % n);
    ref.current?.scrollTo({ y: same * ROW, animated: false });
    setCentered(same);
  };
  const settle = (r: number) => {
    setCentered(r);
    if (r % n !== index) onChange(r % n);
  };
  const scrollToRow = (r: number) => {
    const next = clamp(r);
    ref.current?.scrollTo({ y: next * ROW, animated: true });
    settle(next);
    setTimeout(() => recenter(next), 400); // after the scroll animation
  };

  return (
    <View
      style={[styles.column, { alignItems: align }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: rows[centered] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        scrollToRow(centered + (e.nativeEvent.actionName === "increment" ? 1 : -1))
      }
    >
      <ScrollView
        ref={ref}
        style={styles.scroll}
        contentContainerStyle={{ paddingVertical: ROW * Math.floor(VISIBLE / 2) }}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={(e) => setCentered(rowAt(e))}
        onMomentumScrollEnd={(e) => {
          settle(rowAt(e));
          recenter(rowAt(e));
        }}
        // A slow drag that stops without a fling never sends a momentum end.
        onScrollEndDrag={(e) => {
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) scrollToRow(rowAt(e));
        }}
      >
        {rows.map((item, r) => {
          const distance = Math.abs(r - centered);
          return (
            <Pressable
              key={r}
              onPress={() => scrollToRow(r)}
              style={styles.row}
              importantForAccessibility="no"
            >
              <Text
                style={[
                  styles.item,
                  distance === 0 && styles.itemOn,
                  distance === 1 && styles.itemNear,
                  distance === 2 && styles.itemFar,
                  distance >= 3 && styles.itemEdge,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wheels: {
    flexDirection: "row",
    justifyContent: "center",
    alignSelf: "center",
    width: 260,
    height: ROW * VISIBLE,
    marginVertical: 12,
  },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    top: ROW * Math.floor(VISIBLE / 2),
    height: ROW,
    borderRadius: radius.md,
    backgroundColor: "#F1EFF4",
  },
  column: { flex: 1 },
  scroll: { width: 72 },
  row: { height: ROW, alignItems: "center", justifyContent: "center" },
  item: { fontSize: 21, color: colors.text },
  itemOn: { fontSize: 23, fontWeight: weight.medium, color: colors.text },
  itemNear: { color: colors.muted, opacity: 0.8 },
  itemFar: { color: colors.muted, opacity: 0.4, fontSize: 19 },
  itemEdge: { color: colors.muted, opacity: 0.2, fontSize: 17 },
});
