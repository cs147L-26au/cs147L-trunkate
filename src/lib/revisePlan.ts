// Weekly review: asks the LLM to adjust one goal's plan given what got in the way this
// week and which days the step was actually checked off. Uses the same OpenRouter call
// as generatePlan (askModel), so the same API key and error messages apply.
import { useSyncExternalStore } from "react";
import { z } from "zod";
import type { Completion } from "../data/completionStore";
import { keepCompleted, newStepId, type Plan } from "../data/planStore";
import { addDays, parseISODate, startOfDay, toISODate } from "./dates";
import { askModel, describeSteps, StepSchema } from "./generatePlan";
import { pastWeek } from "./progress";

export type ReviewInput = { reasons: string[]; notes: string };

// When the last weekly review was, if it was this week (since Monday): "today" or a
// weekday ("Tuesday", or "Tue" with short). Undefined if there's been none this week.
// You can review again any time; this is just for letting you know you already did.
export function reviewedThisWeek(lastReviewed: string, short = false) {
  const today = startOfDay(new Date());
  const monday = toISODate(addDays(today, -((today.getDay() + 6) % 7)));
  const day = parseISODate(lastReviewed);
  if (!day || lastReviewed < monday) return undefined;
  if (lastReviewed === toISODate(today)) return "today";
  return day.toLocaleDateString(undefined, { weekday: short ? "short" : "long" });
}

export type Revision = {
  summary: string; // one or two friendly sentences about what changed and why
  steps: Plan["steps"];
  changed: boolean; // false if the model kept the plan as it was
};

const SYSTEM = `You are Trunkate, a friendly coach reviewing someone's week on one goal.
You get their plan (steps with due dates), each of the last 7 days, ending today ("done", "short" = a 5-minute
version, "moved" = pushed to the next day, "missed"), and how they said the week went.
Suggest a realistic adjustment so they can keep going:
- Keep steps that are already past due exactly as they are.
- Adjust upcoming steps: spread out work that slipped, make steps smaller if they're struggling,
  or keep the plan if they're on track. Don't move the last step past the deadline.
- An ongoing habit (no deadline) has a routine of steps that repeat, with no due dates: adjust
  the sessions themselves (shorter, easier or more varied) and set every dueDate to "".
- Each step's work must still fit their commitment. Titles are the action itself in 2-6 words
  (never a time range); details are one sentence under 20 words.
- If the week went well, celebrate it and keep or gently stretch the plan.
- The summary is 1-2 warm sentences, under 40 words. It must mention what they picked about
  their week and their actual days (e.g. "You picked Busy and got 3 of 7 days in…"), then name
  the concrete change or say they're on track.

Reply with only a JSON object, no other text, in exactly this shape:
{"summary": "…", "steps": [{"title": "…", "detail": "…", "dueDate": "YYYY-MM-DD"}]}`;

const RevisionSchema = z.object({
  summary: z.string().min(1),
  steps: z.array(StepSchema).min(1),
});

export async function revisePlan(
  plan: Plan,
  completions: Completion[],
  review: ReviewInput,
): Promise<Revision> {
  // The last 7 days, oldest first, with how each went for this goal.
  const today = startOfDay(new Date());
  const week = pastWeek(plan, completions)
    .filter((d) => d.active)
    .map((d) => `${d.label} ${d.iso}: ${d.kind ?? "missed"}`);

  const reply = await askModel(
    SYSTEM,
    [
      `Goal: ${plan.goal}`,
      `Commitment: ${plan.commitment}`,
      `Today: ${toISODate(today)}`,
      `Deadline: ${plan.deadline ? toISODate(plan.deadline) : "none (ongoing habit)"}`,
      ...describeSteps(plan.deadline, plan.steps),
      `The last 7 days (today last; it may not be finished yet):`,
      ...week,
      `How the week went (their picks): ${review.reasons.join(", ") || "nothing picked"}`,
      `Notes: ${review.notes.trim() || "none"}`,
    ].join("\n"),
  );
  const parsed = RevisionSchema.safeParse(reply);
  if (!parsed.success)
    throw new Error("Couldn't read the suggestion. Please try again.");

  // Steps keep their ids by position so the review can mark what changed; extra steps
  // get new ids. Due dates past the deadline are pulled back to it; an ongoing habit's
  // steps keep the (unused) date they had, so only real changes are marked. Unchanged
  // steps stay complete.
  const end = plan.deadline;
  const steps = keepCompleted(
    plan.steps,
    parsed.data.steps.map((s, i) => ({
      ...s,
      dueDate: !end
        ? (plan.steps[i]?.dueDate ?? "")
        : (parseISODate(s.dueDate) ?? end) > end
          ? toISODate(end)
          : s.dueDate,
      id: plan.steps[i]?.id ?? newStepId(),
    })),
  );
  const changed =
    steps.length !== plan.steps.length ||
    steps.some((s, i) => stepChanged(plan.steps[i], s));
  return { summary: parsed.data.summary, steps, changed };
}

// True if a step's text or date differs from the one it replaces (or it's new).
export const stepChanged = (
  before: Plan["steps"][number] | undefined,
  after: Plan["steps"][number],
) =>
  !before ||
  before.title !== after.title ||
  before.detail !== after.detail ||
  before.dueDate !== after.dueDate;

// Carries the review between its screens: what got in the way (step 1), then each
// goal's suggestion (step 2) and which ones were applied (updated plan).
export type GoalRevision = {
  goalId: string;
  revision?: Revision;
  error?: string;
  applied?: boolean;
  kept?: boolean; // "Keep my plan" was chosen
};

export const reviewSession: {
  input: ReviewInput;
  results: GoalRevision[];
} = { input: { reasons: [], notes: "" }, results: [] };

// After a review that changed plans, Today shows what changed until it's dismissed.
let notice: string | null = null;
const noticeListeners = new Set<() => void>();
export function setPlanNotice(message: string | null) {
  notice = message;
  noticeListeners.forEach((l) => l());
}
export const usePlanNotice = () =>
  useSyncExternalStore(
    (l) => {
      noticeListeners.add(l);
      return () => noticeListeners.delete(l);
    },
    () => notice,
  );
