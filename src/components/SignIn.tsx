// Shown until someone signs in (an account is just a SUNet ID, no password), then asks
// for a first name if the account doesn't have one yet (first sign-in or after Start over).
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { updateSettings } from "../data/settingsStore";
import { signIn, useSunetId } from "../lib/session";
import { colors, radius, weight } from "../theme";
import LoadingScreen from "./LoadingScreen";
import Mascot from "./Mascot";
import PrimaryButton from "./PrimaryButton";

// SUNet IDs are 3–8 letters and digits.
const isValid = (id: string) => /^[a-z0-9]{3,8}$/i.test(id.trim());

export default function SignIn() {
  const signedIn = useSunetId() != null;
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = signedIn ? value.trim().length > 0 : isValid(value);

  const submit = async () => {
    if (!valid || busy) return;
    if (signedIn) return updateSettings({ name: value.trim() });
    setBusy(true);
    await signIn(value);
    setBusy(false);
    setValue("");
  };

  if (busy) return <LoadingScreen title="Loading your goals…" />;

  return (
    <View style={styles.screen}>
      <View style={styles.mascot}>
        <Mascot size={120} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {signedIn ? "What’s your first name?" : "Welcome to Trunkate"}
      </Text>
      <TextInput
        key={signedIn ? "name" : "sunet"}
        style={styles.input}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={submit}
        placeholder={signedIn ? "First name" : "SUNet ID"}
        placeholderTextColor={colors.muted}
        autoCapitalize={signedIn ? "words" : "none"}
        autoCorrect={false}
        autoFocus={signedIn}
        maxLength={signedIn ? 30 : 8}
        returnKeyType={signedIn ? "done" : "go"}
        accessibilityLabel={signedIn ? "First name" : "SUNet ID"}
        accessibilityHint={
          signedIn ? undefined : "3 to 8 letters and numbers, no password"
        }
      />
      <PrimaryButton
        title={signedIn ? "Get started" : "Sign in"}
        onPress={submit}
        disabled={!valid || busy}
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
  mascot: { alignItems: "center" },
  title: {
    fontSize: 28,
    fontWeight: weight.bold,
    color: colors.heading,
    textAlign: "center",
  },
  input: {
    fontWeight: weight.regular,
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
