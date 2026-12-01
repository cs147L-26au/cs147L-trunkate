// My information: the first name used in the Home greeting, saved to Supabase when you
// finish typing. Sign out is on the Settings tab.
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenHeader from "../../components/ScreenHeader";
import { getSettings, updateSettings } from "../../data/settingsStore";
import { hidden } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";

export default function Account() {
  const [name, setName] = useState(getSettings().name);
  // An empty name isn't saved (it would send you back to the first-time name prompt).
  const save = () => {
    if (name.trim()) updateSettings({ name: name.trim() });
    else setName(getSettings().name);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="My information" />
      <View style={styles.center}>
        <Mascot size={110} />
        <Text style={styles.label} {...hidden}>
          First name
        </Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          onEndEditing={save}
          onSubmitEditing={save}
          placeholder="What should we call you?"
          placeholderTextColor={colors.muted}
          autoCapitalize="words"
          returnKeyType="done"
          maxLength={30}
          accessibilityLabel="First name"
          accessibilityHint="Shown in the greeting on Today"
        />
        <Text style={styles.note} {...hidden}>
          Shown in the greeting on Home.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  label: {
    fontSize: 17,
    fontWeight: weight.semibold,
    color: colors.heading,
    marginTop: 12,
  },
  input: {
    fontWeight: weight.regular,
    alignSelf: "stretch",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: colors.text,
  },
  note: {
    fontWeight: weight.regular,
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
  },
});
