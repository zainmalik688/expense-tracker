// Shared class names and labels for the screens (Tailwind; colours are set in index.css).
export const card = "rounded-[22px] bg-cream p-4";
export const heroCard = "rounded-[26px] bg-ink p-5 text-cream";
export const button = "w-full rounded-full bg-ink py-3 font-bold text-cream disabled:opacity-40";
export const buttonQuiet = "w-full rounded-full bg-sand py-3 font-bold text-ink disabled:opacity-40";
export const buttonDanger = "w-full rounded-full bg-danger-soft py-3 font-bold text-danger disabled:opacity-40";
export const input =
  "w-full rounded-2xl border border-muted/25 bg-cream px-3 py-3 text-ink outline-none focus:ring-2 focus:ring-terra";
export const label = "mb-1 block text-sm font-semibold text-muted";

export const TYPE_LABELS = {
  setup: "Setup",
  settings: "Settings changed",
  income: "Income",
  spend: "Spent",
  deposit: "Deposit to Savings",
  withdrawal: "Emergency withdrawal",
  medicine_bought: "Bought medicine",
  goal_bought: "Goal bought",
};

export const BUCKET_LABELS = { food: "Food", medicine: "Medicine", subscription: "Subscription", outing: "Outing", other: "Other" };
