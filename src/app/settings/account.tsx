// Account: the signed-in SUNet ID, the name used in the Home greeting (saved to Supabase
// when you finish typing) and Sign out.
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenHeader from "../../components/ScreenHeader";
import PrimaryButton from "../../components/PrimaryButton";
import { getSettings, updateSettings } from "../../data/settingsStore";
import { signOut, useSunetId } from "../../lib/session";
import { colors, radius } from "../../theme";

export default function Account() {
  const sunetId = useSunetId();
  const [name, setName] = useState(getSettings().name);
  const save = () => updateSettings({ name: name.trim() });

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Account" plain />
      <View style={styles.center}>
        <Mascot size={110} />
        <Text style={styles.label}>Your name</Text>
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
          accessibilityLabel="Your name"
        />
        <Text style={styles.note}>Shown in the greeting on Home.</Text>
        <Text style={[styles.note, { marginTop: 24 }]}>
          Signed in as {sunetId}
        </Text>
        <View style={styles.signOut}>
          <PrimaryButton title="Sign out" onPress={signOut} />
        </View>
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
    fontWeight: "700",
    color: colors.heading,
    marginTop: 12,
  },
  input: {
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
  note: { fontSize: 15, color: colors.muted, textAlign: "center" },
  signOut: { alignSelf: "stretch" },
});
