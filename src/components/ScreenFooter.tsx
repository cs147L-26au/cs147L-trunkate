// White bar pinned to the bottom of a screen that holds the main action.
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";
import PrimaryButton from "./PrimaryButton";

type Props = { title: string; onPress: () => void };

export default function ScreenFooter({ title, onPress }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
    >
      <PrimaryButton title={title} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
});
