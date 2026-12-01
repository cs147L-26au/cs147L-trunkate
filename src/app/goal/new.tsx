// "New goal" form, opened from "+ New goal" on Today and Goals.
// "Break it down" is enabled once the goal, deadline (or "No end date") and time per day
// are filled in; until then a hint says what's missing. It opens the loading screen,
// which asks the AI for a plan and then shows it.
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GoalFields, {
  formStyles,
  missingFields,
  type GoalValues,
} from "../../components/GoalFields";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import TrunkSays from "../../components/TrunkSays";
import { colors } from "../../theme";

export default function NewGoal() {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<GoalValues>({
    goal: "",
    deadline: null,
    ongoing: false,
    commitment: null,
  });
  const missing = missingFields(values);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="New goal" subtitle="Step 1 of 3" />

      {/* The keyboard covers the footer instead of pushing "Break it down" up. */}
      <View style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <TrunkSays message="What do you want to do? I’ll turn it into small steps that fit your day." />
          <GoalFields value={values} onChange={setValues} />
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          {missing ? (
            <Text style={[formStyles.hint, styles.missing]}>{missing}</Text>
          ) : null}
          <PrimaryButton
            title="Break it down"
            disabled={!!missing}
            accessibilityHint={missing || "Trunk turns your goal into small steps"}
            onPress={() =>
              values.commitment &&
              router.push({
                pathname: "/goal/loading",
                params: {
                  goal: values.goal,
                  deadline:
                    !values.ongoing && values.deadline
                      ? values.deadline.toISOString()
                      : "",
                  commitment: values.commitment,
                },
              })
            }
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 26 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  missing: { textAlign: "center", marginTop: 0, marginBottom: 10 },
});
