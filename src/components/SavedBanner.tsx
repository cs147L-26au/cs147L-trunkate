// Green "Plan saved" confirmation that fades in, stays a couple of seconds, then fades out.
// Bump `showKey` to show it again (e.g. after each edit).
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { announce, hidden } from "../lib/a11y";
import { colors, radius, weight } from "../theme";
import { Check } from "./Icons";

type Props = {
  showKey: number;
  title?: string;
  message?: string;
  durationMs?: number;
};

export default function SavedBanner({
  showKey,
  title = "Plan saved",
  message = "Your changes are ready.",
  durationMs = 2500,
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (showKey === 0) return;
    setVisible(true);
    announce(`${title}. ${message}`);
    opacity.stopAnimation();
    const anim = Animated.sequence([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.delay(durationMs),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]);
    anim.start(({ finished }) => finished && setVisible(false));
    return () => anim.stop();
  }, [showKey, durationMs, opacity, title, message]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[styles.banner, { opacity }]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${title}. ${message}`}
    >
      <View style={styles.icon} {...hidden}>
        <Check size={18} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#E6F4EC",
    borderWidth: 1.5,
    borderColor: "#D2E9DC",
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  message: { fontWeight: weight.regular, fontSize: 15, color: colors.muted },
});
