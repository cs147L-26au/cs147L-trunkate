// The elephant mascot, drawn on a 100x100 grid and scaled by `size`.
// Built from plain Views (no SVG dependency): a chubby lavender elephant with
// big floppy ears, shiny eyes, rosy cheeks and a happy curled-up trunk.
// It's gently alive by default: it bobs, blinks, flaps its ears, sways its trunk and
// twinkles. Pass animated={false} to hold it still; it also holds still when the
// phone's Reduce Motion setting is on.
// Tap it and it hops, wiggles its ears and pops a heart. Screens can make it cheer
// the same way by changing `cheerKey` (Home does this when you check off a step).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { colors } from "../theme";

type Props = {
  size?: number;
  sparkle?: boolean;
  animated?: boolean;
  cheerKey?: number; // change it to make the elephant cheer
  onPress?: () => void; // replaces the tap-to-cheer, e.g. to open the profile
  accessibilityLabel?: string;
};

const skin = colors.lavender; // face + trunk
const skinLight = "#E6E1FA"; // trunk, slightly lighter so it reads on the face
const deep = colors.lavenderDeep; // ears, body, feet
const innerEar = "#F1DDEB"; // soft pink inner ear
const blush = "#F3B6C9";

// Smooth back-and-forth between 0 and 1, forever.
const wave = (value: Animated.Value, duration: number) =>
  Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: 1,
        duration: duration / 2,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(value, {
        toValue: 0,
        duration: duration / 2,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]),
  );

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );
    return () => sub.remove();
  }, []);
  return reduce;
}

// The idle animation values, each running on its own loop. Every elephant starts at a
// random point so several on one screen don't move in lockstep.
function useIdleMotion(enabled: boolean) {
  const bob = useRef(new Animated.Value(0)).current;
  const ears = useRef(new Animated.Value(0)).current;
  const trunk = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current; // 1 = open

  useEffect(() => {
    if (!enabled) return;
    const blinkOnce = (to: number, duration: number) =>
      Animated.timing(blink, { toValue: to, duration, useNativeDriver: true });
    const loops = [
      wave(bob, 2400),
      wave(ears, 1800),
      wave(trunk, 3200),
      wave(twinkle, 1600),
      Animated.loop(
        Animated.sequence([
          Animated.delay(2600 + Math.random() * 1600),
          blinkOnce(0.1, 70),
          blinkOnce(1, 110),
        ]),
      ),
    ];
    const start = setTimeout(
      () => loops.forEach((l) => l.start()),
      Math.random() * 600,
    );
    return () => {
      clearTimeout(start);
      loops.forEach((l) => l.stop());
    };
  }, [enabled, bob, ears, trunk, twinkle, blink]);

  return { bob, ears, trunk, twinkle, blink };
}

// A one-off cheer: `hop` drives the jump and squash, `wiggle` the ears, `heart` the
// heart floating up. All run 0 -> 1 once; with Reduce Motion only the heart shows.
function useCheer(reduceMotion: boolean) {
  const hop = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const heart = useRef(new Animated.Value(0)).current;

  const cheer = useCallback(() => {
    const run = (v: Animated.Value, duration: number) => {
      v.setValue(0);
      return Animated.timing(v, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      });
    };
    Animated.parallel(
      reduceMotion
        ? [run(heart, 900)]
        : [run(hop, 620), run(wiggle, 620), run(heart, 900)],
    ).start();
  }, [hop, wiggle, heart, reduceMotion]);

  return { hop, wiggle, heart, cheer };
}

export default function Mascot({
  size = 100,
  sparkle = true,
  animated = true,
  cheerKey,
  onPress,
  accessibilityLabel = "Trunk the elephant",
}: Props) {
  const reduceMotion = useReduceMotion();
  const motion = useIdleMotion(animated && !reduceMotion);
  const { hop, wiggle, heart, cheer } = useCheer(reduceMotion);

  // Cheer whenever cheerKey changes (not on the first render).
  const firstKey = useRef(cheerKey);
  useEffect(() => {
    if (cheerKey !== firstKey.current) cheer();
  }, [cheerKey, cheer]);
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

  // Interpolation from 0..1 to a number range, or to an angle range in degrees.
  const range = (from: number, to: number) => ({
    inputRange: [0, 1],
    outputRange: [from, to],
  });
  const degrees = (from: number, to: number) => ({
    inputRange: [0, 1],
    outputRange: [`${from}deg`, `${to}deg`],
  });
  const bobY = motion.bob.interpolate(range(0, -2.5 * s));
  const shadowScale = motion.bob.interpolate(range(1, 0.9));
  const earFlap = (dir: 1 | -1) => motion.ears.interpolate(degrees(0, dir * 7));
  const trunkSway = motion.trunk.interpolate(degrees(-5, 5));
  const twinkleScale = motion.twinkle.interpolate(range(0.75, 1.1));
  const twinkleOpacity = motion.twinkle.interpolate(range(0.55, 1));
  // Cheer: crouch, jump, land with a squash, settle.
  const hopY = hop.interpolate({
    inputRange: [0, 0.15, 0.5, 0.85, 1],
    outputRange: [0, 0, -16 * s, 0, 0],
  });
  const hopSquash = hop.interpolate({
    inputRange: [0, 0.15, 0.5, 0.85, 1],
    outputRange: [1, 0.9, 1.05, 0.92, 1],
  });
  const earWiggle = (dir: 1 | -1) =>
    wiggle.interpolate({
      inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
      outputRange: [0, 14, -8, 10, -4, 0].map((d) => `${dir * d}deg`),
    });
  const heartY = heart.interpolate(range(0, -22 * s));
  const heartOpacity = heart.interpolate({
    inputRange: [0, 0.15, 0.7, 1],
    outputRange: [0, 1, 1, 0],
  });
  const heartScale = heart.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0.5, 1.15, 1],
  });
  // Full-size layers rotate or scale around a point on the 100x100 grid.
  const layer = (originX: number, originY: number) => ({
    ...StyleSheet.absoluteFill,
    transformOrigin: `${originX}% ${originY}%`,
  });

  return (
    <Pressable
      onPress={onPress ?? cheer}
      style={{ width: size, height: size }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={onPress ? undefined : "Tap to say hi"}
    >
      {/* Ground shadow, shrinking a little as the elephant bobs up */}
      <Animated.View
        style={[
          shape(24, 91, 52, 7, { backgroundColor: ink, opacity: 0.08 }),
          { transform: [{ scaleX: shadowScale }] },
        ]}
      />

      <Animated.View
        style={[
          layer(50, 92),
          {
            transform: [
              { translateY: bobY },
              { translateY: hopY },
              { scaleY: hopSquash },
            ],
          },
        ]}
      >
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

        {/* Ears, flapping outward from where they meet the head */}
        <Animated.View
          style={[
            layer(34, 36),
            { transform: [{ rotate: earFlap(-1) }, { rotate: earWiggle(-1) }] },
          ]}
        >
          <View
            style={shape(2, 18, 38, 44, {
              backgroundColor: deep,
              transform: [{ rotate: "-14deg" }],
            })}
          />
          <View
            style={shape(8, 25, 24, 30, {
              backgroundColor: innerEar,
              transform: [{ rotate: "-14deg" }],
            })}
          />
        </Animated.View>
        <Animated.View
          style={[
            layer(66, 36),
            { transform: [{ rotate: earFlap(1) }, { rotate: earWiggle(1) }] },
          ]}
        >
          <View
            style={shape(60, 18, 38, 44, {
              backgroundColor: deep,
              transform: [{ rotate: "14deg" }],
            })}
          />
          <View
            style={shape(68, 25, 24, 30, {
              backgroundColor: innerEar,
              transform: [{ rotate: "14deg" }],
            })}
          />
        </Animated.View>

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

        {/* Eyes with sparkle highlights, blinking now and then */}
        <Animated.View
          style={[layer(50, 36), { transform: [{ scaleY: motion.blink }] }]}
        >
          <View style={shape(34, 31, 8, 10, { backgroundColor: ink })} />
          <View style={shape(58, 31, 8, 10, { backgroundColor: ink })} />
          <View
            style={shape(35.5, 32.5, 3, 3, { backgroundColor: "#FFFFFF" })}
          />
          <View
            style={shape(59.5, 32.5, 3, 3, { backgroundColor: "#FFFFFF" })}
          />
        </Animated.View>

        {/* Rosy cheeks */}
        <View
          style={shape(25, 44, 11, 6, { backgroundColor: blush, opacity: 0.8 })}
        />
        <View
          style={shape(64, 44, 11, 6, { backgroundColor: blush, opacity: 0.8 })}
        />

        {/* Trunk, curling up happily at the tip and swaying from its root */}
        <Animated.View
          style={[layer(50, 40), { transform: [{ rotate: trunkSway }] }]}
        >
          <View
            style={shape(43.5, 40, 13, 32, { backgroundColor: skinLight }, 6.5)}
          />
          <View
            style={shape(48, 62, 18, 10, { backgroundColor: skinLight }, 5)}
          />
          <View
            style={shape(57, 55, 9, 14, { backgroundColor: skinLight }, 4.5)}
          />
          {/* Trunk wrinkles */}
          <View
            style={shape(46, 50, 8, line / s, { backgroundColor: deep }, 1)}
          />
          <View
            style={shape(46.5, 55, 7, line / s, { backgroundColor: deep }, 1)}
          />
          {/* Nostril at the tip */}
          <View style={shape(59.5, 56.5, 4, 3, { backgroundColor: deep })} />
        </Animated.View>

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
      </Animated.View>

      {sparkle && (
        <>
          <Animated.Text
            style={{
              opacity: twinkleOpacity,
              transform: [{ scale: twinkleScale }],
              position: "absolute",
              right: 0,
              top: -4 * s,
              fontSize: 20 * s,
              lineHeight: 24 * s,
              color: colors.gold,
            }}
          >
            ✦
          </Animated.Text>
          <Animated.Text
            style={{
              // Opposite phase to the big sparkle.
              opacity: motion.twinkle.interpolate(range(1, 0.55)),
              transform: [
                { scale: motion.twinkle.interpolate(range(1.1, 0.75)) },
              ],
              position: "absolute",
              left: 4 * s,
              top: 6 * s,
              fontSize: 10 * s,
              lineHeight: 12 * s,
              color: colors.green,
            }}
          >
            ✦
          </Animated.Text>
        </>
      )}

      {/* Heart that floats up when the elephant cheers */}
      <Animated.Text
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: -6 * s,
          textAlign: "center",
          fontSize: 22 * s,
          lineHeight: 26 * s,
          color: "#E86A92",
          opacity: heartOpacity,
          transform: [{ translateY: heartY }, { scale: heartScale }],
        }}
      >
        ♥
      </Animated.Text>
    </Pressable>
  );
}
