import { StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Flame } from "../Icons";

export default function StreakCard({ days }: { days: number }) {
  return (
    <Card style={styles.row}>
      <View style={styles.iconBox}>
        <Flame />
      </View>
      <Text style={styles.number}>{days}</Text>
      <Text style={styles.label}>day streak</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 16 },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  number: {
    fontSize: 44,
    fontWeight: weight.bold,
    color: colors.heading,
    marginLeft: 48,
    marginRight: 16,
  },
  label: { fontSize: 20, fontWeight: weight.regular, color: colors.muted },
});
