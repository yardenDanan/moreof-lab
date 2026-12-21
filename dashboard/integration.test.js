import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { observe, compare, plan, replay, classify } from "./experiment.js";
import { apply } from "./actions.js";
import { youtube, readAccount } from "./youtube.js";
import { DatabaseSync } from "node:sqlite";
const origin = "https://test.example";
const scope = "https://www.googleapis.com/auth/youtube.readonly";
await test("Google OAuth lifecycle with isolated SQLite and mock transport", async (t) => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("dashboard/grant.sql", "utf8"));
  t.after(() => db.close());
  const env = {
    GOOGLE_CLIENT_ID: "demo",
    GOOGLE_CLIENT_SECRET: "demo",
    YT_ORIGIN: origin,
    YT_KEY: Buffer.alloc(32, 2).toString("base64url"),
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          first: () => stmt.get(),
          bind: (arg) => ({ run: () => ({ meta: stmt.run(arg) }) }),
        };
      },
    },
  };
  const request = (op, method = "GET", cookie = "") =>
    youtube(
      new Request(origin + "/api/youtube/" + op, {
        method,
        headers: { origin, cookie, "content-type": "application/json" },
      }),
      env,
    );
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const u = new URL(url);
    calls.push(u.pathname);
    if (u.hostname === "www.googleapis.com") {
      assert.equal(opts.headers.Authorization, "Bearer fake-access");
      return Response.json({
        items: [
          {
            id: "abc",
            snippet: { title: "Example", resourceId: { channelId: "ch" } },
          },
        ],
      });
    }
    assert.equal(u.hostname, "oauth2.googleapis.com");
    if (u.pathname === "/revoke") {
      return new Response("");
    }
    const p = new URLSearchParams(opts.body);
    if (p.get("grant_type") === "authorization_code") {
      assert.ok(p.get("code_verifier"));
    } else {
      assert.equal(p.get("refresh_token"), "fake-refresh");
    }
    return Response.json({
      access_token: "fake-access",
      refresh_token: "fake-refresh",
      token_type: "Bearer",
      scope,
    });
  });
  const start = await request("start", "POST");
  const cookie = start.headers.get("set-cookie").split(";")[0];
  const auth = new URL((await start.json()).url);
  assert.equal(auth.searchParams.get("scope"), scope);
  assert.equal(auth.searchParams.get("code_challenge_method"), "S256");
  const state = auth.searchParams.get("state");
  for (const query of [
    "code=xyz&state=wrong",
    "error=access_denied&state=" + state,
  ]) {
    assert.match(
      (await request("callback?" + query, "GET", cookie)).headers.get(
        "location",
      ),
      /retry/,
    );
  }
  assert.equal(calls.length, 0);
  const end = await request("callback?code=ok&state=" + state, "GET", cookie);
  assert.match(end.headers.get("location"), /connected/);
  assert.ok(
    !db
      .prepare("SELECT sealed FROM youtube_grant")
      .get()
      .sealed.includes("fake-refresh"),
  );
  const account = await (await request("account", "POST")).json();
  assert.equal(account.subscriptions[0].id, "ch");
  assert.equal(account.likes[0].title, "Example");
  assert.equal((await request("delete", "POST")).status, 404);
  await assert.rejects(readAccount("fake", "home"));
  assert.equal(
    (await (await request("disconnect", "POST")).json()).revoked,
    true,
  );
  assert.equal((await request("account", "POST")).status, 409);
});
await test("Synthetic visibility, repeats, missing data and stop", () => {
  const p = plan({ more: ["Art"], less: ["Travel"] }, 0, 0, 2);
  const item = {
    id: "a",
    position: 1,
    visible: true,
    kind: "video",
    title: "Art",
  };
  const view = {
    session: "x",
    surface: "home",
    source: "synthetic",
    cards: [{ ...item, position: 2 }, item, { kind: "mix", visible: true }],
  };
  assert.deepEqual(
    observe(view, 2).map((x) => x.position),
    [1, 2],
  );
  assert.throws(() => observe(view, 3));
  assert.throws(() => observe({ ...view, surface: "subscriptions" }, 2));
  assert.throws(() => observe({ ...view, source: "api" }, 2));
  assert.throws(() => compare(p, [], []));
  assert.equal(classify("art and travel", p), "unknown");
  assert.deepEqual(
    replay(p).map((x) => x.delta),
    [20, -20],
  );
  const s = { tasks: [], events: [], mode: "stopped", design: p };
  assert.throws(() => apply(s, { type: "rehearse" }));
});
