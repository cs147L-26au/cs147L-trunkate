// Settings tab: app preferences only (notifications, quiet hours, streaks, account,
// walkthrough, Start over). Each goal's reminders are on its plan in the Goals tab.
import * as Notifications from "expo-notifications";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import { formatHour } from "../../components/TimePickerModal";
import { updateSettings, useSettings } from "../../data/settingsStore";
import { ensurePermission } from "../../lib/reminders";
import { syncAllReminders } from "../../lib/reminderSync";
import { setWalkthrough, signOut, useSunetId } from "../../lib/session";
import { startOver } from "../../lib/startOver";
import { hidden } from "../../lib/a11y";
import { showDialog } from "../../lib/dialog";
import { colors, radius, weight } from "../../theme";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const sunetId = useSunetId();
  const [permitted, setPermitted] = useState(true);

  // Re-check the system permission whenever this tab is shown (it can change in Settings).
  useFocusEffect(
    useCallback(() => {
      Notifications.getPermissionsAsync().then((p) => setPermitted(p.granted));
    }, []),
  );

  const toggleNotifications = async (on: boolean) => {
    if (on) {
      if (!(await ensurePermission())) {
        showDialog(
          "Notifications are off",
          "Turn on notifications for this app in your phone’s Settings.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }
      setPermitted(true);
    }
    updateSettings({ notificationsEnabled: on });
    await syncAllReminders();
  };

  const confirmStartOver = () =>
    showDialog(
      "Start over?",
      "This deletes all your goals, reminders and progress, and resets your settings. It can’t be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start over",
          style: "destructive",
          // Start over also clears the name, so the app goes back to "What's your first
          // name?" and then opens on Home.
          onPress: startOver,
        },
      ],
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={styles.headerTitle} accessibilityRole="header">
          Settings
        </Text>
        <Section title="Notification preferences">
          <Row
            title="Allow notifications"
            right={
              <Toggle
                value={settings.notificationsEnabled && permitted}
                onChange={toggleNotifications}
                label="Allow notifications"
                hint="Reminders for your goals"
              />
            }
          />
          <Row
            divider
            title="Quiet hours"
            subtitle={`${formatHour(settings.quietHours.start)} – ${formatHour(settings.quietHours.end)}`}
            onPress={() => router.push("/settings/quiet-hours")}
          />
        </Section>

        <Section title="Today">
          <Row
            title="Show streak and week"
            subtitle="The streak count and this week’s days on Today"
            right={
              <Toggle
                value={settings.showStreaks}
                onChange={(on) => updateSettings({ showStreaks: on })}
                label="Show streak and week"
                hint="The streak count and this week’s days on Today"
              />
            }
          />
        </Section>

        <Section title="Help">
          <Row
            title="How Trunkate works"
            subtitle="Steps, streaks, reviews and reminders"
            onPress={() => router.push("/settings/help")}
          />
          <Row
            divider
            title="Show walkthrough again"
            onPress={() => setWalkthrough(true)}
          />
        </Section>

        <Section title="Account">
          <Row
            title="My information"
            subtitle={settings.name.trim() || undefined}
            onPress={() => router.push("/settings/account")}
          />
          <Row
            divider
            title="Start over"
            subtitle="Delete all goals and progress"
            danger
            onPress={confirmStartOver}
          />
        </Section>

        <View style={styles.signOut}>
          <PrimaryButton
            title="Sign out"
            onPress={() =>
              showDialog("Sign out?", undefined, [
                { text: "Cancel", style: "cancel" },
                { text: "Sign out", style: "destructive", onPress: signOut },
              ])
            }
          />
          <Text style={styles.signedInAs}>Signed in as {sunetId}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.group}>{children}</View>
    </View>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  divider?: boolean;
  danger?: boolean;
};

function Row({ title, subtitle, right, onPress, divider, danger }: RowProps) {
  const body = (
    <View style={[styles.row, divider && styles.divider]}>
      {/* A row with a switch is read through the switch (its label and hint), once. */}
      <View style={styles.rowText} {...(right ? hidden : {})}>
        <Text style={[styles.rowTitle, danger && styles.danger]}>{title}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ??
        (onPress ? <ChevronRight color={colors.muted} size={11} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(". ")}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {body}
    </Pressable>
  ) : (
    body
  );
}

function Toggle({
  value,
  onChange,
  label,
  hint,
}: {
  value: boolean;
  onChange: (on: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: colors.border, true: colors.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.border}
      accessibilityLabel={label}
      accessibilityHint={hint}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerTitle: { fontSize: 34, fontWeight: weight.bold, color: colors.heading },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 26 },
  section: { gap: 12 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: weight.semibold,
    color: colors.muted,
  },
  signOut: { gap: 10 },
  signedInAs: {
    fontWeight: weight.regular,
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 18,
    minHeight: 64,
  },
  divider: { borderTopWidth: 1.5, borderTopColor: colors.border },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 17, fontWeight: weight.semibold, color: colors.text },
  rowSubtitle: {
    fontWeight: weight.regular,
    fontSize: 15,
    color: colors.muted,
  },
  danger: { color: colors.danger },
});
