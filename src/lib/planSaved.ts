// Lets a screen that saves a plan and goes back (Edit goal) ask the plan screen to flash
// its green "Plan saved" banner when it comes back into view.
const pending = new Set<string>();

export const flagPlanSaved = (goalId: string) => {
  pending.add(goalId);
};

// True once after flagPlanSaved for this goal, then false until it's flagged again.
export const takePlanSaved = (goalId: string) => pending.delete(goalId);
