// Turns the New goal form into a list of dated steps using an LLM through OpenRouter.
//
// The API key comes from EXPO_PUBLIC_OPENROUTER_API_KEY in a local .env file (see .env.example).
// EXPO_PUBLIC_ variables are bundled into the app, so anyone with the app can read the key.
// That's fine for a class prototype; a shipped app should call the LLM from its own server instead.
import { z } from "zod";
import { toISODate } from "./dates";

export type GoalInput = {
  goal: string;
  deadline: Date;
  goalType: "General" | "Saving";
  commitment: string; // e.g. "15 min/day" or "$25/week"
};

const MODEL = "openai/gpt-6-luna";
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const TIMEOUT_MS = 60_000;

const PlanSchema = z.object({
  steps: z
    .array(
      z.object({
        title: z.string().min(1),
        detail: z.string(),
        dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      }),
    )
    .min(1),
});

export type PlanStep = z.infer<typeof PlanSchema>["steps"][number];

const SYSTEM = `You are Trunkate, a friendly coach that breaks big goals into small, doable steps.
Given a goal, a deadline and how much the person can commit, return 4 to 7 steps in order.
- The first step is usually getting set up (gear, accounts, a place, a plan).
- Each step's work must fit the stated commitment (time per day, or money per week for savings goals).
- Titles are short (2-4 words), or a time range such as "Weeks 3–6".
- Details are one plain sentence, under 15 words, with concrete numbers where they help.
- Due dates are spread out from today to the deadline; the last step is due on the deadline.
- For savings goals, include running totals so the person can see the target being reached.

Reply with only a JSON object, no other text, in exactly this shape:
{"steps": [{"title": "Get set up", "detail": "Running shoes, a free running app, a 1-mile loop near home", "dueDate": "YYYY-MM-DD"}]}`;

// Free models sometimes wrap JSON in ``` fences or add a sentence around it.
function extractJSON(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object");
  return JSON.parse(text.slice(start, end + 1));
}

export async function generatePlan(input: GoalInput): Promise<PlanStep[]> {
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
        messages: [
          { role: "system", content: SYSTEM },
          {
            role: "user",
            content: [
              `Goal: ${input.goal.trim()}`,
              `Goal type: ${input.goalType}`,
              `Commitment: ${input.commitment}`,
              `Today: ${toISODate(new Date())}`,
              `Deadline: ${toISODate(input.deadline)}`,
            ].join("\n"),
          },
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
    return PlanSchema.parse(extractJSON(text)).steps;
  } catch {
    throw new Error("Couldn't read the plan. Please try again.");
  }
}
