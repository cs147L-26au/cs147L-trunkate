import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import { updatedPlan } from "../../data/mockData";
import { colors, radius, weight } from "../../theme";

export default function UpdatedPlan() {
  const last = updatedPlan.length - 1;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Updated plan" />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Your new week</Text>

        <View style={styles.list}>
          {updatedPlan.map((item, i) => (
            <View
              key={item.label}
              style={[
                styles.row,
                i === 0 && styles.first,
                i === last && styles.last,
                item.moved && styles.moved,
              ]}
            >
              <Text style={styles.label}>{item.label}</Text>
              {item.moved && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Moved</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      <ScreenFooter
        title="Looks good"
        onPress={() => router.push("/review/done")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20 },
  heading: { fontSize: 22, fontWeight: weight.bold, color: colors.heading },
  list: { gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    minHeight: 64,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    borderBottomWidth: 0,
  },
  moved: { backgroundColor: colors.lavender },
  label: { fontSize: 17, fontWeight: weight.medium, color: colors.muted },
  badge: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: { fontSize: 16, fontWeight: weight.medium, color: colors.muted },
});
