// Time picker for reminder times and quiet hours: hour, minute and AM/PM wheels in a
// bottom sheet with Set and Cancel buttons.
// iOS: the native wheel from @react-native-community/datetimepicker.
// Android: the system picker is a plain dialog, so WheelTimePicker draws the same wheels.
import RNDateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, weight } from "../theme";
import PrimaryButton from "./PrimaryButton";
import WheelTimePicker from "./WheelTimePicker";

export type TimeOfDay = { hour: number; minute: number }; // 24-hour clock

type Props = {
  visible: boolean;
  value: TimeOfDay;
  onSelect: (time: TimeOfDay) => void;
  onClose: () => void;
};

export const formatTime = ({ hour, minute }: TimeOfDay) =>
  `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;

// Shorter form that drops ":00" — "10 PM", "7:30 AM".
export const formatHour = ({ hour, minute }: TimeOfDay) =>
  `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${hour < 12 ? "AM" : "PM"}`;

const toDate = ({ hour, minute }: TimeOfDay) => {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
};
const fromDate = (d: Date): TimeOfDay => ({
  hour: d.getHours(),
  minute: d.getMinutes(),
});

export default function TimePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      // Android: the dimmed backdrop also covers the status bar and the bottom bar.
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close time picker"
      />
      {/* Mounted fresh each time the sheet opens, so the wheels start at `value`. */}
      {visible && (
        <Sheet value={value} onSelect={onSelect} onCancel={onClose} />
      )}
    </Modal>
  );
}

type SheetProps = {
  value: TimeOfDay;
  onSelect: (time: TimeOfDay) => void;
  onCancel: () => void;
};

function Sheet({ value, onSelect, onCancel }: SheetProps) {
  const insets = useSafeAreaInsets();
  const [time, setTime] = useState(value);

  return (
    <View
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
      accessibilityViewIsModal
      onAccessibilityEscape={onCancel}
    >
      {Platform.OS === "android" ? (
        <WheelTimePicker value={time} onChange={setTime} />
      ) : (
        <RNDateTimePicker
          mode="time"
          display="spinner"
          themeVariant="light"
          textColor={colors.text}
          value={toDate(time)}
          onValueChange={(_, d) => setTime(fromDate(d))}
          style={styles.picker}
          accessibilityLabel="Time"
        />
      )}
      <PrimaryButton
        title="Set"
        accessibilityHint={`Sets the time to ${formatTime(time)}`}
        onPress={() => onSelect(time)}
      />
      <Pressable
        onPress={onCancel}
        hitSlop={8}
        style={styles.cancel}
        accessibilityRole="button"
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(28, 26, 46, 0.35)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  // A set width keeps the native wheels centred when the window is wide (iPad, or the
  // iPhone app on a Mac through TestFlight): stretched across it, iOS draws them from the
  // left edge.
  picker: { width: 320, alignSelf: "center", marginBottom: 12 },
  cancel: { alignSelf: "center", marginTop: 16, paddingVertical: 4 },
  cancelText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.muted,
  },
});
