// Bottom sheet for editing or adding one plan step: title, detail and due date (no due
// date for an ongoing habit's tasks, which repeat).
import { useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatShortDate, parseISODate, toISODate } from "../lib/dates";
import { colors, radius, weight } from "../theme";
import DatePickerModal from "./DatePickerModal";
import { CalendarIcon } from "./Icons";
import PrimaryButton from "./PrimaryButton";

export type StepDraft = { title: string; detail: string; dueDate: string };

type Props = {
  visible: boolean;
  step: StepDraft | null; // null = adding a new step
  repeats?: boolean; // an ongoing habit's task: no due date
  onSave: (step: StepDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
};

export default function StepEditModal({
  visible,
  step,
  repeats,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [due, setDue] = useState<Date | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Load the step each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setTitle(step?.title ?? "");
    setDetail(step?.detail ?? "");
    setDue(step ? parseISODate(step.dueDate) : null);
  }, [visible, step]);

  const ready = title.trim().length > 0;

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
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        {/* With the keyboard up, the first tap outside only closes the keyboard so edits aren't lost. */}
        <Pressable
          style={styles.backdrop}
          onPress={() =>
            Keyboard.isVisible() ? Keyboard.dismiss() : onClose()
          }
          accessibilityRole="button"
          accessibilityLabel="Close without saving"
        />
        {/* Tapping anywhere on the sheet outside a text field closes the keyboard. */}
        <Pressable
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
          onPress={Keyboard.dismiss}
          accessible={false}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
        >
          <Text style={styles.heading} accessibilityRole="header">
            {step ? "Edit step" : "Add step"}
          </Text>

          <Text style={styles.label}>Step</Text>
          <TextInput
            style={styles.field}
            value={title}
            onChangeText={setTitle}
            accessibilityLabel="Step"
            placeholder="e.g. Weeks 1–2"
            placeholderTextColor={colors.muted}
          />

          <Text style={styles.label}>Details</Text>
          <TextInput
            style={[styles.field, styles.multiline]}
            value={detail}
            onChangeText={setDetail}
            accessibilityLabel="Details"
            placeholder="What will you do?"
            placeholderTextColor={colors.muted}
            multiline
            textAlignVertical="top"
          />

          {!repeats && (
            <>
              <Text style={styles.label}>Due</Text>
              <Pressable
                style={[styles.field, styles.dateField]}
                onPress={() => {
                  Keyboard.dismiss();
                  setPickerOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Due date: ${due ? formatShortDate(due) : "not set"}`}
                accessibilityHint="Opens a calendar to pick a date"
              >
                <Text
                  style={[styles.dateText, !due && { color: colors.muted }]}
                >
                  {due ? formatShortDate(due) : "Select a date"}
                </Text>
                <CalendarIcon />
              </Pressable>
            </>
          )}

          <View style={styles.actions}>
            <PrimaryButton
              title="Save step"
              disabled={!ready}
              onPress={() =>
                onSave({
                  title: title.trim(),
                  detail: detail.trim(),
                  dueDate: due ? toISODate(due) : "",
                })
              }
            />
            {step && onDelete && (
              <Pressable
                onPress={onDelete}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.delete}>Delete step</Text>
              </Pressable>
            )}
          </View>
        </Pressable>
      </KeyboardAvoidingView>

      {/* Rendered inside this Modal so it can stack on top of it. */}
      <DatePickerModal
        visible={pickerOpen}
        value={due}
        onSelect={(d) => {
          setDue(d);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(28, 26, 46, 0.35)" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  heading: {
    fontSize: 22,
    fontWeight: weight.bold,
    color: colors.heading,
    marginBottom: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: weight.medium,
    color: colors.text,
    marginTop: 14,
    marginBottom: 8,
  },
  field: {
    fontWeight: weight.regular,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.text,
  },
  multiline: { minHeight: 80 },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: { fontWeight: weight.regular, fontSize: 17, color: colors.text },
  actions: { marginTop: 22, gap: 16, alignItems: "stretch" },
  delete: {
    fontSize: 16,
    fontWeight: weight.semibold,
    color: colors.muted,
    textAlign: "center",
  },
});
