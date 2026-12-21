import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { chromium } from "playwright";
const origin = "https://lab.example",
  issuer = "https://auth.example",
  owner = "owner@example.org";
await test("Private lab, isolated D1 and responsive controls", async (t) => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "test", alg: "RS256" };
  const sign = (email, aud = "lab") =>
    new SignJWT({ email })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setAudience(aud)
      .setSubject("tester")
      .setIssuer(issuer)
      .setExpirationTime("10m")
      .sign(privateKey);
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: "test",
          modules: true,
          scriptPath: ".cloudflare/output/v1/workers/default/bundle/index.js",
          compatibilityDate: "2026-12-17",
          bindings: {
            ACCESS_ISSUER: issuer,
            ACCESS_AUD: "lab",
            OWNER_EMAIL: owner,
          },
          d1Databases: ["DB"],
          outboundService: (req) =>
            req.url === issuer + "/cdn-cgi/access/certs"
              ? Response.json({ keys: [jwk] })
              : new Response(null, { status: 404 }),
        },
      ],
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  await db.exec(
    readFileSync("dashboard/schema.sql", "utf8").replaceAll("\n", " "),
  );
  const header = "cf-access-jwt-assertion";
  const token = await sign(owner);
  const get = (jwt) =>
    mf.dispatchFetch(origin + "/api/state", { headers: { [header]: jwt } });
  for (const invalid of [
    "",
    await sign("other@example.org"),
    await sign(owner, "another"),
  ]) {
    assert.equal((await get(invalid)).status, 403);
  }
  assert.equal((await get(token)).status, 200);
  const post = (action, source = origin) =>
    mf.dispatchFetch(origin + "/api/state", {
      method: "POST",
      headers: {
        "content-length": String(JSON.stringify(action).length),
        origin: source,
        [header]: token,
        "content-type": "application/json",
      },
      body: JSON.stringify(action),
    });
  assert.equal(
    (
      await post(
        { revision: 0, type: "toggle", id: "labels" },
        "https://other.example",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await post({
        revision: 0,
        type: "budget",
        minutes: -1,
        runs: 1,
        reserve: 20,
      })
    ).status,
    400,
  );
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.route("**/*", async (route) => {
    const req = route.request();
    if (new URL(req.url()).origin !== origin) {
      await route.abort();
      return;
    }
    const r =
      req.method() === "POST"
        ? await post(req.postDataJSON(), req.headers().origin)
        : await mf.dispatchFetch(req.url(), { headers: { [header]: token } });
    await route.fulfill({
      status: r.status,
      headers: Object.fromEntries(r.headers),
      body: await r.text(),
    });
  });
  await p.goto(origin);
  await p.locator("canvas").waitFor();
  for (const width of [1366, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.locator("select").selectOption("1");
  await p.getByText("View data").click();
  await p
    .locator("dialog")
    .getByText("493 participants", { exact: false })
    .waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Add task", exact: true }).click();
  await p.locator("dialog input").fill("Check <b>escaping</b>");
  await p.locator("dialog button.primary").click();
  await p.locator("dialog").waitFor({ state: "hidden" });
  await p.getByRole("link", { name: "Queue", exact: true }).click();
  await p.locator(".task").getByText("Check <b>escaping</b>").waitFor();
  await p.locator(".raise").last().click();
  await p.locator(".task").first().getByText("Check <b>escaping</b>").waitFor();
  await p.locator(".tick").first().click();
  await p.locator(".done").waitFor();
  await p.locator(".done .tick").click();
  await p.locator(".done").waitFor({ state: "detached" });
  await p.getByRole("link", { name: "Operations", exact: true }).click();
  await p.locator(".wide").click();
  await p.locator("[name=minutes]").fill("35");
  await p.getByText("Save limits").click();
  await p.getByText("35 min", { exact: true }).waitFor();
  await p.reload();
  await p.getByText("35 min", { exact: true }).waitFor();
  assert.equal(
    (await post({ revision: 0, type: "toggle", id: "labels" })).status,
    409,
  );
  const saved = await (await get(token)).json();
  assert.equal(saved.revision, 5);
  assert.equal(saved.budget.minutes, 35);
  assert.equal(saved.tasks[0].done, false);
  await p.getByText("Pause new runs").click();
  await p.getByText("Resume dispatch").click();
  await p.getByText("Emergency stop").click();
  await p.getByText("Clear stop and pause").click();
  await p.getByText("Resume dispatch").waitFor();
  const fresh = await (await get(token)).json();
  assert.equal(fresh.mode, "paused");
  const result = {
    finding: "An example <b>finding</b>",
    sample: "Sample",
    reason: "Compare variation",
    caution: "Example",
    next: "overlap",
    values: {
      "Control P10": -2.5,
      "Control median": 0.3,
      "Control P90": 6.2,
      "Viewing median": 11.2,
    },
  };
  const curves = Object.fromEntries(
    ["Fixed", "Feedback", "None"].map((k) => [
      k,
      {
        path: Array.from({ length: 29 }, (_, i) => 10 + i),
        error: 10,
        units: 0,
      },
    ]),
  );
  fresh.report = {
    created: "2026-01-01",
    timing: {
      surface: "h",
      status: "supported",
      sizes: [55, 50],
      earlier: "first week",
      later: "second week",
      estimate: 4,
      discovery: 5,
      interval: [1, 7],
      excluded: 3,
      rows: 1000,
      candidates: 6,
      checks: { 1: { sizes: [55, 50], estimate: 5 } },
    },
    proxy: {
      n: 30,
      channels: 6,
      topics: ["Science", "Computing", "Food"],
      models: {
        word: { accuracy: 63 },
        char_wb: {
          accuracy: 75,
          matrix: [
            [2, 1, 0],
            [0, 1, 0],
            [1, 0, 1],
          ],
          coverage: 75,
          accepted: 80,
        },
      },
    },
    papers: [{ title: "<script>untrusted</script>", doi: "10.1111/test" }],
    simulation: Object.fromEntries(
      ["No response", "Fast decay", "Persistent", "Biased labels"].map((k) => [
        k,
        curves,
      ]),
    ),
  };
  fresh.history = [{ topic: "noise", end: Date.now(), result }];
  await db.prepare("UPDATE lab SET state=?").bind(JSON.stringify(fresh)).run();
  await p.reload();
  await p.getByRole("link", { name: "Research", exact: true }).click();
  await p.getByText("An example <b>finding</b>").waitFor();
  await p.getByText("Selection and uncertainty").click();
  await p.getByText("Where the classifier struggles").click();
  await p.getByText("<script>untrusted</script>", { exact: false }).waitFor();
  await p.getByLabel("Simulation scenario").selectOption("1");
  assert.equal(await p.getByLabel("Simulation scenario").inputValue(), "1");
  assert.equal(await p.locator(".curve polyline").count(), 3);
  await p.getByText("Plan a label audit", { exact: false }).click();
  assert.match(await p.locator("dialog input").inputValue(), /two reviewers/);
  await p.keyboard.press("Escape");
  for (const width of [320, 390, 1366]) {
    await p.setViewportSize({ width, height: 850 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.getByText("Add to queue").click();
  assert.match(await p.locator("dialog input").inputValue(), /90th/);
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Overview", exact: true }).click();
  await p.getByText("Set topics").click();
  await p.getByLabel("More of", { exact: true }).fill("Arts\nMusic");
  await p.getByLabel("Less of", { exact: true }).fill("music");
  await p.getByText("Save preferences").click();
  await p.getByText(/Use distinct topics/).waitFor();
  await p.getByLabel("Less of", { exact: true }).fill("<b>spoilers</b>");
  await p.getByText("Save preferences").click();
  await p.getByText("Edit topics").waitFor();
  await p.reload();
  await p.getByText("<b>spoilers</b>").waitFor();
  const current = await (await get(token)).json();
  assert.deepEqual(current.preferences.more, ["Arts", "Music"]);
  assert.equal(
    (
      await post({
        type: "preferences",
        more: ["a"],
        less: ["A"],
        revision: current.revision,
      })
    ).status,
    400,
  );
  await p.getByText("View setup details").click();
  await p.getByText(origin + "/api/youtube/callback").waitFor();
  await p.keyboard.press("Escape");
  await p.getByText("Plan rehearsal").click();
  await p.locator("dialog select[name=more]").selectOption("1");
  await p.getByText("Save plan").click();
  await p.getByText("Run synthetic test").click();
  await p.getByText(/Scripted example only/).waitFor();
  await p.reload();
  await p.getByText(/Scripted example only/).waitFor();
  await p.setViewportSize({ width: 320, height: 850 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.equal(
    (await (await get(token)).json()).design.result[0].name,
    "Music",
  );
  assert.equal(
    (await mf.dispatchFetch(origin + "/api/youtube/status")).status,
    403,
  );
  assert.deepEqual(errors, []);
});
