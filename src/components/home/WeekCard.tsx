import { StyleSheet, Text, View, ViewStyle } from "react-native";
import type { DayStatus } from "../../lib/progress";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Check } from "../Icons";

type Day = { label: string; date: number; status: DayStatus };

export default function WeekCard({ days }: { days: Day[] }) {
  return (
    <Card>
      <View style={styles.row}>
        {days.map((day) => (
          <View key={day.label} style={styles.column}>
            <Text style={styles.dayLabel}>{day.label}</Text>
            <DayCircle day={day} />
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <LegendItem label="Done" dot={{ backgroundColor: colors.green }} />
        <LegendItem label="Missed" dot={{ backgroundColor: colors.gold }} />
        <LegendItem
          label="Today"
          dot={{ borderWidth: 2, borderColor: colors.primary }}
        />
      </View>
    </Card>
  );
}

function DayCircle({ day }: { day: Day }) {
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
  row: { flexDirection: "row", justifyContent: "space-between" },
  column: { alignItems: "center", gap: 10 },
  dayLabel: { fontSize: 15, fontWeight: weight.regular, color: colors.muted },
  circle: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  missedDot: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
  },
  date: { fontSize: 16, fontWeight: weight.bold, color: colors.text },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 22,
    marginTop: 18,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: radius.pill },
  legendLabel: { fontWeight: weight.light, fontSize: 15, color: colors.muted },
});
