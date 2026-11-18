// Settings tab: each goal's reminder schedule, notification preferences, streaks and account.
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
import { formatHour } from "../../components/TimePickerModal";
import { goals } from "../../data/mockData";
import { useReminders, useSavedPlans } from "../../data/planStore";
import { updateSettings, useSettings } from "../../data/settingsStore";
import { describeSchedule, ensurePermission } from "../../lib/reminders";
import { syncAllReminders } from "../../lib/reminderSync";
import { colors, radius } from "../../theme";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const plans = useSavedPlans();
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

  const allGoals = [
    ...plans.map((p) => ({ id: p.id, title: p.goal })),
    ...goals.map((g) => ({ id: g.id, title: g.title })),
  ];

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Section title="Goal schedules">
          {allGoals.map((g, i) => (
            <GoalScheduleRow
              key={g.id}
              goalId={g.id}
              title={g.title}
              divider={i > 0}
            />
          ))}
        </Section>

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
            title="Account"
            onPress={() => router.push("/settings/account")}
          />
        </Section>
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
};

function Row({ title, subtitle, right, onPress, divider }: RowProps) {
  const body = (
    <View style={[styles.row, divider && styles.divider]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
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
  headerTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  content: { padding: 20, paddingBottom: 32, gap: 26 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "500", color: colors.muted },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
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
  rowTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
  rowSubtitle: { fontSize: 16, color: colors.muted },
});
