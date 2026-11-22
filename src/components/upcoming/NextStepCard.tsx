import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Pencil } from "../Icons";

type Props = {
  number: number;
  title: string;
  detail: string;
  due?: string;
  onEdit?: () => void;
};

export default function NextStepCard({
  number,
  title,
  detail,
  due,
  onEdit,
}: Props) {
  return (
    <Card style={styles.card}>
      <View style={styles.number}>
        <Text style={styles.numberText}>{number}</Text>
      </View>

      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
        {due ? <Text style={styles.due}>{due}</Text> : null}
      </View>

      <Pressable
        onPress={onEdit}
        hitSlop={8}
        style={styles.edit}
        accessibilityRole="button"
        accessibilityLabel={`Edit "${title}"`}
      >
        <Pencil />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 18,
    gap: 14,
  },
  number: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.primary,
  },
  text: { flex: 1, gap: 4, paddingTop: 3 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  detail: {
    fontWeight: weight.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
  },
  due: {
    fontSize: 13,
    fontWeight: weight.medium,
    color: colors.primarySoft,
    marginTop: 2,
  },
  edit: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
});
