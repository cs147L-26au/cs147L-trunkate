import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenHeader from "../../components/ScreenHeader";
import StepIndicator from "../../components/StepIndicator";
import { suggestion } from "../../data/mockData";
import { colors, radius, weight } from "../../theme";

export default function ReviewStepTwo() {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Weekly review" />

      <View style={styles.content}>
        <StepIndicator step={2} total={2} />

        <View style={styles.suggestion}>
          <Mascot size={40} />
          <View style={styles.body}>
            <Text style={styles.text}>{suggestion}</Text>
            <Pressable
              onPress={() => router.push("/review/updated-plan")}
              hitSlop={10}
            >
              <Text style={styles.action}>Update plan</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 24 },
  suggestion: {
    flexDirection: "row",
    gap: 16,
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    padding: 24,
    paddingBottom: 28,
  },
  body: { flex: 1, gap: 24 },
  text: {
    fontWeight: weight.light,
    fontSize: 18,
    lineHeight: 26,
    color: colors.heading,
  },
  action: {
    fontSize: 18,
    fontWeight: weight.semibold,
    color: colors.primary,
    marginLeft: 24,
  },
});
