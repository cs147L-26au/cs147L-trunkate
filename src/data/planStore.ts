// Store for goal plans. A plan starts as a draft when the LLM generates it,
// and shows up on Today and Goals once "Save plan" marks it saved.
// Reads come from memory; saved plans and reminders are written through to Supabase
// and loaded back by loadPlanStore() when the app starts. Drafts stay on the device.
import { useSyncExternalStore } from "react";
import {
  addDays,
  parseISODate,
  startOfDay,
  toISODate,
  weekRange,
} from "../lib/dates";
import { logError, supabase } from "../lib/supabase";
import type { PlanStep } from "../lib/generatePlan";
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
  deadline: Date | null; // null = ongoing goal (a habit with no end date)
  commitment: string; // time per day: "15 min/day", "1hr+/day", ...
  steps: (PlanStep & { id: string })[];
  saved: boolean;
  createdAt: Date; // when the goal was made; journey targets count from this day
  warning?: string; // AI note that the time per day looks too tight (not stored)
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
// Creation order for a step id. Ids in another format count as oldest.
export const stepOrder = (id: string) =>
  Number(/^step-(\d+)$/.exec(id)?.[1] ?? 0);

export function saveDraft(
  plan: Omit<Plan, "id" | "saved" | "createdAt" | "warning"> & {
    warning?: string;
  },
): Plan {
  const draft = {
    ...plan,
    id: `goal-${Date.now()}`,
    saved: false,
    createdAt: new Date(),
  };
  plans.set(draft.id, draft);
  return draft;
}

// Saves edits to a plan and adds it to Today/Goals.
export function savePlan(id: string, steps: Plan["steps"]) {
  const plan = plans.get(id);
  if (!plan) return;
  plans.set(id, { ...plan, steps, saved: true });
  emit();
  supabase
    .from("plans")
    .upsert({
      id,
      goal: plan.goal,
      deadline: plan.deadline ? toISODate(plan.deadline) : null,
      commitment: plan.commitment,
      steps,
      created_at: plan.createdAt.toISOString(),
    })
    .then(logError("save plan"));
}

export const getPlan = (id: string) => plans.get(id);

// Changes the goal's name, deadline (null = ongoing), time per day and optionally steps.
export function updateGoal(
  id: string,
  changes: Partial<
    Pick<Plan, "goal" | "deadline" | "commitment" | "steps" | "warning">
  >,
) {
  const plan = plans.get(id);
  if (!plan) return;
  const next = { ...plan, ...changes };
  plans.set(id, next);
  emit();
  if (!plan.saved) return;
  supabase
    .from("plans")
    .update({
      goal: next.goal,
      deadline: next.deadline ? toISODate(next.deadline) : null,
      commitment: next.commitment,
      steps: next.steps,
    })
    .eq("id", id)
    .then(logError("update goal"));
}

// Stores edited steps without changing whether the plan is saved (drafts stay drafts).
export function updateSteps(id: string, steps: Plan["steps"]) {
  const plan = plans.get(id);
  if (!plan) return;
  plans.set(id, { ...plan, steps });
  emit();
  if (!plan.saved) return;
  supabase
    .from("plans")
    .update({ steps })
    .eq("id", id)
    .then(logError("update steps"));
}

// Reminders are kept by goal id, separate from plans.
const remindersByGoal = new Map<string, Reminders>();
const reminderListeners = new Set<() => void>();

export const getReminders = (goalId: string) => remindersByGoal.get(goalId);
export const getRemindedGoalIds = () => [...remindersByGoal.keys()];

// Pass undefined to record that reminders were turned off.
export function setReminders(goalId: string, reminders: Reminders | undefined) {
  if (reminders) remindersByGoal.set(goalId, reminders);
  else remindersByGoal.delete(goalId);
  reminderListeners.forEach((l) => l());
  (reminders
    ? supabase.from("reminders").upsert({
        goal_id: goalId,
        days: reminders.days,
        hour: reminders.time.hour,
        minute: reminders.time.minute,
        notification_ids: reminders.notificationIds,
      })
    : supabase.from("reminders").delete().eq("goal_id", goalId)
  ).then(logError("save reminders"));
}

// Loads saved plans and reminders from Supabase into memory. Call once at startup.
export async function loadPlanStore() {
  const [planRes, reminderRes] = await Promise.all([
    supabase.from("plans").select("*").order("created_at"),
    supabase.from("reminders").select("*"),
  ]);
  if (planRes.error) throw planRes.error;
  if (reminderRes.error) throw reminderRes.error;

  for (const row of planRes.data) {
    const steps: Plan["steps"] = row.steps;
    plans.set(row.id, {
      id: row.id,
      goal: row.goal,
      deadline: row.deadline ? parseISODate(row.deadline) : null,
      commitment: row.commitment,
      steps,
      saved: true,
      createdAt: new Date(row.created_at),
    });
    // Keep new step ids after the ones already stored, so they stay unique and ordered.
    for (const s of steps) nextId = Math.max(nextId, stepOrder(s.id) + 1);
  }
  for (const row of reminderRes.data) {
    remindersByGoal.set(row.goal_id, {
      days: row.days,
      time: { hour: row.hour, minute: row.minute },
      notificationIds: row.notification_ids,
    });
  }
  emit();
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

// Empties plans and reminders in memory (Start over deletes the rows and notifications).
export function clearPlanStore() {
  plans.clear();
  remindersByGoal.clear();
  emit();
  reminderListeners.forEach((l) => l());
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
  return (
    plan.steps.find((s) => {
      const due = parseISODate(s.dueDate);
      return due != null && due >= t;
    }) ??
    // An ongoing habit keeps its last step on Today after the milestones pass.
    (plan.deadline ? undefined : plan.steps.at(-1))
  );
}

// The step a reminder or check-in is about: today's step, or the plan's last step once
// every due date has passed (so reminders and the check-in still work for that goal).
export const checkInStep = (plan: Plan) => currentStep(plan) ?? plan.steps.at(-1);

// "30 min/day" -> "30 min" for the Today card.
export const commitmentLabel = (plan: Plan) =>
  plan.commitment.replace(/\/day$/, "");

// One plan (draft or saved). Re-renders when it changes.
export function usePlan(id: string): Plan | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => plans.get(id),
  );
}

// "Weeks 2–4": the part of the plan step i covers, from the day after the previous step
// is due (or the day the goal was made) to its own due date.
export function stepWeeks(plan: Plan, i: number) {
  const due = parseISODate(plan.steps[i]?.dueDate ?? "");
  if (!due) return undefined;
  const prev = i > 0 ? parseISODate(plan.steps[i - 1].dueDate) : null;
  return weekRange(
    plan.createdAt,
    prev ? addDays(prev, 1) : plan.createdAt,
    due,
  );
}
