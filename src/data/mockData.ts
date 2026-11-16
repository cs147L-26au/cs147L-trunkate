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

export const reviewReasons = ["Busy", "Tired", "Weather", "Forgot", "Other"];

export const suggestion =
  "You usually skip your run on Thursdays. Move it to Saturday morning?";

export const updatedPlan = [
  { label: "Monday · 6:00 AM", moved: false },
  { label: "Wednesday · 6:00 AM", moved: false },
  { label: "Saturday · 8:00 AM", moved: true },
];
