// Bottom nav from the design, used as the custom tab bar in app/(tabs)/_layout.tsx.
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, weight } from "../theme";
import { GearIcon, HomeIcon, ListIcon } from "./Icons";

const tabs = [
  { route: "index", label: "Today", Icon: HomeIcon },
  { route: "goals", label: "Goals", Icon: ListIcon },
  { route: "settings", label: "Settings", Icon: GearIcon },
];

export default function TabBar({
  state,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const activeRoute = state.routes[state.index]?.name;

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}
      accessibilityRole="tablist"
    >
      {tabs.map(({ route, label, Icon }) => {
        const target = state.routes.find((r) => r.name === route);
        const active = route === activeRoute;
        return (
          <Pressable
            key={route}
            onPress={() => target && navigateToTab(target.key)}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active, disabled: !target }}
          >
            {/* Icon with its name underneath; the active tab sits in a lavender highlight */}
            <View style={styles.highlight}>
              <View style={[styles.fill, active && styles.fillOn]} />
              <Icon color={active ? colors.primary : colors.text} />
              <Text style={[styles.label, active && styles.activeLabel]}>
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  tab: { flex: 1, alignItems: "center" },
  highlight: {
    alignItems: "center",
    gap: 4,
    minWidth: 84,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  // The lavender highlight is on every tab and only shown on the active one. Android drops
  // a view's rounded corners when its background colour changes, so the colour never does.
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    opacity: 0,
  },
  fillOn: { opacity: 1 },
  label: { fontSize: 13, fontWeight: weight.medium, color: colors.text },
  activeLabel: { color: colors.heading, fontWeight: weight.semibold },
});
