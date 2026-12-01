// "Nice work!" after checking a step off from the check-in. Shows the streak with the
// new day counted, and lets you undo the check-off.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import { undoCheckOff } from "../../data/checkOff";
import { useCompletions } from "../../data/completionStore";
import { useSettings } from "../../data/settingsStore";
import { goHome } from "../../lib/navigation";
import { SHORT_VERSION_MINUTES, streak } from "../../lib/progress";
import { announce } from "../../lib/a11y";
import { colors, weight } from "../../theme";

export default function CheckInDone() {
  const insets = useSafeAreaInsets();
  const { goalId, kind } = useLocalSearchParams<{ goalId: string; kind?: "done" | "short" }>();
  const completions = useCompletions();
  const { showStreaks } = useSettings();
  const days = streak(completions);

  // Make Trunk cheer once the screen is up.
  const [cheer, setCheer] = useState(0);
  useEffect(() => {
    announce(
      kind === "short" ? `${SHORT_VERSION_MINUTES} minutes still counts!` : "Nice work!",
    );
    const t = setTimeout(() => setCheer(1), 250);
    return () => clearTimeout(t);
  }, []);

  // Undoes the check-in, and reopens the step if it was a full check-off.
  const undo = () => {
    undoCheckOff(goalId);
    router.replace({ pathname: "/check-in/[goalId]", params: { goalId } });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Mascot size={150} cheerKey={cheer} />
        <Text style={styles.title} accessibilityRole="header">
          {kind === "short" ? `${SHORT_VERSION_MINUTES} minutes still counts!` : "Nice work!"}
        </Text>
        {showStreaks && (
          <Text style={styles.streak}>
            {days} day streak
          </Text>
        )}
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <PrimaryButton title="Back to home" onPress={goHome} />
        <Pressable
          onPress={undo}
          hitSlop={8}
          style={styles.undo}
          accessibilityRole="button"
          accessibilityHint="Takes back today’s check-off"
        >
          <Text style={styles.undoText}>Undo completion</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  title: {
    fontSize: 28,
    fontWeight: weight.bold,
    color: colors.heading,
    textAlign: "center",
    marginTop: 16,
  },
  streak: { fontSize: 18, fontWeight: weight.regular, color: colors.muted },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 14,
  },
  undo: { alignSelf: "center", paddingVertical: 4 },
  undoText: { fontSize: 16, fontWeight: weight.semibold, color: colors.primary },
});
