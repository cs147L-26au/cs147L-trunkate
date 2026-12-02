// This week, Monday to Sunday. Each day shows how many of the goals active that day were
// finished ("2/3" when partly done). Goals moved to the next day don't count for the day.
// Tap a day to see each goal's check-in underneath. Today is selected to begin with.
// Screen readers hear each day as "Monday, November 24, today: 2 of 3 goals done"; the
// colour legend is left out since the words already say it.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import type { WeekDay } from "../../lib/progress";
import { parseISODate, toISODate } from "../../lib/dates";
import { hidden } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Check } from "../Icons";

export default function WeekCard({ days }: { days: WeekDay[] }) {
  // Today by date: once a goal is checked off its status is "done" or "partial", not "today".
  const today = toISODate(new Date());
  const todayIso = days.find((d) => d.iso === today)?.iso;
  const [selected, setSelected] = useState<string | undefined>(
    todayIso ?? days.find((d) => d.goals.length)?.iso,
  );
  const day = days.find((d) => d.iso === selected);

  return (
    <Card>
      <Text style={styles.srOnly} accessibilityRole="header">
        This week
      </Text>
      <View style={styles.row}>
        {days.map((d) => (
          <Pressable
            key={d.iso}
            onPress={() => setSelected(d.iso)}
            style={styles.column}
            accessibilityRole="button"
            accessibilityState={{ selected: d.iso === selected }}
            accessibilityLabel={`${longDate(d.iso)}${d.iso === today ? ", today" : ""}: ${describe(d)}`}
            accessibilityHint="Shows each goal for this day below"
          >
            <Text
              style={[styles.dayLabel, d.iso === selected && styles.dayLabelOn]}
            >
              {d.label}
            </Text>
            <DayCircle day={d} />
            <View style={[styles.pick, d.iso === selected && styles.pickOn]} />
          </Pressable>
        ))}
      </View>

      {day && day.goals.length > 0 && (
        <View style={styles.details}>
          <Text style={styles.detailsTitle}>
            {parseISODate(day.iso)?.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}{" "}
            · {day.doneCount} of {day.goals.length} done
          </Text>
          {day.goals.map((g) => (
            <View
              key={g.title}
              style={styles.detailRow}
              accessible
              accessibilityLabel={`${g.title}: ${
                g.kind === "done"
                  ? "done"
                  : g.kind === "short"
                    ? "did a 5-minute version"
                    : "not done"
              }`}
            >
              <Text style={[styles.mark, markStyle(g.kind)]}>
                {g.kind === "done" ? "✓" : g.kind === "short" ? "½" : "·"}
              </Text>
              <Text style={styles.detailText} numberOfLines={1}>
                {g.title}
                {g.kind === "short" ? " (5-min version)" : ""}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.legend} {...hidden}>
        <LegendItem label="Done" dot={{ backgroundColor: colors.green }} />
        <LegendItem
          label="Partly"
          dot={{
            backgroundColor: colors.greenSoft,
            borderWidth: 2,
            borderColor: colors.green,
          }}
        />
        <LegendItem label="Missed" dot={{ backgroundColor: colors.gold }} />
        <LegendItem
          label="Today"
          dot={{ borderWidth: 2, borderColor: colors.primary }}
        />
      </View>
    </Card>
  );
}

const describe = (d: WeekDay) =>
  d.goals.length
    ? `${d.doneCount} of ${d.goals.length} goal${d.goals.length === 1 ? "" : "s"} done${d.status === "missed" ? ", missed" : ""}`
    : d.status === "upcoming"
      ? "no goals yet"
      : "nothing due";

// "Monday, November 24" for the day buttons.
const longDate = (iso: string) =>
  parseISODate(iso)?.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }) ?? iso;

const markStyle = (kind: string | undefined) => ({
  color: kind === "done" || kind === "short" ? colors.green : colors.muted,
});

function DayCircle({ day }: { day: WeekDay }) {
  switch (day.status) {
    case "done":
      return (
        <View
          style={[
            styles.circle,
            { backgroundColor: colors.green, borderColor: colors.green },
          ]}
        >
          <Check />
        </View>
      );
    case "partial":
      return (
        <View
          style={[
            styles.circle,
            { backgroundColor: colors.greenSoft, borderColor: colors.green },
          ]}
        >
          <Text style={[styles.small, { color: colors.green }]}>
            {day.doneCount}/{day.goals.length}
          </Text>
        </View>
      );
    case "missed":
      return (
        <View style={[styles.circle, { borderColor: colors.gold }]}>
          <View style={styles.missedDot} />
        </View>
      );
    case "today":
      return (
        <View style={[styles.circle, { borderColor: colors.primary }]}>
          <Text style={[styles.date, { color: colors.primary }]}>
            {day.date}
          </Text>
        </View>
      );
    default:
      return (
        <View style={[styles.circle, { borderColor: colors.border }]}>
          <Text style={styles.date}>{day.date}</Text>
        </View>
      );
  }
}

function LegendItem({ label, dot }: { label: string; dot: ViewStyle }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, dot]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Read by screen readers only (a heading for the card), not shown.
  srOnly: { position: "absolute", width: 1, height: 1, opacity: 0 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  column: { alignItems: "center", gap: 8 },
  dayLabel: { fontSize: 14, fontWeight: weight.regular, color: colors.muted },
  dayLabelOn: { color: colors.heading, fontWeight: weight.semibold },
  circle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  // Every day has the dot; only the selected one shows it. Android draws a background
  // added later (on tap) without the rounded corners, so the colour is always set and only
  // the opacity changes. Radius is half the size: radius.pill can also come out square.
  pick: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    opacity: 0,
  },
  pickOn: { opacity: 1 },
  missedDot: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
  },
  date: { fontSize: 15, fontWeight: weight.bold, color: colors.text },
  small: { fontSize: 12, fontWeight: weight.bold },
  details: {
    marginTop: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    gap: 6,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: weight.semibold,
    color: colors.heading,
    marginBottom: 2,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  mark: {
    width: 16,
    textAlign: "center",
    fontSize: 15,
    fontWeight: weight.bold,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    fontWeight: weight.regular,
    color: colors.text,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 16,
    rowGap: 8,
    marginTop: 16,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: radius.pill },
  legendLabel: {
    fontSize: 14,
    fontWeight: weight.regular,
    color: colors.muted,
  },
});
