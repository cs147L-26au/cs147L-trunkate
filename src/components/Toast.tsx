// Renders the current toast (see lib/toast.ts) above the tab bar, sliding up into view.
import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { hideToast, useToast } from "../lib/toast";
import { colors, radius, shadow, weight } from "../theme";

export default function Toast() {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    y.setValue(0);
    Animated.spring(y, { toValue: 1, useNativeDriver: true }).start();
  }, [toast, y]);

  if (!toast) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          bottom: insets.bottom + 96,
          opacity: y,
          transform: [
            {
              translateY: y.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        style={styles.toast}
        onPress={hideToast}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.message}>{toast.message}</Text>
        {toast.action && (
          <Pressable
            onPress={() => {
              toast.action!.onPress();
              hideToast();
            }}
            hitSlop={12}
            accessibilityRole="button"
          >
            <Text style={styles.action}>{toast.action.label}</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 20, right: 20, alignItems: "center" },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: colors.heading,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 18,
    maxWidth: 480,
    ...shadow,
    shadowOpacity: 0.25,
  },
  message: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: weight.medium,
    color: "#FFFFFF",
  },
  action: { fontSize: 15, fontWeight: weight.bold, color: colors.lavender },
});
