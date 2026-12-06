// Check-in, opened by tapping a reminder: "Did you finish today's step?"
// - Yes, done!       → checks the step off for today and shows Nice work.
// - Not today        → a sheet offering a 5-minute version, a nudge later, or moving it.
// - Remind me later  → one more reminder in an hour.
// Check-ins are the same ones Today's checklist makes, so the streak and the
// crossed-out row there update too.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Mascot from "../../components/Mascot";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import { checkOffStep, todayStep } from "../../data/checkOff";
import {
  checkInFor,
  setCheckIn,
  useCompletions,
  type CheckInKind,
} from "../../data/completionStore";
import {
  commitmentLabel,
  checkInStep,
  usePlan,
} from "../../data/planStore";
import { addDays, startOfDay, toISODate } from "../../lib/dates";
import { SHORT_VERSION_MINUTES } from "../../lib/progress";
import { goHome } from "../../lib/navigation";
import { remindLater } from "../../lib/reminders";
import { showToast } from "../../lib/toast";
import { hidden } from "../../lib/a11y";
import { colors, radius, shadow, weight } from "../../theme";

export default function CheckIn() {
  const insets = useSafeAreaInsets();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const plan = usePlan(goalId);
  const completions = useCompletions();
  // Today's step, or the one already checked off today (same as the Today row).
  const step = plan
    ? (todayStep(plan, completions) ?? checkInStep(plan))
    : undefined;
  const [sheetOpen, setSheetOpen] = useState(false);
  // Smaller elephant on short phones (iPhone SE, mini), so the page usually fits.
  const { height } = useWindowDimensions();
  const mascotSize = height < 750 ? 100 : 150;

  if (!plan || !step) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Check in" />
        <View style={styles.center}>
          <Mascot size={120} />
          <Text style={styles.note}>Nothing to check in on for this goal.</Text>
          <PrimaryButton title="Back to home" onPress={goHome} />
        </View>
      </View>
    );
  }

  const today = toISODate(new Date());
  const already = checkInFor(completions, plan.id, today)?.kind;

  // Moves since Monday, across all goals, for the note at the bottom of the sheet.
  const now = startOfDay(new Date());
  const monday = toISODate(addDays(now, -((now.getDay() + 6) % 7)));
  const movedThisWeek = completions.filter(
    (c) => c.kind === "moved" && c.date >= monday,
  ).length;

  const finish = (kind: Extract<CheckInKind, "done" | "short">) => {
    // A full check-off also marks the step complete on Goals (data/checkOff.ts).
    if (kind === "done") checkOffStep(plan.id, step.id);
    else setCheckIn(plan.id, kind);
    setSheetOpen(false);
    router.replace({ pathname: "/check-in/done", params: { goalId: plan.id, kind } });
  };

  const later = async () => {
    setSheetOpen(false);
    await remindLater(plan.id, plan.goal, step.title).catch(() => {});
    showToast("Okay! I’ll remind you again in an hour.");
    goHome();
  };

  const move = () => {
    setCheckIn(plan.id, "moved");
    setSheetOpen(false);
    showToast("Moved to tomorrow. Your streak is safe.", {
      label: "Undo",
      onPress: () => setCheckIn(plan.id, null),
    });
    goHome();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Check in" />

      {/* Centered when it fits; scrolls above the fixed buttons when the step is long. */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Mascot size={mascotSize} />
        <Text style={styles.question} accessibilityRole="header">
          Did you finish today’s step?
        </Text>
        <View
          style={styles.step}
          accessible
          accessibilityLabel={[
            `Today’s step: ${step.title}`,
            step.detail,
            `${plan.goal}, ${commitmentLabel(plan)}`,
          ]
            .filter(Boolean)
            .join(". ")}
        >
          <Text style={styles.stepTitle}>{step.title}</Text>
          {step.detail ? <Text style={styles.stepDetail}>{step.detail}</Text> : null}
          <Text style={styles.stepMeta}>
            {plan.goal} · {commitmentLabel(plan)}
          </Text>
        </View>
        {already === "done" || already === "short" ? (
          <Text style={styles.already}>You already checked this off today.</Text>
        ) : already === "moved" ? (
          <Text style={styles.already}>You moved this to tomorrow.</Text>
        ) : null}
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <PrimaryButton title="Yes, done!" onPress={() => finish("done")} />
        <PrimaryButton title="Not today" variant="secondary" onPress={() => setSheetOpen(true)} />
        <PrimaryButton title="Remind me later" variant="secondary" onPress={later} />
      </View>

      <NotTodaySheet
        visible={sheetOpen}
        movedThisWeek={movedThisWeek}
        onShort={() => finish("short")}
        onLater={later}
        onMove={move}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

// How far (px) or how fast (px/ms) a downward drag must go to close the sheet.
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 0.8;

function NotTodaySheet({
  visible,
  movedThisWeek,
  onShort,
  onLater,
  onMove,
  onClose,
}: {
  visible: boolean;
  movedThisWeek: number;
  onShort: () => void;
  onLater: () => void;
  onMove: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const offscreen = Dimensions.get("window").height;
  // Two offsets push the sheet down, added together:
  // - `y` animates sliding open, springing back and sliding closed.
  // - `drag` is how far the finger has pulled it, kept in React state so the sheet
  //   re-renders on every finger move. (Setting the animated value from the drag
  //   wasn't redrawn on the phone, so the sheet didn't follow the finger.)
  const y = useRef(new Animated.Value(offscreen)).current;
  const [drag, setDrag] = useState(0);

  // Slide up each time it opens.
  useEffect(() => {
    if (!visible) return;
    y.setValue(offscreen);
    Animated.spring(y, { toValue: 0, bounciness: 0, speed: 16, useNativeDriver: false }).start();
  }, [visible, y, offscreen]);

  const slideDownThen = (done: () => void) =>
    Animated.timing(y, { toValue: offscreen, duration: 220, useNativeDriver: false }).start(() => done());

  // Drag the sheet down (from the sheet or the dimmed space above it) to close it, using react-native-gesture-handler (touches are
  // tracked natively, which works inside a Modal where PanResponder didn't).
  // It only starts after the finger moves 10 points down, so taps on the buttons
  // and links still work, and a sideways move cancels it.
  // Where the sheet was when the finger took over. It can be part-way up if you
  // grab it while it's still sliding open.
  const startY = useRef(0);
  const pan = usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    activeOffsetY: 10,
    failOffsetX: [-20, 20],
    // Stop the slide-open (or spring-back) where it is, so the sheet doesn't jump.
    onActivate: () => y.stopAnimation((v) => (startY.current = v)),
    // `drag` is added to that spot; it can go up as far as fully open, never above.
    onUpdate: (e) => setDrag(Math.max(-startY.current, e.translationY)),
    onDeactivate: (e) => {
      // Hand the sheet's final spot over to the animation, then finish from there.
      const at = Math.max(0, startY.current + e.translationY);
      y.setValue(at);
      setDrag(0);
      if (at > DISMISS_DISTANCE || e.velocityY / 1000 > DISMISS_VELOCITY)
        slideDownThen(onClose);
      else Animated.spring(y, { toValue: 0, bounciness: 4, useNativeDriver: false }).start();
    },
  });

  // The backdrop fades as the sheet is dragged down.
  const backdropOpacity = y.interpolate({
    inputRange: [0, 300],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    // animationType="none": the sheet and the dimming animate themselves. With the
    // Modal's own fade, the phone ignores touches until that fade finishes, so the
    // sheet couldn't be grabbed while it was still sliding up.
    <Modal
      visible={visible}
      transparent
      animationType="none"
      // Android: the dimmed backdrop also covers the status bar and the bottom bar.
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Gestures inside a Modal need their own root view. */}
      <GestureHandlerRootView style={{ flex: 1 }}>
      {/* The drag covers the whole screen: the sheet and the dimmed space above it. */}
      <GestureDetector gesture={pan}>
      <View style={{ flex: 1 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
        <Pressable
          style={[styles.backdrop, { opacity: Math.min(1, Math.max(0, 1 - drag / 300)) }]}
          onPress={() => slideDownThen(onClose)}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
      </Animated.View>
      <View style={styles.sheetSpacer} pointerEvents="box-none" />
      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, 20),
            transform: [{ translateY: y }, { translateY: drag }],
          },
        ]}
        // Screen readers stay in the sheet; the iOS escape gesture closes it.
        accessibilityViewIsModal
        onAccessibilityEscape={() => slideDownThen(onClose)}
      >
        <View style={styles.handle} {...hidden} />
        <Text style={styles.sheetTitle} accessibilityRole="header">
          That’s okay.
        </Text>
        <View style={styles.sheetMascot}>
          <Mascot size={72} />
        </View>
        <Text style={styles.sheetText}>Want a smaller step today, or move it once?</Text>

        <PrimaryButton title={`Do a ${SHORT_VERSION_MINUTES}-min version`} onPress={onShort} />
        <Pressable
          onPress={onLater}
          hitSlop={12}
          style={styles.link}
          accessibilityRole="button"
          accessibilityHint="Reminds you again in an hour"
        >
          <Text style={styles.linkText}>I’ll do it later</Text>
        </Pressable>
        <Pressable onPress={onMove} hitSlop={12} style={styles.link} accessibilityRole="button">
          <Text style={styles.linkText}>Move to tomorrow</Text>
        </Pressable>

        <Text style={styles.moved}>
          {movedThisWeek === 0
            ? "You haven’t moved any steps this week."
            : `You’ve moved ${movedThisWeek} step${movedThisWeek === 1 ? "" : "s"} this week.`}
        </Text>
      </Animated.View>
      </View>
      </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const SHEET_GAP = 18;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 18,
  },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 18,
  },
  question: {
    fontSize: 26,
    fontWeight: weight.bold,
    color: colors.heading,
    textAlign: "center",
    marginTop: 8,
  },
  step: {
    alignSelf: "stretch",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 18,
    gap: 4,
    ...shadow,
  },
  stepTitle: { fontSize: 18, fontWeight: weight.semibold, color: colors.text },
  stepDetail: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  stepMeta: { fontSize: 14, fontWeight: weight.medium, color: colors.primary, marginTop: 2 },
  already: { fontSize: 14, fontWeight: weight.medium, color: colors.green },
  note: { fontSize: 16, color: colors.muted, textAlign: "center" },
  actions: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(28, 26, 46, 0.35)" },
  sheetSpacer: { flex: 1 }, // pushes the sheet to the bottom
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 20,
    paddingTop: 10,
    // One gap between every item, so the title, elephant, text, button and links
    // are evenly spaced. Items below carry no margins of their own.
    gap: SHEET_GAP,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  sheetTitle: { fontSize: 24, fontWeight: weight.bold, color: colors.heading },
  sheetMascot: { alignItems: "center" },
  sheetText: {
    fontSize: 16,
    fontWeight: weight.regular,
    color: colors.text,
    textAlign: "center",
  },
  link: { alignSelf: "center" },
  linkText: { fontSize: 16, fontWeight: weight.semibold, color: colors.primary },
  moved: {
    fontSize: 13,
    fontWeight: weight.regular,
    color: colors.muted,
    textAlign: "center",
  },
});
