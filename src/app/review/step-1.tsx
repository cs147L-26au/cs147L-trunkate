import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Chip from "../../components/Chip";
import ScreenFooter from "../../components/ScreenFooter";
import ScreenHeader from "../../components/ScreenHeader";
import StepIndicator from "../../components/StepIndicator";
import { reviewSession } from "../../lib/revisePlan";
import { colors, radius, weight } from "../../theme";

const reviewReasons = ["Busy", "Tired", "Weather", "Forgot", "Other"];

// Step 1 of the weekly review: what got in the way. Step 2 sends this to the LLM.
export default function ReviewStepOne() {
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  const toggle = (reason: string) =>
    setSelected((prev) =>
      prev.includes(reason)
        ? prev.filter((r) => r !== reason)
        : [...prev, reason],
    );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Weekly review" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <StepIndicator step={1} total={2} />

        <Text style={styles.question}>What got in the way this week?</Text>

        <View style={styles.chips}>
          {reviewReasons.map((reason) => (
            <Chip
              key={reason}
              label={reason}
              selected={selected.includes(reason)}
              onPress={() => toggle(reason)}
            />
          ))}
        </View>

        <Text style={styles.label}>Anything else?</Text>
        <TextInput
          style={styles.input}
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional"
          placeholderTextColor={colors.muted}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>

      <ScreenFooter
        title="Next"
        onPress={() => {
          reviewSession.input = { reasons: selected, notes };
          reviewSession.results = [];
          router.push("/review/step-2");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20 },
  question: { fontSize: 26, fontWeight: weight.bold, color: colors.heading },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  label: {
    fontSize: 16,
    fontWeight: weight.medium,
    color: colors.text,
    marginTop: 8,
    marginBottom: -8,
  },
  input: {
    fontWeight: weight.light,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 130,
    padding: 20,
    paddingTop: 20,
    fontSize: 18,
    color: colors.text,
  },
});
