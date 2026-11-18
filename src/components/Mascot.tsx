// The elephant mascot, drawn on a 100x100 grid and scaled by `size`.
// Built from plain Views (no SVG dependency): a chubby lavender elephant with
// big floppy ears, shiny eyes, rosy cheeks and a happy curled-up trunk.
import { Text, View, ViewStyle } from "react-native";
import { colors } from "../theme";

type Props = { size?: number; sparkle?: boolean };

const skin = colors.lavender; // face + trunk
const skinLight = "#E6E1FA"; // trunk, slightly lighter so it reads on the face
const deep = colors.lavenderDeep; // ears, body, feet
const innerEar = "#F1DDEB"; // soft pink inner ear
const blush = "#F3B6C9";

export default function Mascot({ size = 100, sparkle = true }: Props) {
  const s = size / 100;
  const ink = colors.heading;
  const line = Math.max(1, 1.6 * s);

  // Rounded shape on the 100x100 grid. `r` defaults to a full oval.
  const shape = (
    left: number,
    top: number,
    width: number,
    height: number,
    extra: ViewStyle = {},
    r = Math.min(width, height) / 2,
  ): ViewStyle => ({
    position: "absolute",
    left: left * s,
    top: top * s,
    width: width * s,
    height: height * s,
    borderRadius: r * s,
    ...extra,
  });

  return (
    <View style={{ width: size, height: size }}>
      {/* Ground shadow */}
      <View
        style={shape(24, 91, 52, 7, { backgroundColor: ink, opacity: 0.08 })}
      />

      {/* Body */}
      <View style={shape(26, 54, 48, 38, { backgroundColor: deep }, 20)} />
      {/* Belly */}
      <View
        style={shape(37, 72, 26, 15, {
          backgroundColor: skin,
          opacity: 0.55,
        })}
      />

      {/* Feet with little toenails */}
      <View style={shape(29, 80, 17, 13, { backgroundColor: deep }, 6)} />
      <View style={shape(54, 80, 17, 13, { backgroundColor: deep }, 6)} />
      <View style={shape(32, 88, 4, 3, { backgroundColor: "#FFFFFF" })} />
      <View style={shape(38, 88, 4, 3, { backgroundColor: "#FFFFFF" })} />
      <View style={shape(58, 88, 4, 3, { backgroundColor: "#FFFFFF" })} />
      <View style={shape(64, 88, 4, 3, { backgroundColor: "#FFFFFF" })} />

      {/* Ears */}
      <View
        style={shape(2, 18, 38, 44, {
          backgroundColor: deep,
          transform: [{ rotate: "-14deg" }],
        })}
      />
      <View
        style={shape(60, 18, 38, 44, {
          backgroundColor: deep,
          transform: [{ rotate: "14deg" }],
        })}
      />
      <View
        style={shape(8, 25, 24, 30, {
          backgroundColor: innerEar,
          transform: [{ rotate: "-14deg" }],
        })}
      />
      <View
        style={shape(68, 25, 24, 30, {
          backgroundColor: innerEar,
          transform: [{ rotate: "14deg" }],
        })}
      />

      {/* Head */}
      <View style={shape(20, 10, 60, 56, { backgroundColor: skin }, 28)} />
      {/* Soft highlight on the forehead */}
      <View
        style={shape(30, 15, 20, 10, {
          backgroundColor: "#FFFFFF",
          opacity: 0.45,
          transform: [{ rotate: "-12deg" }],
        })}
      />

      {/* Eyes with sparkle highlights */}
      <View style={shape(34, 31, 8, 10, { backgroundColor: ink })} />
      <View style={shape(58, 31, 8, 10, { backgroundColor: ink })} />
      <View style={shape(35.5, 32.5, 3, 3, { backgroundColor: "#FFFFFF" })} />
      <View style={shape(59.5, 32.5, 3, 3, { backgroundColor: "#FFFFFF" })} />

      {/* Rosy cheeks */}
      <View
        style={shape(25, 44, 11, 6, { backgroundColor: blush, opacity: 0.8 })}
      />
      <View
        style={shape(64, 44, 11, 6, { backgroundColor: blush, opacity: 0.8 })}
      />

      {/* Trunk, curling up happily at the tip */}
      <View
        style={shape(43.5, 40, 13, 32, { backgroundColor: skinLight }, 6.5)}
      />
      <View style={shape(48, 62, 18, 10, { backgroundColor: skinLight }, 5)} />
      <View style={shape(57, 55, 9, 14, { backgroundColor: skinLight }, 4.5)} />
      {/* Trunk wrinkles */}
      <View style={shape(46, 50, 8, line / s, { backgroundColor: deep }, 1)} />
      <View
        style={shape(46.5, 55, 7, line / s, { backgroundColor: deep }, 1)}
      />
      {/* Nostril at the tip */}
      <View style={shape(59.5, 56.5, 4, 3, { backgroundColor: deep })} />

      {/* Small smile */}
      <View
        style={shape(
          36,
          49,
          7,
          5,
          {
            borderBottomWidth: line,
            borderColor: ink,
            borderBottomLeftRadius: 5 * s,
            borderBottomRightRadius: 5 * s,
          },
          0,
        )}
      />

      {sparkle && (
        <>
          <Text
            style={{
              position: "absolute",
              right: 0,
              top: -4 * s,
              fontSize: 20 * s,
              lineHeight: 24 * s,
              color: colors.gold,
            }}
          >
            ✦
          </Text>
          <Text
            style={{
              position: "absolute",
              left: 4 * s,
              top: 6 * s,
              fontSize: 10 * s,
              lineHeight: 12 * s,
              color: colors.green,
            }}
          >
            ✦
          </Text>
        </>
      )}
    </View>
  );
}
