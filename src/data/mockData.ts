// Placeholder data for the prototype. Swap for real storage/API later.

export type DayStatus = "done" | "missed" | "today" | "upcoming";

export const user = {
  name: "Layla",
  streak: 5,
};

export const week: { label: string; date: number; status: DayStatus }[] = [
  { label: "Mon", date: 10, status: "done" },
  { label: "Tue", date: 11, status: "done" },
  { label: "Wed", date: 12, status: "done" },
  { label: "Thu", date: 13, status: "missed" },
  { label: "Fri", date: 14, status: "today" },
  { label: "Sat", date: 15, status: "upcoming" },
  { label: "Sun", date: 16, status: "upcoming" },
];

export const journey = {
  milestones: [1, 3, 6, 10, 13.1],
  currentIndex: 1,
  unit: "mi",
};

export const todayStep = {
  title: "Run 2 miles",
  duration: "20 min",
};

export const goals = [
  {
    id: "half-marathon",
    title: "Run a half marathon",
    due: "Mar 15",
    stepsDone: 7,
    stepsTotal: 12,
  },
  {
    id: "wake-up-6am",
    title: "Wake up at 6 AM",
    due: "Apr 1",
    stepsDone: 3,
    stepsTotal: 10,
  },
  {
    id: "japan-trip",
    title: "Save for a Japan trip",
    due: "Jun 30",
    stepsDone: 2,
    stepsTotal: 8,
  },
];

// Each step belongs to a goal, so its edit button can open that goal's planner.
export const nextSteps = [
  {
    id: "get-set-up",
    goalId: "half-marathon",
    title: "Get set up",
    detail: "Running shoes, a free running app, a 1-mile loop near home",
  },
  {
    id: "weeks-1-2",
    goalId: "half-marathon",
    title: "Weeks 1–2",
    detail: "Run/walk 1 mile, 3x a week",
  },
  {
    id: "weeks-3-6",
    goalId: "half-marathon",
    title: "Weeks 3–6",
    detail: "Build to 3 miles, 3x a week",
  },
];

export const reviewReasons = ["Busy", "Tired", "Weather", "Forgot", "Other"];

export const suggestion =
  "You usually skip your run on Thursdays. Move it to Saturday morning?";

export const updatedPlan = [
  { label: "Monday · 6:00 AM", moved: false },
  { label: "Wednesday · 6:00 AM", moved: false },
  { label: "Saturday · 8:00 AM", moved: true },
];
