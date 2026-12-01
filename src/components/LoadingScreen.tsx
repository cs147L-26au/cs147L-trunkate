// Full-screen loading state: the animated elephant, a title and bouncing dots.
// Shown while the app signs back in and loads your data, and while signing in.
// BouncingDots is also used by the "Trunkating your goal…" screen.
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { announce, hidden, useReduceMotion } from "../lib/a11y";
import { colors, radius, weight } from "../theme";
import Mascot from "./Mascot";

export default function LoadingScreen({ title }: { title: string }) {
  useEffect(() => announce(title), [title]);
  return (
    <View style={styles.screen}>
      <Mascot size={140} />
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <BouncingDots />
    </View>
  );
}

// `style` adjusts the row, e.g. to drop the top margin when the dots sit beside text.
export function BouncingDots({ style }: { style?: StyleProp<ViewStyle> }) {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const bounce = (v: Animated.Value) =>
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 300,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.stagger(150, dots.map(bounce)),
        Animated.delay(200),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dots, reduceMotion]);

  return (
    <View
      style={[styles.dots, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      {dots.map((v, i) => (
        <Animated.View
          {...hidden}
          key={i}
          style={[
            styles.dot,
            {
              opacity: v.interpolate({
                inputRange: [0, 1],
                outputRange: [0.5, 1],
              }),
              transform: [
                {
                  translateY: v.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: weight.bold,
    color: colors.heading,
    marginTop: 28,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginTop: 18,
    height: 16,
    alignItems: "flex-end",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
});
