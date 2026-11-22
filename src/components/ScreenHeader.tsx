import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, weight } from "../theme";
import { ChevronLeft } from "./Icons";

// `plain` drops the white bar and divider so the header sits on the screen background.
type Props = { title: string; plain?: boolean };

export default function ScreenHeader({ title, plain = false }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.header,
        plain && styles.plain,
        { paddingTop: insets.top + 12 },
      ]}
    >
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        style={styles.back}
        accessibilityLabel="Go back"
      >
        <ChevronLeft />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.surface,
    alignItems: "center",
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  plain: { backgroundColor: "transparent", borderBottomWidth: 0 },
  back: {
    position: "absolute",
    left: 24,
    bottom: 22,
  },
  title: {
    fontSize: 20,
    fontWeight: weight.bold,
    color: colors.text,
  },
});
