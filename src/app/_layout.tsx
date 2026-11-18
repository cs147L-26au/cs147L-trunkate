import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import SignIn from "../components/SignIn";
import { useSettings } from "../data/settingsStore";
import { restoreSession, useSunetId } from "../lib/session";
import { colors } from "../theme";
// Registers how reminders appear while the app is open.
import "../lib/reminders";

SplashScreen.preventAutoHideAsync();

// Keeps the splash screen up while signing back in, then shows the app, or the sign-in
// screen if nobody is signed in on this device or the account has no first name yet.
export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const sunetId = useSunetId();
  const { name } = useSettings();

  useEffect(() => {
    restoreSession().finally(() => {
      setReady(true);
      SplashScreen.hideAsync();
    });
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!sunetId || !name ? (
        <SignIn />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen
            name="review/done"
            options={{ gestureEnabled: false }}
          />
        </Stack>
      )}
    </SafeAreaProvider>
  );
}
