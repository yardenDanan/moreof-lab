import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { observe } from "./experiment.js";

// Only in the local test browser. Never injected into a third-party page.
function snapshot() {
  if (location.href !== "about:blank") {
    throw Error("Fixture only");
  }
  const feed = document.querySelector("[data-lab]");
  const cards = Array.from(feed.children).map((el) => {
    const box = el.getBoundingClientRect();
    const visible =
      box.height > 0 &&
      box.width > 0 &&
      box.top >= 0 &&
      box.bottom <= innerHeight &&
      box.left >= 0 &&
      box.right <= innerWidth &&
      getComputedStyle(el).visibility === "visible";
    return {
      id: el.dataset.video,
      kind: el.dataset.kind,
      visible,
      title: el.textContent,
      x: box.left,
      y: box.top,
    };
  });
  cards.sort((a, b) => a.y - b.y || a.x - b.x);
  return {
    session: "fixture",
    source: "synthetic",
    surface: feed.dataset.lab,
    cards: cards.map((c, i) => ({ ...c, position: i + 1 })),
  };
}
await test("Local DOM replay measures visible positions across layouts", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("**/*", (route) => route.abort());
  await page.setContent(`<style>body{margin:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}article{height:100px}</style>
 <main data-lab="home">
 <article data-video="repeat" data-kind="video">First</article>
 <article data-kind="ad">Ad</article>
 <article data-kind="short">Shelf</article>
 <article data-video="repeat" data-kind="video">Second exposure</article>
 <article data-video="hidden" data-kind="video" style="visibility:hidden">Hidden</article>
 <article data-video="later" data-kind="video">Last</article></main>`);
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 450 });
    const view = await page.evaluate(snapshot);
    assert.deepEqual(
      observe(view, 2).map((c) => c.position),
      [1, 4],
    );
    if (width === 320) {
      assert.throws(() => observe(view, 3));
    } else {
      assert.equal(observe(view, 3).at(-1).id, "later");
    }
  }
});
