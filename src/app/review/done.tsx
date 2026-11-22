import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenFooter from "../../components/ScreenFooter";
import { reviewSession } from "../../lib/revisePlan";
import { colors, weight } from "../../theme";

export default function ReviewDone() {
  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Mascot size={140} />
        <Text style={styles.title}>Week reviewed!</Text>
        <Text style={styles.subtitle}>
          {reviewSession.results.some((r) => r.applied)
            ? "Your plan is updated."
            : "Keep up the good work."}
        </Text>
      </View>

      <ScreenFooter
        title="Back to home"
        onPress={() => router.dismissTo("/")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: {
    fontSize: 26,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 12,
  },
  subtitle: { fontWeight: weight.light, fontSize: 18, color: colors.muted },
});
