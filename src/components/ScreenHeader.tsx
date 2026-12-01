// Header for every pushed screen: back arrow, centred title and an optional small
// line under it (e.g. "Step 2 of 2"). One style everywhere: it sits on the cream
// screen background with no bar or divider.
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, weight } from "../theme";
import { ChevronLeft } from "./Icons";

type Props = { title: string; subtitle?: string };

export default function ScreenHeader({ title, subtitle }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={16}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", paddingBottom: 16, minHeight: 44 },
  back: { position: "absolute", left: 24, bottom: 18 },
  title: { fontSize: 20, fontWeight: weight.bold, color: colors.heading },
  subtitle: {
    fontSize: 14,
    fontWeight: weight.medium,
    color: colors.muted,
    marginTop: 2,
  },
});
