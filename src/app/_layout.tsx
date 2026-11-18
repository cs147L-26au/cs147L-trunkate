import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { loadCompletions } from "../data/completionStore";
import { loadPlanStore } from "../data/planStore";
import { loadSettings } from "../data/settingsStore";
import { syncAllReminders } from "../lib/reminderSync";
import { colors } from "../theme";
// Registers how reminders appear while the app is open.
import "../lib/reminders";

SplashScreen.preventAutoHideAsync();

// Loads plans, reminders, check-offs and settings from Supabase, then reschedules reminders on this
// device. If loading fails (e.g. offline) the app still opens with the defaults.
async function loadAppState() {
  try {
    await Promise.all([loadPlanStore(), loadCompletions(), loadSettings()]);
    await syncAllReminders();
  } catch (e) {
    console.warn("Couldn't load saved data from Supabase:", e);
  }
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadAppState().finally(() => {
      setReady(true);
      SplashScreen.hideAsync();
    });
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="review/done" options={{ gestureEnabled: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
