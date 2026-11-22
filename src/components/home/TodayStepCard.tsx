import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../../theme";
import Card from "../Card";
import { Check, Clock } from "../Icons";

type Props = {
  title: string;
  duration: string;
  done: boolean;
  onToggle: () => void;
};

export default function TodayStepCard({
  title,
  duration,
  done,
  onToggle,
}: Props) {
  return (
    <Card style={styles.row}>
      <Pressable
        onPress={onToggle}
        hitSlop={10}
        style={[styles.circle, done && styles.circleDone]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Mark "${title}" done`}
      >
        {done && <Check size={14} />}
      </Pressable>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.meta}>
          <Clock />
          <Text style={styles.duration}>{duration}</Text>
        </View>
      </View>
    </Card>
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
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  duration: { fontSize: 17, color: colors.muted },
});
