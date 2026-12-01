// Quiet hours: reminders scheduled inside this window arrive without sound.
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Clock } from "../../components/Icons";
import PrimaryButton from "../../components/PrimaryButton";
import ScreenHeader from "../../components/ScreenHeader";
import TimePickerModal, {
  formatTime,
  type TimeOfDay,
} from "../../components/TimePickerModal";
import { getSettings, updateSettings } from "../../data/settingsStore";
import { syncAllReminders } from "../../lib/reminderSync";
import { hidden } from "../../lib/a11y";
import { colors, radius, weight } from "../../theme";

type Which = "start" | "end";

export default function QuietHours() {
  const insets = useSafeAreaInsets();
  const [hours, setHours] = useState(getSettings().quietHours);
  const [picking, setPicking] = useState<Which | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    updateSettings({ quietHours: hours });
    await syncAllReminders(); // re-check which reminders fall in quiet hours
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Quiet hours" />

      <View style={styles.content}>
        <TimeField
          label="Starts"
          time={hours.start}
          onPress={() => setPicking("start")}
        />
        <TimeField
          label="Ends"
          time={hours.end}
          onPress={() => setPicking("end")}
        />
        <Text style={styles.hint}>
          Reminders set during quiet hours still show up, just without sound.
        </Text>
      </View>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        <PrimaryButton
          title={busy ? "Saving…" : "Save"}
          disabled={busy}
          onPress={save}
        />
      </View>

      <TimePickerModal
        visible={picking !== null}
        value={picking ? hours[picking] : hours.start}
        onSelect={(t) => {
          if (picking) setHours((h) => ({ ...h, [picking]: t }));
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </View>
  );
}

function TimeField({
  label,
  time,
  onPress,
}: {
  label: string;
  time: TimeOfDay;
  onPress: () => void;
}) {
  return (
    <View>
      <Text style={styles.label} {...hidden}>
        {label}
      </Text>
      <Pressable
        style={styles.field}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Quiet hours ${label.toLowerCase()} at ${formatTime(time)}`}
        accessibilityHint="Opens a time picker"
      >
        <Text style={styles.fieldText}>{formatTime(time)}</Text>
        <Clock size={24} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 8, gap: 22 },
  label: {
    fontSize: 17,
    fontWeight: weight.medium,
    color: colors.text,
    marginBottom: 12,
  },
  field: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldText: { fontSize: 18, fontWeight: weight.medium, color: colors.text },
  hint: { fontSize: 14, fontWeight: weight.regular, color: colors.muted },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
