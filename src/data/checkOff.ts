// Checking a step off (on Today or from a reminder's check-in) and marking it complete
// (on Goals or the plan screen) are the same thing, so every screen agrees: a full
// check-off marks the step complete and counts for today, and undoing either one undoes
// both. A 5-minute version or moving to tomorrow is only a check-in; the step stays open.
import { toISODate } from "../lib/dates";
import {
  checkInFor,
  getCompletions,
  setCheckIn,
  type Completion,
} from "./completionStore";
import { currentStep, getPlan, setStepCompleted, type Plan } from "./planStore";

const todayISO = () => toISODate(new Date());

// The step completed today with today's full check-off, if there is one.
function stepDoneToday(plan: Plan, completions: Completion[]) {
  const today = todayISO();
  if (checkInFor(completions, plan.id, today)?.kind !== "done") return undefined;
  return plan.steps.filter((s) => s.completedOn === today).at(-1);
}

// The step a goal's Today row (and its check-in) is about: the step checked off today,
// so the row stays on it, checked, until tomorrow. Otherwise the step to work on now.
export const todayStep = (plan: Plan, completions: Completion[]) =>
  stepDoneToday(plan, completions) ?? currentStep(plan);

// Marks the step complete and checks the goal off for today. Returns an undo that puts
// both back the way they were (for the toast's Undo).
export function checkOffStep(goalId: string, stepId: string) {
  const before = checkInFor(getCompletions(), goalId, todayISO())?.kind ?? null;
  setStepCompleted(goalId, stepId, true);
  setCheckIn(goalId, "done");
  return () => {
    setStepCompleted(goalId, stepId, false);
    setCheckIn(goalId, before);
  };
}

// Undoes today's check-in for a goal (from Today or the check-in's Nice work screen). If
// it was a full check-off, the step it completed is open again.
export function undoCheckOff(goalId: string) {
  const plan = getPlan(goalId);
  const step = plan && stepDoneToday(plan, getCompletions());
  if (step) setStepCompleted(goalId, step.id, false);
  setCheckIn(goalId, null);
}

// Marks a step not complete (from Goals or the plan screen). If it was today's check-off
// and no other step of the goal was completed today, today's check-off is undone too, so
// Today shows it open again.
export function reopenStep(goalId: string, stepId: string) {
  const plan = getPlan(goalId);
  const today = todayISO();
  const wasTodays =
    !!plan && stepDoneToday(plan, getCompletions())?.id === stepId;
  const othersToday = plan?.steps.some(
    (s) => s.id !== stepId && s.completedOn === today,
  );
  setStepCompleted(goalId, stepId, false);
  if (wasTodays && !othersToday) setCheckIn(goalId, null);
}
