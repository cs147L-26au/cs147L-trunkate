// Trunk, the elephant, saying something: the mascot with a speech bubble beside it.
// Used across the app so Trunk greets you, cheers, explains and suggests in one voice.
// `children` go under the message (e.g. buttons); `tone` tints the bubble.
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { hidden } from "../lib/a11y";
import { colors, radius, weight } from "../theme";
import Mascot from "./Mascot";

type Props = {
  message: string;
  size?: number;
  tone?: "lavender" | "white" | "green" | "gold";
  cheerKey?: number;
  onMascotPress?: () => void;
  children?: ReactNode;
};

const BUBBLE = {
  lavender: colors.lavender,
  white: colors.surface,
  green: colors.greenSoft,
  gold: colors.goldSoft,
};

export default function TrunkSays({
  message,
  size = 56,
  tone = "lavender",
  cheerKey,
  onMascotPress,
  children,
}: Props) {
  const bg = BUBBLE[tone];
  return (
    <View style={styles.row}>
      <Mascot size={size} cheerKey={cheerKey} onPress={onMascotPress} />
      <View style={styles.bubbleWrap}>
        {/* Little tail pointing at Trunk */}
        <View
          style={[styles.tail, { borderRightColor: bg, top: size / 2 - 8 }]}
          {...hidden}
        />
        <View style={[styles.bubble, { backgroundColor: bg }]}>
          <Text
            style={styles.message}
            accessibilityLabel={`Trunk says: ${message}`}
          >
            {message}
          </Text>
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  bubbleWrap: { flex: 1, flexDirection: "row" },
  tail: {
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderRightWidth: 10,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    marginTop: 0,
    position: "relative",
  },
  bubble: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  message: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: weight.regular,
    color: colors.heading,
  },
});
