// Weekly review: asks the LLM to adjust one goal's plan given what got in the way this
// week and which days the step was actually checked off. Uses the same OpenRouter call
// as generatePlan (askModel), so the same API key and error messages apply.
import { z } from "zod";
import type { Completion } from "../data/completionStore";
import { newStepId, type Plan } from "../data/planStore";
import { addDays, parseISODate, startOfDay, toISODate } from "./dates";
import { askModel, StepSchema } from "./generatePlan";

export type ReviewInput = { reasons: string[]; notes: string };

export type Revision = {
  summary: string; // one or two friendly sentences about what changed and why
  steps: Plan["steps"];
  changed: boolean; // false if the model kept the plan as it was
};

const SYSTEM = `You are Trunkate, a friendly coach reviewing someone's week on one goal.
You get their plan (steps with due dates), the days they checked off this past week, and what got in the way.
Suggest a realistic adjustment so they can keep going:
- Keep steps that are already past due exactly as they are.
- Adjust upcoming steps: spread out work that slipped, make steps smaller if they're struggling,
  or keep the plan if they're on track. Don't move the last step past the deadline.
- Each step's work must still fit their commitment. Titles are 2-4 words; details one sentence under 15 words.
- The summary is 1-2 warm sentences, under 35 words, naming the concrete change (or saying they're on track).

Reply with only a JSON object, no other text, in exactly this shape:
{"summary": "…", "steps": [{"title": "…", "detail": "…", "dueDate": "YYYY-MM-DD"}]}`;

const RevisionSchema = z.object({
  summary: z.string().min(1),
  steps: z.array(StepSchema).min(1),
});

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function revisePlan(
  plan: Plan,
  completions: Completion[],
  review: ReviewInput,
): Promise<Revision> {
  // The last 7 days, oldest first, marked done or missed for this goal.
  const today = startOfDay(new Date());
  const done = new Set(
    completions.filter((c) => c.goalId === plan.id).map((c) => c.date),
  );
  const week = [7, 6, 5, 4, 3, 2, 1].map((n) => {
    const d = addDays(today, -n);
    return `${DAY_NAMES[d.getDay()]} ${toISODate(d)}: ${done.has(toISODate(d)) ? "done" : "missed"}`;
  });

  const reply = await askModel(
    SYSTEM,
    [
      `Goal: ${plan.goal}`,
      `Goal type: ${plan.goalType}`,
      `Commitment: ${plan.commitment}`,
      `Today: ${toISODate(today)}`,
      `Deadline: ${toISODate(plan.deadline)}`,
      `Current plan:`,
      ...plan.steps.map(
        (s, i) => `${i + 1}. ${s.title} (due ${s.dueDate}): ${s.detail}`,
      ),
      `This past week:`,
      ...week,
      `What got in the way: ${review.reasons.join(", ") || "nothing picked"}`,
      `Notes: ${review.notes.trim() || "none"}`,
    ].join("\n"),
  );
  const parsed = RevisionSchema.safeParse(reply);
  if (!parsed.success)
    throw new Error("Couldn't read the suggestion. Please try again.");

  // Steps keep their ids by position so the review can mark what changed; extra steps
  // get new ids. Due dates past the deadline are pulled back to it.
  const deadline = toISODate(plan.deadline);
  const steps = parsed.data.steps.map((s, i) => ({
    ...s,
    dueDate:
      (parseISODate(s.dueDate) ?? plan.deadline) > plan.deadline
        ? deadline
        : s.dueDate,
    id: plan.steps[i]?.id ?? newStepId(),
  }));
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
};

export const reviewSession: {
  input: ReviewInput;
  results: GoalRevision[];
} = { input: { reasons: [], notes: "" }, results: [] };
