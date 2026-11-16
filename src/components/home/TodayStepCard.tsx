import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import Card from "../Card";
import { Check, Clock } from "../Icons";

type Props = { title: string; duration: string };

export default function TodayStepCard({ title, duration }: Props) {
  const [done, setDone] = useState(false);

  return (
    <Card style={styles.row}>
      <Pressable
        onPress={() => setDone(!done)}
        style={[styles.circle, done && styles.circleDone]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Mark "${title}" done`}
      >
        {done && <Check size={18} />}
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
  row: { flexDirection: "row", alignItems: "center", gap: 20 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  circleDone: { backgroundColor: colors.green, borderColor: colors.green },
  text: { gap: 6 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  duration: { fontSize: 17, color: colors.muted },
});
