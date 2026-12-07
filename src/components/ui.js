// Shared class names and labels for the screens (Tailwind).
export const card = "rounded-2xl bg-slate-900 p-4";
export const button = "w-full rounded-xl bg-emerald-400 py-3 font-semibold text-slate-950 disabled:opacity-40";
export const buttonQuiet = "w-full rounded-xl bg-slate-800 py-3 font-semibold text-slate-100 disabled:opacity-40";
export const buttonDanger = "w-full rounded-xl bg-red-500/20 py-3 font-semibold text-red-300 disabled:opacity-40";
export const input =
  "w-full rounded-xl bg-slate-800 px-3 py-3 text-slate-100 outline-none focus:ring-2 focus:ring-emerald-400";
export const label = "mb-1 block text-sm text-slate-400";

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

export const BUCKET_LABELS = { food: "Food", medicine: "Medicine", outing: "Outing", other: "Other" };
