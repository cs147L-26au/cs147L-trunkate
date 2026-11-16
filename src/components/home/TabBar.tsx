// Bottom nav from the design. Only Home exists so far; the other tabs are placeholders.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius } from "../../theme";
import { GearIcon, HomeIcon, ListIcon } from "../Icons";

export default function TabBar() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <Pressable style={styles.tab}>
        <ListIcon />
        <Text style={styles.label}>Upcoming</Text>
      </Pressable>
      <Pressable style={[styles.tab, styles.active]}>
        <HomeIcon />
        <Text style={[styles.label, styles.activeLabel]}>Home</Text>
      </Pressable>
      <Pressable style={styles.tab}>
        <GearIcon />
        <Text style={styles.label}>Settings</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.pill,
  },
  active: { backgroundColor: colors.lavender },
  label: { fontSize: 16, fontWeight: "500", color: colors.text },
  activeLabel: { color: colors.primary },
});
