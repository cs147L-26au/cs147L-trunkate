// Streak card on Today: days in a row with a finished step, with the rule spelled out.
// When the number goes up while you watch (your first check-off of the day), it pops
// and a "+1" floats up.
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { hidden, useReduceMotion } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { Flame } from "../Icons";

export default function StreakCard({ days }: { days: number }) {
  const previous = useRef(days);
  const pop = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (days > previous.current && !reduceMotion) {
      pop.setValue(0);
      Animated.timing(pop, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }).start();
    }
    previous.current = days;
  }, [days, pop, reduceMotion]);

  const scale = pop.interpolate({
    inputRange: [0, 0.2, 0.5, 1],
    outputRange: [1, 1.35, 1, 1],
  });
  const plusY = pop.interpolate({ inputRange: [0, 1], outputRange: [0, -28] });
  const plusOpacity = pop.interpolate({
    inputRange: [0, 0.1, 0.7, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <Card
      style={styles.row}
      accessible
      accessibilityLabel={`${days} day streak. Any finished step keeps it going, even a 5-minute one.`}
    >
      <View style={styles.iconBox} {...hidden}>
        <Flame />
      </View>
      <View style={styles.numberWrap}>
        <Animated.Text style={[styles.number, { transform: [{ scale }] }]}>
          {days}
        </Animated.Text>
        <Animated.Text
          style={[
            styles.plus,
            { opacity: plusOpacity, transform: [{ translateY: plusY }] },
          ]}
        >
          +1
        </Animated.Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>day streak</Text>
        <Text style={styles.rule}>
          Any finished step keeps it going, even a 5-minute one.
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  numberWrap: { alignItems: "center", minWidth: 44 },
  number: { fontSize: 40, fontWeight: weight.bold, color: colors.heading },
  plus: {
    position: "absolute",
    top: -4,
    right: -14,
    fontSize: 16,
    fontWeight: weight.bold,
    color: colors.green,
  },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 18, fontWeight: weight.semibold, color: colors.heading },
  rule: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: weight.regular,
    color: colors.muted,
  },
});
