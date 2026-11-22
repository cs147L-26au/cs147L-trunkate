// Settings tab: each goal's reminder schedule, notification preferences, streaks, account
// and Start over.
import * as Notifications from "expo-notifications";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import {
  Alert,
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
import { useReminders, useSavedPlans } from "../../data/planStore";
import { updateSettings, useSettings } from "../../data/settingsStore";
import { describeSchedule, ensurePermission } from "../../lib/reminders";
import { syncAllReminders } from "../../lib/reminderSync";
import { setWalkthrough, signOut, useSunetId } from "../../lib/session";
import { startOver } from "../../lib/startOver";
import { colors, radius, weight } from "../../theme";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const plans = useSavedPlans();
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
        Alert.alert(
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
    Alert.alert(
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
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {plans.length > 0 && (
          <Section title="Goal schedules">
            {plans.map((p, i) => (
              <GoalScheduleRow
                key={p.id}
                goalId={p.id}
                title={p.goal}
                divider={i > 0}
              />
            ))}
          </Section>
        )}

        <Section title="Notification preferences">
          <Row
            title="Allow notifications"
            right={
              <Toggle
                value={settings.notificationsEnabled && permitted}
                onChange={toggleNotifications}
                label="Allow notifications"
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

        <Section title="Streaks">
          <Row
            title="Show streaks"
            right={
              <Toggle
                value={settings.showStreaks}
                onChange={(on) => updateSettings({ showStreaks: on })}
                label="Show streaks"
              />
            }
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
            title="Show walkthrough again"
            onPress={() => setWalkthrough(true)}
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
              Alert.alert("Sign out?", undefined, [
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

function GoalScheduleRow({
  goalId,
  title,
  divider,
}: {
  goalId: string;
  title: string;
  divider: boolean;
}) {
  const reminders = useReminders(goalId);
  return (
    <Row
      divider={divider}
      title={title}
      subtitle={
        reminders
          ? describeSchedule(reminders.days, reminders.time)
          : "No reminders"
      }
      onPress={() =>
        router.push({
          pathname: "/goal/reminders",
          params: { goalId, mode: "edit" },
        })
      }
    />
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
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
      <View style={styles.rowText}>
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
}: {
  value: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: colors.border, true: colors.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.border}
      accessibilityLabel={label}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.surface,
    alignItems: "center",
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 20, fontWeight: weight.bold, color: colors.text },
  content: { padding: 20, paddingBottom: 32, gap: 26 },
  section: { gap: 12 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: weight.regular,
    color: colors.muted,
  },
  signOut: { gap: 10 },
  signedInAs: {
    fontWeight: weight.light,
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
  rowSubtitle: { fontWeight: weight.light, fontSize: 16, color: colors.muted },
  danger: { color: colors.danger },
});
