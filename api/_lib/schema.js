// zod schema for the chat request (PROPOSAL §5.7, §8.3). Files in api/_lib are not
// deployed as functions. Every object is strict: an unknown field is refused, so
// nothing but the numbers-only summary and the question can reach the AI.
import { z } from "zod";

const LIMIT = 1_000_000_000; // far above any real amount; blocks absurd values
const money = z.number().int().min(-LIMIT).max(LIMIT);
const count = z.number().int().min(0).max(100_000);

export const QUESTION_MAX = 500;

const pct = z.number().int().min(0).max(100);
const totals = z.strictObject({
  income: money,
  spent_food: money,
  spent_medicine: money,
  spent_subscription: money,
  spent_outing: money,
  spent_other: money,
  added_to_savings: money,
  taken_from_savings: money,
});

const summary = z.strictObject({
  currency: z.literal("PKR"),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  balances: z.strictObject({ medicine: money, food: money, subscription: money, outing: money, savings: money }),
  today_split: z.strictObject({
    income_total: money,
    medicine: money,
    food: money,
    subscription: money,
    outing: money,
    savings: money,
  }),
  split_rule: z.strictObject({
    food_first: money,
    medicine_pct: pct,
    subscription_pct: pct,
    outing_pct: pct,
    savings_pct: pct,
    savings_chosen_by_user: z.boolean(),
  }),
  totals: z.strictObject({ today: totals, last_7d: totals, last_30d: totals }),
  shortfalls: z.strictObject({ medicine: money, food: money }),
  medicine: z.strictObject({
    monthly_cost: money,
    days_to_purchase: count,
    daily_target_today: money,
    still_needed_this_cycle: money,
    overdue: z.boolean(),
  }),
  subscription: z
    .strictObject({ monthly_cost: money, days_to_payment: count, still_needed: money, full: z.boolean() })
    .nullable(),
  food: z.strictObject({ daily_budget: money, spent_today: money }),
  safe_to_spend_today: money,
  outing_cap: money,
  averages: z.strictObject({
    days_of_data: count,
    income_7d: money.nullable(),
    income_30d: money.nullable(),
    savings_7d: money.nullable(),
    savings_30d: money.nullable(),
  }),
  goals: z
    .array(
      z.strictObject({
        position: count,
        amount: money,
        saved: money,
        left: money,
        eta_days: count.nullable(),
        done: z.boolean(),
      }),
    )
    .max(100),
  red_flags_last_7d: z.strictObject({ other_spend_total: money, withdrawals_total: money }),
});

export const chatRequest = z.strictObject({
  question: z.string().trim().min(1).max(QUESTION_MAX),
  summary,
});
