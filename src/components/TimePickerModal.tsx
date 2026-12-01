// Time picker for reminder times and quiet hours, using the native wheel from
// @react-native-community/datetimepicker (hour, minute and AM/PM wheels).
// iOS: the wheel sits in a bottom sheet with Set and Cancel buttons.
// Android: the system's spinner-style time dialog opens on its own, relabelled Set/Cancel.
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
  if (Platform.OS === "android") {
    // Rendering the picker opens the system dialog; the parent hides it again on select/close.
    return visible ? (
      <RNDateTimePicker
        mode="time"
        display="spinner"
        value={toDate(value)}
        positiveButton={{ label: "Set" }}
        negativeButton={{ label: "Cancel" }}
        onValueChange={(_, date) => onSelect(fromDate(date))}
        onDismiss={onClose}
      />
    ) : null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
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
        <IOSSheet value={value} onSelect={onSelect} onCancel={onClose} />
      )}
    </Modal>
  );
}

type SheetProps = {
  value: TimeOfDay;
  onSelect: (time: TimeOfDay) => void;
  onCancel: () => void;
};

function IOSSheet({ value, onSelect, onCancel }: SheetProps) {
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState(() => toDate(value));

  return (
    <View
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
      accessibilityViewIsModal
      onAccessibilityEscape={onCancel}
    >
      <RNDateTimePicker
        mode="time"
        display="spinner"
        themeVariant="light"
        textColor={colors.text}
        value={date}
        onValueChange={(_, d) => setDate(d)}
        style={styles.picker}
        accessibilityLabel="Time"
      />
      <PrimaryButton
        title="Set"
        accessibilityHint={`Sets the time to ${formatTime(fromDate(date))}`}
        onPress={() => onSelect(fromDate(date))}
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
  picker: { alignSelf: "stretch", marginBottom: 12 },
  cancel: { alignSelf: "center", marginTop: 16, paddingVertical: 4 },
  cancelText: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.muted,
  },
});
