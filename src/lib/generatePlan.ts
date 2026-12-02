// Turns the New goal form into a list of dated steps using an LLM through OpenRouter.
//
// The API key comes from EXPO_PUBLIC_OPENROUTER_API_KEY in a local .env file (see .env.example).
// EXPO_PUBLIC_ variables are bundled into the app, so anyone with the app can read the key.
// That's fine for a class prototype; a shipped app should call the LLM from its own server instead.
import { z } from "zod";
import { parseISODate, startOfDay, toISODate } from "./dates";

export type GoalInput = {
  goal: string;
  deadline: Date | null; // null = ongoing goal (a habit with no end date)
  commitment: string; // time per day, e.g. "15 min/day"
};

const MODEL = "openai/gpt-6-luna";
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const MAX_TOKENS = 8000; // longest reply allowed; a full plan is usually under 2,000
const TIMEOUT_MS = 60_000;

// dueDate is "" for an ongoing habit's steps, which repeat.
export const StepSchema = z.object({
  title: z.string().min(1),
  detail: z.string(),
  dueDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
});

const PlanSchema = z.object({
  warning: z.string().optional(),
  steps: z.array(StepSchema).min(1),
});

export type PlanStep = z.infer<typeof StepSchema>;

const SYSTEM = `You are Trunkate, a coach who turns one specific goal into a specific, doable plan.
Given a goal, a deadline (or "none" for an ongoing habit) and how much time per day the person
can give, return 4 to 7 steps in order.

An ongoing habit has no end, so its steps are a routine that repeats instead of milestones:
each step is one day's session, they do the next one each day and start again after the last.
Make every step a complete session on its own (no one-off set-up step, nothing that builds to
a finish), with enough variety that the routine stays interesting. Its dueDate is "".

Make every step specific to THIS goal, never generic:
- Name the real thing to do: distances, reps, pages, dollar amounts, named techniques,
  tools, apps, books or places that fit the goal. "Run 3 x 1 mile at an easy pace" beats "Start running".
- Each step has a clear way to know it's done (a number reached, a thing made, a session finished).
- With a deadline, each step builds on the last, so progress is visible: say what's harder or new
  compared to before.
- Never use filler steps like "Stay consistent", "Track your progress", "Stay motivated",
  "Review your plan" or "Keep going". Every step must be real work toward the goal.
- With a deadline, the first step gets them set up with the exact gear, accounts or materials
  this goal needs.
- Each step's work must fit the stated time per day.

Format:
- The title IS the action, 2-6 words ("Run 3 miles nonstop"). Never a time range like "Weeks 3–6";
  the app shows which weeks a step covers on its own.
- Details are one plain sentence, under 20 words, saying exactly what to do in a session.
- With a deadline, due dates are spread out from today to the deadline; the last step is due on
  the deadline. An ongoing habit's steps have no due date: dueDate is "".

Be honest about time: if the time per day is clearly too little to reach the goal safely by
the deadline, still make the best plan you can, and set "warning" to one friendly sentence
suggesting more time per day or a later deadline. Otherwise set "warning" to "".

Reply with only a JSON object, no other text, in exactly this shape:
{"warning": "", "steps": [{"title": "Get your running gear", "detail": "Buy running shoes, install Strava and map a flat 1-mile loop near home.", "dueDate": "YYYY-MM-DD"}]}
(For an ongoing habit, every "dueDate" is "".)`;

// Used after the first plan: the person's feedback in their own words, applied to the
// current steps. Same rules as SYSTEM, plus a short reply about what changed.
const REFINE = `${SYSTEM.slice(0, SYSTEM.indexOf("Reply with only"))}
You already made a plan and the person has feedback. Rewrite the plan to follow their
feedback closely, keeping what they didn't ask to change. Return the whole plan.
If the feedback changes what the goal itself is (a new destination, distance, skill or
amount), set "goal" to the goal's name rewritten to match, in the same style and about the
same length as the current one ("Plan trip to Japan" -> "Plan trip to Korea"). Otherwise
set "goal" to "".
If the feedback asks for a different deadline, set "deadline" to the new date as YYYY-MM-DD
(work out the date from today if they say "two weeks later" or "end of January") and spread
every step's due date to fit it, with the last step due on the new deadline. Otherwise set
"deadline" to "".
If the feedback asks for a different amount of time per day, set "commitment" to it as
"N min/day" in whole minutes ("1 hour a day" -> "60 min/day") and make each step's work fit
that much time. Otherwise set "commitment" to "".

Reply with only a JSON object, no other text, in exactly this shape:
{"reply": "One friendly sentence under 25 words saying what you changed.", "goal": "", "deadline": "", "commitment": "", "warning": "", "steps": [{"title": "…", "detail": "…", "dueDate": "YYYY-MM-DD"}]}
(For an ongoing habit, every "dueDate" is "".)`;

// Free models sometimes wrap JSON in ``` fences or add a sentence around it.
function extractJSON(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

// Sends one system + user message to the model and returns the JSON object in its reply.
// Throws an Error with a message that's fine to show the user. Also used by revisePlan.ts.
export async function askModel(system: string, user: string): Promise<unknown> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing EXPO_PUBLIC_OPENROUTER_API_KEY. Add it to .env and restart Expo.",
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Trunkate",
      },
      body: JSON.stringify({
        model: MODEL,
        // Without a cap, OpenRouter reserves credits for the model's longest possible reply
        // and can refuse with 402 even when the account has plenty. A plan needs far less
        // (this also covers the model's thinking, which counts toward the cap).
        max_tokens: MAX_TOKENS,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch {
    throw new Error(
      controller.signal.aborted
        ? "That took too long. Please try again."
        : "Couldn't reach the server. Check your connection.",
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    // OpenRouter explains the problem in the body ({"error": {"message": ...}}).
    const reason = await res
      .json()
      .then((b: { error?: { message?: string } }) => b?.error?.message)
      .catch(() => undefined);
    console.warn(`OpenRouter ${res.status}:`, reason ?? "(no message)");
    if (res.status === 402)
      throw new Error(
        `OpenRouter needs more credits for this request${reason ? `: ${reason}` : "."}`,
      );
    if (res.status === 401)
      throw new Error("The OpenRouter API key was rejected. Check .env.");
    if (res.status === 429)
      throw new Error(
        "Too many requests right now. Wait a moment and try again.",
      );
    throw new Error(
      `The plan service returned an error (${res.status}). Please try again.`,
    );
  }

  const data = await res.json();
  const text: unknown = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string")
    throw new Error("Got an empty reply. Please try again.");

  try {
    return extractJSON(text);
  } catch {
    throw new Error("Couldn't read the reply. Please try again.");
  }
}

const describeGoal = (input: GoalInput) => [
  `Goal: ${input.goal.trim()}`,
  `Commitment: ${input.commitment}`,
  `Today: ${toISODate(new Date())}`,
  `Deadline: ${input.deadline ? toISODate(input.deadline) : "none (ongoing habit)"}`,
];

// The current steps for a prompt. With a deadline: each step's due date and whether it's
// complete (complete steps must stay as they are). An ongoing habit's steps repeat, so
// they're listed as its routine, without dates.
export function describeSteps(
  deadline: Date | null,
  steps: (PlanStep & { completedOn?: string })[],
) {
  return deadline
    ? [
        "Current plan (steps marked completed are already done: keep them exactly as they are):",
        ...steps.map(
          (s, i) =>
            `${i + 1}. ${s.title} (due ${s.dueDate}${s.completedOn ? ", completed" : ""}): ${s.detail}`,
        ),
      ]
    : [
        "Current routine (an ongoing habit: these steps repeat, with no due dates):",
        ...steps.map((s, i) => `${i + 1}. ${s.title}: ${s.detail}`),
      ];
}

// Ongoing habits' steps have no due dates, even if the model added some.
const fitDates = (deadline: Date | null, steps: PlanStep[]) =>
  deadline ? steps : steps.map((s) => ({ ...s, dueDate: "" }));

// The steps, plus a warning ("" if none) when the time per day looks too tight.
export async function generatePlan(
  input: GoalInput,
): Promise<{ steps: PlanStep[]; warning: string }> {
  const reply = await askModel(SYSTEM, describeGoal(input).join("\n"));
  const parsed = PlanSchema.safeParse(reply);
  if (!parsed.success)
    throw new Error("Couldn't read the plan. Please try again.");
  return {
    steps: fitDates(input.deadline, parsed.data.steps),
    warning: parsed.data.warning ?? "",
  };
}

const RefineSchema = z.object({
  reply: z.string().min(1),
  goal: z.string().optional(),
  deadline: z.string().optional(),
  commitment: z.string().optional(),
  warning: z.string().optional(),
  steps: z.array(StepSchema).min(1),
});

// Rewrites a plan from the person's feedback ("I can only run on weekends").
// Returns the new steps and a one-sentence reply to show them. When the feedback changes the
// goal's name, deadline or time per day, those come back too (otherwise undefined).
export async function refinePlan(
  input: GoalInput,
  steps: (PlanStep & { completedOn?: string })[],
  feedback: string,
): Promise<{
  reply: string;
  goal?: string;
  deadline?: Date;
  commitment?: string;
  warning: string;
  steps: PlanStep[];
}> {
  const reply = await askModel(
    REFINE,
    [
      ...describeGoal(input),
      ...describeSteps(input.deadline, steps),
      `Feedback: ${feedback.trim()}`,
    ].join("\n"),
  );
  const parsed = RefineSchema.safeParse(reply);
  if (!parsed.success)
    throw new Error("Couldn't read the new plan. Please try again.");
  const { goal, deadline, commitment } = parsed.data;
  // Only a real date from today on counts as a new deadline.
  const newDeadline = parseISODate(deadline ?? "");
  const validDeadline =
    newDeadline && newDeadline >= startOfDay(new Date()) ? newDeadline : undefined;
  // Whole minutes per day, in the same "45 min/day" form the goal form uses.
  const minutes = Number(/^\s*(\d+)\s*min\/day\s*$/.exec(commitment ?? "")?.[1]);
  return {
    ...parsed.data,
    goal: goal?.trim() || undefined,
    deadline: validDeadline,
    commitment:
      minutes > 0 && `${minutes} min/day` !== input.commitment
        ? `${minutes} min/day`
        : undefined,
    // A habit that gets a deadline keeps the steps' new due dates.
    steps: fitDates(validDeadline ?? input.deadline, parsed.data.steps),
    warning: parsed.data.warning ?? "",
  };
}
