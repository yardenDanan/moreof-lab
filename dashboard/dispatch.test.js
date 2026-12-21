import { buildSync } from "esbuild";
import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatch, control, expire } from "./dispatch.js";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
const claim = {
  type: "claim",
  id: crypto.randomUUID(),
  remaining: 65,
  topic: "noise",
};
const state = () => ({ events: [] });
const now = 100_000;
await test("one lease, fail closed, stop latch, expiry, finite budget", () => {
  const s = state();
  for (const remaining of [undefined, null, 40, -1, 101]) {
    assert.equal(dispatch(s, { ...claim, remaining }, now).status, "blocked");
  }
  assert.equal(dispatch(s, claim, now).status, "running");
  assert.equal(dispatch(s, claim, now).status, "busy");
  assert.equal(
    dispatch(s, { ...claim, id: crypto.randomUUID() }, now).status,
    "busy",
  );
  control(s, "stop");
  assert.throws(() => control(s, "resume"));
  assert.equal(dispatch(s, { ...claim, type: "beat" }, now + 5).status, "stop");
  expire(s, now + 41_000);
  assert.equal(s.history[0].seconds, 120);
  assert.equal(s.mode, "stopped");
  control(s, "clear");
  assert.equal(s.mode, "paused");
  control(s, "resume");
  const other = { ...claim, id: crypto.randomUUID() };
  for (const budget of [
    { runs: 1, minutes: 6, reserve: 1 },
    { runs: 3, minutes: 2, reserve: 1 },
    { runs: 3, minutes: 6, reserve: 66 },
  ]) {
    s.budget = budget;
    assert.equal(dispatch(s, other, now + 42_000).status, "blocked");
  }
  s.budget = null;
  dispatch(s, other, now + 43_000);
  assert.equal(
    dispatch(s, { ...other, type: "beat", remaining: null }, now + 44_000)
      .status,
    "stop",
  );
  assert.equal(
    dispatch(s, { ...other, type: "abort" }, now + 45_000).status,
    "cancelled",
  );
});
await test("authenticated isolated relay, idempotent receipt", async (t) => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: "relay",
          modules: true,
          script: buildSync({
            entryPoints: ["dashboard/machine.js"],
            bundle: true,
            format: "esm",
            write: false,
          }).outputFiles[0].text,
          compatibilityDate: "2026-12-17",
          bindings: { MACHINE_KEY: "test" },
          d1Databases: ["DB"],
        },
      ],
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  await db.exec(
    readFileSync("dashboard/schema.sql", "utf8").replaceAll("\n", " "),
  );
  const post = (a, key = "test") =>
    mf.dispatchFetch("https://example.org/run", {
      method: "POST",
      headers: { authorization: key },
      body: JSON.stringify(a),
    });
  assert.equal((await post(claim, "fail")).status, 403);
  assert.equal((await (await post(claim)).json()).status, "running");
  const finish = {
    ...claim,
    type: "finish",
    result: {
      finding: "Test",
      caution: "test",
      reason: "test",
      next: "overlap",
      sample: "sample",
      values: { a: 1, b: 2 },
    },
  };
  for (let i = 0; i < 2; i++) {
    assert.equal((await (await post(finish)).json()).status, "complete");
  }
  assert.equal(
    JSON.parse((await db.prepare("SELECT state FROM lab").first()).state)
      .history.length,
    1,
  );
});
