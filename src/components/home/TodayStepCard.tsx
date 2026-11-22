import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Check, Clock } from "../Icons";

type Props = {
  title: string;
  detail?: string; // what the step involves, under the title
  duration: string;
  done: boolean;
  onToggle: () => void;
};

export default function TodayStepCard({
  title,
  detail,
  duration,
  done,
  onToggle,
}: Props) {
  // The whole card is the checkbox, so tapping anywhere on it checks the step off.
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={`Mark "${title}" done`}
    >
      <Card style={styles.row}>
        <View style={[styles.circle, done && styles.circleDone]}>
          {done && <Check size={14} />}
        </View>
        <View style={styles.text}>
          <Text style={styles.title}>{title}</Text>
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
          <View style={styles.meta}>
            <Clock />
            <Text style={styles.duration}>{duration}</Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  circle: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  circleDone: { backgroundColor: colors.green, borderColor: colors.green },
  text: { flex: 1, gap: 6 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  detail: {
    fontWeight: weight.regular,
    fontSize: 16,
    lineHeight: 22,
    color: colors.muted,
  },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  duration: { fontWeight: weight.regular, fontSize: 15, color: colors.muted },
});
