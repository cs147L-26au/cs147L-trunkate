// Walkthrough: four swipeable slides shown once to a new account, right after signing up
// (after the first-name prompt). Settings → "Show walkthrough again" brings it back. The pictures are
// the app's own cards with sample content, so they look exactly like the real thing.
// Screen readers only see the slide in view, hear each new slide read out, and skip the
// sample pictures (except the checklist on slide 3, which you can try).
import { useRef, useState, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings } from "../data/settingsStore";
import { setWalkthrough } from "../lib/session";
import { announce, hidden } from "../lib/a11y";
import { colors, radius, weight } from "../theme";
import JourneyCard from "./home/JourneyCard";
import type { CheckInKind } from "../data/completionStore";
import TodayChecklist from "./home/TodayChecklist";
import Mascot from "./Mascot";
import PrimaryButton from "./PrimaryButton";
import NextStepCard from "./upcoming/NextStepCard";

const finish = () => setWalkthrough(false);

// The one interactive picture: the real Today checklist with a sample step to try.
function TryCheckOff() {
  const [checkIn, setCheckIn] = useState<CheckInKind | undefined>();
  return (
    <View style={styles.picture}>
      <TodayChecklist
        items={[
          {
            key: "sample",
            title: "Run 1 mile",
            detail: "An easy run/walk around your loop.",
            goal: "Run a half marathon",
            duration: "30 min",
            checkIn,
            onToggle: () => setCheckIn(checkIn ? undefined : "done"),
            onShort: () => setCheckIn("short"),
            onMove: () => setCheckIn("moved"),
          },
        ]}
      />
      <Text style={styles.tryIt} accessibilityLiveRegion="polite">
        {checkIn ? "Nice! That’s how it works." : "Try it: tap the step"}
      </Text>
    </View>
  );
}

export default function Walkthrough() {
  const { name } = useSettings();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);

  // `decorative` pictures are sample cards, hidden from screen readers.
  const slides: {
    title: string;
    body: string;
    picture: ReactNode;
    decorative?: boolean;
  }[] = [
    {
      title: `Hi ${name}, welcome to Trunkate`,
      body: "Big goals feel easier one small step at a time. I’ll help you take them.",
      picture: <Mascot size={170} />,
      decorative: true,
    },
    {
      title: "Tell me your goal",
      body: "Share a goal, a deadline (or none, for a habit) and how much time a day you can give. I’ll turn it into small steps you can edit.",
      picture: (
        <View style={styles.picture}>
          <NextStepCard
            number={1}
            weeks="Week 1"
            title="Get your running gear"
            detail="Running shoes, a running app and a 1-mile loop."
          />
          <NextStepCard
            number={2}
            weeks="Weeks 2–4"
            title="Run/walk 1 mile"
            detail="Run/walk 1 mile, 3 times a week."
          />
        </View>
      ),
      decorative: true,
    },
    {
      title: "Check off today’s step",
      body: "Tap your step once you’ve done it. Short on time? Tap ⋯ for a 5-minute version or move it to tomorrow.",
      picture: <TryCheckOff />,
    },
    {
      title: "Watch your journey grow",
      body: "Every check-off adds time to your journey and builds your streak. At the end of the week, we’ll review and tune your plan together.",
      picture: (
        <View style={styles.picture}>
          <JourneyCard
            title="Run a half marathon"
            milestones={["Start", "3 h", "11 h", "20 h", "30 h"]}
            currentIndex={2}
            progressLabel="12 h of 30 h"
          />
        </View>
      ),
      decorative: true,
    },
  ];
  const last = page === slides.length - 1;

  const goTo = (i: number) => {
    if (i === page) return;
    setPage(i);
    announce(
      `Page ${i + 1} of ${slides.length}. ${slides[i].title}. ${slides[i].body}`,
    );
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    goTo(Math.round(e.nativeEvent.contentOffset.x / width));
  const next = () => {
    if (last) return finish();
    scrollRef.current?.scrollTo({ x: (page + 1) * width, animated: true });
    goTo(page + 1);
  };

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 },
      ]}
    >
      <View style={styles.top}>
        {!last && (
          <Pressable
            onPress={finish}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip walkthrough"
          >
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        style={styles.pager}
      >
        {slides.map((slide, i) => (
          <View
            key={slide.title}
            style={[styles.slide, { width }]}
            // Slides scrolled out of view stay hidden from screen readers.
            {...(i === page ? {} : hidden)}
          >
            <View
              style={styles.pictureArea}
              {...(slide.decorative ? hidden : {})}
            >
              {slide.picture}
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {slide.title}
            </Text>
            <Text style={styles.body}>{slide.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View
        style={styles.dots}
        accessible
        accessibilityLabel={`Page ${page + 1} of ${slides.length}`}
      >
        {slides.map((slide, i) => (
          <View
            key={slide.title}
            style={[styles.dot, i === page && styles.dotActive]}
          />
        ))}
      </View>
      <View style={styles.footer}>
        <PrimaryButton title={last ? "Let’s go" : "Next"} onPress={next} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { height: 28, alignItems: "flex-end", paddingHorizontal: 24 },
  skip: { fontSize: 17, fontWeight: weight.medium, color: colors.primary },
  pager: { flex: 1 },
  slide: { paddingHorizontal: 24, justifyContent: "center", gap: 14 },
  pictureArea: {
    height: 260,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  picture: { alignSelf: "stretch", gap: 12 },
  tryIt: {
    fontWeight: weight.regular,
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: weight.bold,
    color: colors.heading,
    textAlign: "center",
  },
  body: {
    fontWeight: weight.regular,
    fontSize: 17,
    lineHeight: 24,
    color: colors.muted,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  dotActive: { width: 24, backgroundColor: colors.primary },
  footer: { paddingHorizontal: 24 },
});
