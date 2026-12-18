import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "../src/domain";

const flag = d.initial.flags[0];
test("raising the threshold preserves all exposed users", () => {
  for (let i = 0; i < 500; i++) {
    const a = d.evaluate(flag, String(i));
    const b = d.evaluate({ ...flag, percent: 80 }, String(i));
    assert.equal(a.bucket, b.bucket);
    assert.ok(!a.enabled || b.enabled);
  }
});
test("the off switch overrides full rollout", () => {
  assert.equal(
    d.evaluate({ ...flag, percent: 100, enabled: false }, "x").enabled,
    false,
  );
  assert.equal(d.evaluate({ ...flag, percent: 0 }, "y").enabled, false);
});
test("publish creates a restore point", () => {
  const next = d.apply(
    d.initial,
    { type: "publish", flag: { ...flag, percent: 0 } },
    1,
  );
  assert.deepEqual(next.changes[0].flag, flag);
});

test("stored snapshots reject malformed state", () => {
  assert.ok(d.savedState.safeParse(d.initial).success);
  assert.equal(d.savedState.safeParse({}).success, false);
});

test("preview impact counts entries, exits and retained members separately", () => {
  assert.deepEqual(
    d.impact({ ...flag, percent: 0 }, { ...flag, percent: 100 }),
    { enter: 200, exit: 0, retained: 0 },
  );
  assert.equal(d.impact(flag, { ...flag, percent: 95 }).exit, 0);
  assert.equal(d.impact(flag, { ...flag, enabled: false }).retained, 0);
});
