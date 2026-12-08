// Strict zod schemas for backup files (PROPOSAL §5.6, threat T5).
// Unknown fields are rejected, amounts must be whole rupees in range and text is length-capped.
import { z } from "zod";
import { MAX_AMOUNT } from "../core/money.js";
import { BUCKETS, LIMITS, SUB_LIMITS, TEXT_MAX } from "../core/validate.js";

export const GOAL_NAME_MAX = 60;
export const AUTO_LOCK_CHOICES = [60, 120, 300];

const id = z.string().min(1).max(64);
const time = z.int().min(0);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const amount = z.int().min(1).max(MAX_AMOUNT);
const note = z.string().max(TEXT_MAX).optional();
const range = ([min, max]) => z.int().min(min).max(max);

const settings = z.strictObject({
  medicineCost: range(LIMITS.medicineCost),
  purchaseDay: range(LIMITS.purchaseDay),
  foodBudget: range(LIMITS.foodBudget),
  outingCap: range(LIMITS.outingCap),
  // Optional: settings saved before 2026-12-08 have no percentages.
  medicinePct: range([0, 100]).optional(),
  outingPct: range([0, 100]).optional(),
  savingsPct: range([0, 100]).optional(),
  // Optional: only settings saved with the new rules (2026-12-08) have these.
  subscriptionCost: range(SUB_LIMITS.subscriptionCost).optional(),
  subscriptionDay: range(SUB_LIMITS.subscriptionDay).optional(),
  subscriptionPct: range([0, 100]).optional(),
});

const base = { id, seq: z.int().min(0), date, at: time, editedAt: time.optional() };
const withAmount = { ...base, amount, note };

export const eventSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...base, type: z.literal("setup"), settings }),
  z.strictObject({ ...base, type: z.literal("settings"), settings }),
  z.strictObject({ ...withAmount, type: z.literal("income"), toSavings: z.int().min(0).max(MAX_AMOUNT).optional() }),
  z.strictObject({ ...withAmount, type: z.literal("spend"), bucket: z.enum(BUCKETS) }),
  z.strictObject({ ...withAmount, type: z.literal("deposit") }),
  z.strictObject({ ...withAmount, type: z.literal("withdrawal"), reason: z.string().trim().min(1).max(TEXT_MAX) }),
  z.strictObject({ ...withAmount, type: z.literal("medicine_bought") }),
  z.strictObject({ ...withAmount, type: z.literal("goal_bought"), goalId: id }),
]);

export const goalSchema = z.strictObject({
  id,
  name: z.string().trim().min(1).max(GOAL_NAME_MAX),
  amount,
  order: z.int().min(0),
  createdAt: time,
  celebratedAt: time.optional(),
  archivedAt: time.optional(),
});

// The chat passcode is never written to a backup file.
export const prefsSchema = z.strictObject({
  autoLockSeconds: z.union(AUTO_LOCK_CHOICES.map((s) => z.literal(s))),
  lastBackupAt: time.optional(),
});

export const backupSchema = z.strictObject({
  app: z.literal("expense-tracker"),
  v: z.literal(1),
  exportedAt: time,
  events: z.array(eventSchema).min(1).max(100_000),
  goals: z.array(goalSchema).max(1_000),
  prefs: prefsSchema,
});

const base64 = (max) => z.string().max(max).regex(/^[A-Za-z0-9+/]*={0,2}$/);

export const encryptedBackupSchema = z.strictObject({
  app: z.literal("expense-tracker"),
  v: z.literal(1),
  encrypted: z.literal(true),
  salt: base64(64),
  iterations: z.int(),
  iv: base64(64),
  data: base64(8 * 1024 * 1024),
});
