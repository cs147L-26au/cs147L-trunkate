// In-memory store for goal plans. A plan starts as a draft when the LLM generates it,
// and shows up on Home and Upcoming once "Save plan" marks it saved.
// Plans live only while the app is open; swap for real storage later.
import { useSyncExternalStore } from "react";
import { parseISODate, startOfDay } from "../lib/dates";
import type { GoalInput, PlanStep } from "../lib/generatePlan";
import type { DayKey } from "../lib/reminders";
import type { TimeOfDay } from "../components/TimePickerModal";

export type Reminders = {
  days: DayKey[];
  time: TimeOfDay;
  notificationIds: string[];
};

export type Plan = {
  id: string;
  goal: string;
  deadline: Date;
  goalType: GoalInput["goalType"];
  commitment: string; // "15 min/day", "$25/week", ...
  steps: (PlanStep & { id: string })[];
  saved: boolean;
};

const plans = new Map<string, Plan>();
let savedSnapshot: Plan[] = [];
const listeners = new Set<() => void>();

function emit() {
  savedSnapshot = [...plans.values()].filter((p) => p.saved);
  listeners.forEach((l) => l());
}

// Step ids count up ("step-1", "step-2", ...), so they also record the order steps were created.
let nextId = 1;
export const newStepId = () => `step-${nextId++}`;
// Creation order for a step id. Sample steps from mockData have other ids and count as oldest.
export const stepOrder = (id: string) =>
  Number(/^step-(\d+)$/.exec(id)?.[1] ?? 0);

export function saveDraft(plan: Omit<Plan, "id" | "saved">): Plan {
  const draft = { ...plan, id: `goal-${Date.now()}`, saved: false };
  plans.set(draft.id, draft);
  return draft;
}

// Saves edits to a plan and adds it to Home/Upcoming.
export function savePlan(id: string, steps: Plan["steps"]) {
  const plan = plans.get(id);
  if (!plan) return;
  plans.set(id, { ...plan, steps, saved: true });
  emit();
}

export const getPlan = (id: string) => plans.get(id);

// Stores edited steps without changing whether the plan is saved (drafts stay drafts).
export function updateSteps(id: string, steps: Plan["steps"]) {
  const plan = plans.get(id);
  if (!plan) return;
  plans.set(id, { ...plan, steps });
  if (plan.saved) emit();
}

// Reminders are kept by goal id, separate from plans, so the sample goals can have them too.
const remindersByGoal = new Map<string, Reminders>();
const reminderListeners = new Set<() => void>();

export const getReminders = (goalId: string) => remindersByGoal.get(goalId);
export const getRemindedGoalIds = () => [...remindersByGoal.keys()];

// Pass undefined to record that reminders were turned off.
export function setReminders(goalId: string, reminders: Reminders | undefined) {
  if (reminders) remindersByGoal.set(goalId, reminders);
  else remindersByGoal.delete(goalId);
  reminderListeners.forEach((l) => l());
}

// A goal's reminders, or undefined if it has none. Re-renders when they change.
export function useReminders(goalId: string): Reminders | undefined {
  return useSyncExternalStore(
    (listener) => {
      reminderListeners.add(listener);
      return () => reminderListeners.delete(listener);
    },
    () => remindersByGoal.get(goalId),
  );
}

// Saved plans, oldest first. Re-renders the component whenever a plan is saved.
export function useSavedPlans(): Plan[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => savedSnapshot,
  );
}

// The step to work on today: the first one that isn't past its due date.
// Returns undefined once every step's date has passed (or none have dates).
export function currentStep(plan: Plan, today = new Date()) {
  const t = startOfDay(today);
  return plan.steps.find((s) => {
    const due = parseISODate(s.dueDate);
    return due != null && due >= t;
  });
}

// "30 min/day" -> "30 min" for the Today card; savings amounts stay as they are.
export const commitmentLabel = (plan: Plan) =>
  plan.commitment.replace(/\/day$/, "");
