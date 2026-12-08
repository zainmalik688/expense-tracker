// Best-effort rate limit: at most 10 requests a minute and 100 a day.
// Honest limit: each serverless copy of the function has its own memory, so the
// counts are approximate. The hard limits are the passcode and the provider's own
// free quota (no card, so the worst case is "chat stops until tomorrow", never a bill).
const PER_MINUTE = 10;
const PER_DAY = 100;
const MINUTE = 60_000;
const DAY = 86_400_000;

let times = [];

// Records one request at `now` and says whether it is allowed.
export function allowRequest(now = Date.now()) {
  times = times.filter((t) => now - t < DAY);
  const lastMinute = times.filter((t) => now - t < MINUTE).length;
  if (lastMinute >= PER_MINUTE || times.length >= PER_DAY) return false;
  times.push(now);
  return true;
}

export function resetRateLimit() {
  times = [];
}
