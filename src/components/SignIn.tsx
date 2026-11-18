// Shown until someone signs in. An account is just a SUNET ID (no password).
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { signIn } from "../lib/session";
import { colors, radius } from "../theme";
import Mascot from "./Mascot";
import PrimaryButton from "./PrimaryButton";

// SUNet IDs are 3–8 letters and digits.
const isValid = (id: string) => /^[a-z0-9]{3,8}$/i.test(id.trim());

export default function SignIn() {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!isValid(id) || busy) return;
    setBusy(true);
    await signIn(id);
  };

  return (
    <View style={styles.screen}>
      <Mascot size={120} />
      <Text style={styles.title}>Welcome to Trunkate</Text>
      <TextInput
        style={styles.input}
        value={id}
        onChangeText={setId}
        onSubmitEditing={submit}
        placeholder="SUNet ID"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        accessibilityLabel="SUNet ID"
      />
      <PrimaryButton
        title={busy ? "Signing in…" : "Sign in"}
        onPress={submit}
        disabled={!isValid(id) || busy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "stretch",
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.heading,
    textAlign: "center",
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: colors.text,
  },
});
