import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../../theme";
import Card from "../Card";
import { ChevronRight } from "../Icons";
import Mascot from "../Mascot";

type Props = {
  title: string; // the goal
  milestones: string[]; // labels, starting point first
  currentIndex: number;
  progressLabel: string; // "2.5 h of 15 h"
  onPress?: () => void; // opens the goal's plan
};

const NODE_ROW_TOP = 44; // space above the track for the mascot / sparkle

export default function JourneyCard({
  title,
  milestones,
  currentIndex,
  progressLabel,
  onPress,
}: Props) {
  const count = milestones.length;
  // Each milestone sits in the centre of an equal-width column.
  const center = (i: number) => `${((i + 0.5) / count) * 100}%` as const;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${title}. Time put in: ${progressLabel}. ${
        currentIndex >= count - 1
          ? "Every milestone reached"
          : `${currentIndex} of ${count - 1} milestones reached, next at ${milestones[currentIndex + 1]}`
      }.`}
      accessibilityHint={onPress ? "Opens the plan" : undefined}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {onPress && <ChevronRight size={14} />}
          </View>
          {/* Says what the number measures: time put in so far vs. the whole plan. */}
          <Text style={styles.progress}>Time put in: {progressLabel}</Text>
        </View>

        <View>
          {/* Track: grey line across, green line up to the current milestone */}
          <View style={[styles.track, { left: center(0), right: center(0) }]} />
          <View
            style={[
              styles.track,
              styles.trackDone,
              {
                left: center(0),
                width: `${(currentIndex / count) * 100}%` as const,
              },
            ]}
          />

          <View style={styles.row}>
            {milestones.map((label, i) => {
              const passed = i <= currentIndex;
              return (
                <View key={i} style={styles.column}>
                  <View style={styles.above}>
                    {i === currentIndex && <Mascot size={40} />}
                    {i === count - 1 && <Text style={styles.sparkle}>✦</Text>}
                  </View>
                  <Node
                    state={
                      i < currentIndex
                        ? "done"
                        : i === currentIndex
                          ? "current"
                          : "todo"
                    }
                  />
                  <Text
                    style={[styles.label, passed && styles.labelPassed]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

function Node({ state }: { state: "done" | "current" | "todo" }) {
  if (state === "current") {
    return (
      <View style={styles.halo}>
        <View style={[styles.node, { backgroundColor: colors.primary }]} />
      </View>
    );
  }
  return (
    <View style={styles.haloSpacer}>
      <View
        style={[
          styles.node,
          state === "done"
            ? { backgroundColor: colors.green }
            : {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 3,
              },
        ]}
      />
    </View>
  );
}

const HALO = 30;

const styles = StyleSheet.create({
  card: { paddingBottom: 16 },
  header: { gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: {
    flexShrink: 1,
    fontSize: 20,
    fontWeight: weight.semibold,
    color: colors.heading,
  },
  progress: { fontSize: 14, fontWeight: weight.medium, color: colors.muted },
  row: { flexDirection: "row" },
  column: { flex: 1, alignItems: "center" },
  above: {
    height: NODE_ROW_TOP,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  sparkle: { fontSize: 18, color: colors.primary, marginBottom: 14 },
  track: {
    position: "absolute",
    top: NODE_ROW_TOP + HALO / 2 - 4,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  trackDone: { backgroundColor: colors.green },
  halo: {
    width: HALO,
    height: HALO,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  haloSpacer: {
    width: HALO,
    height: HALO,
    alignItems: "center",
    justifyContent: "center",
  },
  node: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  label: {
    fontWeight: weight.regular,
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
  },
  labelPassed: { color: colors.text, fontWeight: weight.semibold },
});
