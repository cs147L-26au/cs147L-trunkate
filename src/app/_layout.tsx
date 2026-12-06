import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import LoadingScreen from "../components/LoadingScreen";
import SignIn from "../components/SignIn";
import Dialog from "../components/Dialog";
import Toast from "../components/Toast";
import Walkthrough from "../components/Walkthrough";
import { useSettings } from "../data/settingsStore";
import { checkInStep, getPlan } from "../data/planStore";
import { SNOOZE_ACTION, snoozeReminder } from "../lib/reminders";
import { showToast } from "../lib/toast";
import { restoreSession, useSunetId, useWalkthrough } from "../lib/session";
import { colors } from "../theme";
// Registers how reminders appear while the app is open.
import "../lib/reminders";

SplashScreen.preventAutoHideAsync();

// Shows the loading screen while signing back in, then the app, or the sign-in
// screen if nobody is signed in on this device or the account has no first name yet,
// then the walkthrough for a new account right after it signs up.
export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const sunetId = useSunetId();
  const { name } = useSettings();
  const walkthrough = useWalkthrough();
  const inApp = ready && !!sunetId && !!name && !walkthrough;

  // Tapping a reminder opens that goal's check-in; "Remind me in 1 hour" snoozes it instead.
  // Also covers a tap that launched the app, once the app is ready to navigate.
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!inApp || !response) return;
    const { actionIdentifier, notification } = response;
    Notifications.clearLastNotificationResponseAsync?.();
    if (actionIdentifier === SNOOZE_ACTION) {
      // Android leaves a notification up after one of its buttons is pressed, so clear it.
      Notifications.dismissNotificationAsync(notification.request.identifier).catch(
        () => {},
      );
      snoozeReminder(notification.request.content)
        .then(() => showToast("Okay! I’ll remind you again in an hour."))
        .catch(() => showToast("Couldn’t set that reminder. Please try again."));
      return;
    }
    const goalId = notification.request.content.data?.goalId;
    const plan = typeof goalId === "string" ? getPlan(goalId) : undefined;
    if (!plan) return;
    // Ask how today's step went; a goal with no steps at all opens its plan instead.
    router.push(
      checkInStep(plan)
        ? { pathname: "/check-in/[goalId]", params: { goalId: plan.id } }
        : { pathname: "/plan/[goalId]", params: { goalId: plan.id } },
    );
  }, [inApp, response]);

  useEffect(() => {
    // Swap the native splash for the animated loading screen right away, and keep that
    // up for at least a moment so it doesn't just flash.
    SplashScreen.hideAsync();
    const minimum = new Promise((r) => setTimeout(r, 800));
    Promise.all([restoreSession(), minimum]).finally(() => setReady(true));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!ready ? (
        <LoadingScreen title="Getting your goals…" />
      ) : !sunetId || !name ? (
        <SignIn />
      ) : walkthrough ? (
        <Walkthrough />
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
          <Stack.Screen
            name="check-in/done"
            options={{ gestureEnabled: false }}
          />
        </Stack>
      )}
      <Toast />
      <Dialog />
    </SafeAreaProvider>
  );
}
