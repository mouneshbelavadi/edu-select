import { db } from '@/lib/db';

/** Reserve a conservative upper bound before a paid call; no refunds or retries. */
export async function reserveChatBudget(promptBytes: number): Promise<boolean> {
  const cap = Number(process.env.AI_DAILY_COST_CAP_USD);
  const inputRate = Number(process.env.AI_INPUT_USD_PER_MILLION);
  const outputRate = Number(process.env.AI_OUTPUT_USD_PER_MILLION);
  if (![cap, inputRate, outputRate].every(n => Number.isFinite(n) && n > 0 && n <= 1000) || promptBytes > 12000) return false;
  // One token per UTF-8 byte plus a conservative framing allowance; output/thinking bounded in provider config.
  const cost = Math.ceil((promptBytes + 2048) * inputRate + 512 * outputRate);
  const limit = Math.floor(cap * 1e6);
  if (cost > limit) return false;
  const day = new Date().toISOString().slice(0, 10);
  const rows = await db.$queryRaw<{ day: string }[]>`INSERT INTO "AiDailyBudget" ("day", "reservedMicros") VALUES (${day}, ${cost}) ON CONFLICT ("day") DO UPDATE SET "reservedMicros" = "AiDailyBudget"."reservedMicros" + ${cost} WHERE "AiDailyBudget"."reservedMicros" + ${cost} <= ${limit} RETURNING "day"`;
  return rows.length === 1;
}
