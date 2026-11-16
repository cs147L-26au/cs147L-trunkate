// Bottom nav from the design, used as the custom tab bar in app/(tabs)/_layout.tsx.
// Settings has no screen yet, so its tab is a placeholder.
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";
import { GearIcon, HomeIcon, ListIcon } from "./Icons";

const tabs = [
  { route: "upcoming", label: "Upcoming", Icon: ListIcon },
  { route: "index", label: "Home", Icon: HomeIcon },
  { route: "settings", label: "Settings", Icon: GearIcon },
];

export default function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const activeRoute = state.routes[state.index]?.name;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      {tabs.map(({ route, label, Icon }) => {
        const target = state.routes.find((r) => r.name === route);
        const active = route === activeRoute;
        return (
          <Pressable
            key={route}
            onPress={() => target && navigateToTab(target.key)}
            style={[styles.tab, active && styles.active]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled: !target }}
          >
            <Icon color={active ? colors.primary : colors.text} />
            <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: radius.pill,
  },
  active: { backgroundColor: colors.lavender },
  label: { fontSize: 15, fontWeight: "500", color: colors.text },
  activeLabel: { color: colors.primary },
});
