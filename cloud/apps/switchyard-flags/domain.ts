import { z } from "zod";

const flag = z.strictObject({
  key: z.string().regex(/^[a-z][a-z0-9-]{2,35}$/),
  enabled: z.boolean(),
  percent: z.int().min(0).max(100),
});
export type Flag = z.infer<typeof flag>;
export type State = {
  flags: Flag[];
  changes: { version: number; flag: Flag }[];
};
export const initial: State = {
  flags: [
    { key: "smart-search", enabled: true, percent: 35 },
    { key: "express-checkout", enabled: true, percent: 80 },
    { key: "compact-nav", enabled: false, percent: 20 },
    { key: "new-onboarding", enabled: true, percent: 100 },
  ],
  changes: [],
};
export const schema = z.strictObject({ type: z.literal("publish"), flag });
export function evaluate(f: Flag, user: string) {
  // Hash a flag-specific key so a cohort remains stable when only the percentage changes.
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(f.key + ":" + user)) {
    hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  }
  const bucket = hash % 10000;
  return { bucket, enabled: f.enabled && bucket < f.percent * 100 };
}
export function apply(
  s: State,
  a: z.infer<typeof schema>,
  revision: number,
): State {
  const current = s.flags.find((f) => f.key === a.flag.key);
  if (!current) throw new RangeError("Select a configured flag.");
  return {
    flags: s.flags.map((f) => (f.key === a.flag.key ? a.flag : f)),
    changes: [{ version: revision, flag: current }, ...s.changes].slice(0, 12),
  };
}
export const report = (s: State) =>
  s.flags.map((f) => ({
    flag: f.key,
    exposurePercent: f.enabled ? f.percent : 0,
  }));

// Validate persisted data before it reaches a view.
export const savedState = z.object({
  flags: z.array(flag).min(1),
  changes: z.array(z.object({ version: z.int(), flag })),
});

export function impact(before: Flag, after: Flag) {
  const counts = { enter: 0, exit: 0, retained: 0 };
  for (let i = 0; i < 200; i++) {
    const id = "guest-" + i;
    const old = evaluate(before, id).enabled,
      next = evaluate(after, id).enabled;
    if (old && next) counts.retained++;
    else if (next) counts.enter++;
    else if (old) counts.exit++;
  }
  return counts;
}
