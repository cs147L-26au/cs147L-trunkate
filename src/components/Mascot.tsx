// The elephant mascot, drawn on a 100x100 grid and scaled by `size`.
import { Text, View } from "react-native";
import { colors } from "../theme";

type Props = { size?: number; sparkle?: boolean };

export default function Mascot({ size = 100, sparkle = true }: Props) {
  const s = size / 100;
  const line = colors.heading;
  const stroke = Math.max(1.5, 2.5 * s);

  return (
    <View style={{ width: size, height: size }}>
      {/* Arms */}
      <View
        style={[
          box(s, 10, 26, stroke, 26),
          {
            backgroundColor: line,
            borderRadius: stroke,
            transform: [{ rotate: "-35deg" }],
          },
        ]}
      />
      <View
        style={[
          box(s, 88, 26, stroke, 26),
          {
            backgroundColor: line,
            borderRadius: stroke,
            transform: [{ rotate: "35deg" }],
          },
        ]}
      />

      {/* Ears */}
      <View
        style={[
          box(s, 6, 24, 32, 42),
          { backgroundColor: colors.lavender, borderRadius: 18 * s },
        ]}
      />
      <View
        style={[
          box(s, 62, 24, 32, 42),
          { backgroundColor: colors.lavender, borderRadius: 18 * s },
        ]}
      />

      {/* Legs */}
      <View
        style={[
          box(s, 34, 62, 8, 18),
          { borderLeftWidth: stroke, borderColor: line, borderRadius: 8 * s },
        ]}
      />
      <View
        style={[
          box(s, 58, 62, 8, 18),
          { borderRightWidth: stroke, borderColor: line, borderRadius: 8 * s },
        ]}
      />

      {/* Head */}
      <View
        style={[
          box(s, 22, 14, 56, 56),
          { backgroundColor: "#FFFFFF", borderRadius: 28 * s },
        ]}
      />

      {/* Eyes */}
      <View
        style={[
          box(s, 39, 34, 5, 5),
          { backgroundColor: line, borderRadius: 3 * s },
        ]}
      />
      <View
        style={[
          box(s, 56, 34, 5, 5),
          { backgroundColor: line, borderRadius: 3 * s },
        ]}
      />

      {/* Trunk */}
      <View
        style={[
          box(s, 44, 46, 14, 26),
          {
            borderLeftWidth: stroke,
            borderRightWidth: stroke,
            borderBottomWidth: stroke,
            borderColor: line,
            borderBottomLeftRadius: 8 * s,
            borderBottomRightRadius: 8 * s,
          },
        ]}
      />
      <View style={[box(s, 52, 46, 10, 10), { backgroundColor: "#FFFFFF" }]} />
      <View
        style={[
          box(s, 36, 44, 14, 8),
          {
            borderBottomWidth: stroke,
            borderColor: line,
            borderBottomLeftRadius: 8 * s,
          },
        ]}
      />

      {sparkle && (
        <Text
          style={{
            position: "absolute",
            right: 0,
            top: -2 * s,
            fontSize: 22 * s,
            color: colors.green,
          }}
        >
          ✦
        </Text>
      )}
    </View>
  );
}

function box(
  s: number,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  return {
    position: "absolute" as const,
    left: left * s,
    top: top * s,
    width: width * s,
    height: height * s,
  };
}
