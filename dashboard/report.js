const y = (v) => 150 - Number(v) * 1.4;
const numbers = (n) => Number(n).toLocaleString("en-US");
const format = (n) => Number(n).toFixed(2);
const actions = ["None", "Fixed", "Feedback"];
const scenarios = ["No response", "Fast decay", "Persistent", "Biased labels"];
const colors = ["#849794", "#d27c31", "#08765e"];
const safe = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export function insight(data, full = false) {
  if (!data) {
    return "";
  }
  const t = data.timing;
  if (t.status === "insufficient") {
    return '<article class="card review">Too few participants to evaluate a timing hypothesis.</article>';
  }
  const [lo, hi] = t.interval;
  const low = Math.min(lo, t.discovery, 0) - 1,
    high = Math.max(hi, t.discovery, 0) + 1;
  const pos = (v) => (100 * (v - low)) / (high - low);
  return `<article class="card review">
 <div class="row"><span class="eyebrow">TIMING · ${safe(t.surface)} · OFFLINE</span><small>${t.status === "supported" ? "Same direction in holdout" : "Uncertain in holdout"}</small></div>
 <h2>Did the viewing effect change?</h2>
 <p>From the ${safe(t.earlier)} to the ${safe(t.later)}, the viewing group’s change in news share was <strong>${format(Math.abs(t.estimate))} percentage points ${t.estimate >= 0 ? "above" : "below"} control</strong> in a separate group of ${numbers(Number(t.sizes[0]) + Number(t.sizes[1]))} participants.</p>
 <div class="row"><strong>Held-out estimate</strong><span>${format(t.estimate)} pp</span></div>
 <div class="interval" aria-hidden="true"><b style="left:${pos(0)}%"></b><i style="left:${pos(lo)}%;width:${pos(hi) - pos(lo)}%"></i><em style="left:${pos(t.estimate)}%"></em><u style="left:${pos(t.discovery)}%"></u></div>
 <small>95% interval · ${format(lo)} to ${format(hi)} pp &nbsp; ◇ Discovery · ${format(t.discovery)} pp</small>
 <p>Source h likely means Home and u likely means Up Next. The mapping is unconfirmed.</p>
 ${
   full
     ? `<details><summary>Selection and uncertainty</summary><p>Selected the strongest standardized contrast among ${numbers(t.candidates)} eligible comparisons on one participant split. Tested once on ${numbers(t.sizes[0])} controls and ${numbers(t.sizes[1])} viewers with at least ten recommendations per relevant week and source. The interval resamples people within groups. This is an exploratory check within one study.</p>
 <p>${numbers(t.excluded)} of ${numbers(t.rows)} rows were excluded because the recorded phase and calendar week disagreed.</p>
 ${
   t.checks
     ? `<table><thead><tr><th>Min / week</th><th>People</th><th>Change</th></tr></thead><tbody>${Object.entries(
         t.checks,
       )
         .map(
           ([k, c]) =>
             `<tr><td>${numbers(k)}</td><td>${numbers(c.sizes[0] + c.sizes[1])}</td><td>${c.estimate === null ? "Too few" : format(c.estimate) + " pp"}</td></tr>`,
         )
         .join("")}</tbody></table>`
     : ""
 }</details>`
     : '<a class="link" href="#Research">Explore evidence and simulations →</a>'
 }
 </article>`;
}

export function proxy(data, queued = false) {
  if (!data) {
    return "";
  }
  const p = data.proxy;
  return `<article class="card review"><span class="eyebrow">MEASUREMENT · PROXY ONLY</span><h2>Can we trust titles alone?</h2>
 <p>Hold personal testing. We checked ${numbers(p.n)} titles from ${numbers(p.channels)} channels against broad channel categories. Individual videos still need independent labels.</p>
 ${["word", "char_wb"].map((k, i) => `<div class="row"><strong>${i ? "Character fragments" : "Words"}</strong><span>${numbers(p.models[k].accuracy)}% match</span></div><div class="match"><i style="width:${Math.min(100, Number(p.models[k].accuracy))}%"></i></div>`).join("")}
 <details><summary>Where the classifier struggles</summary><p>Each channel was held out in turn. Rows show the assigned channel category. Columns show the character model’s predictions.</p>
 <table class="matrix"><thead><tr><th>Topic</th>${p.topics.map((k) => `<th>${safe(k)}</th>`).join("")}</tr></thead><tbody>${p.models.char_wb.matrix.map((row, i) => `<tr><th>${safe(p.topics[i])}</th>${row.map((v, j) => `<td style="background:rgba(${i === j ? "24,155,112" : "234,137,52"},${(v / Math.max(1, ...row)) * 0.35})">${numbers(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>
 <p>Keeping only character predictions with model scores of at least 0.8 retained ${numbers(p.models.char_wb.coverage)}% of titles. Match among retained titles was ${p.models.char_wb.accepted === null ? "unavailable" : numbers(p.models.char_wb.accepted) + "%"}. These scores are uncalibrated.</p></details>
 ${queued ? '<a class="link" href="#Queue">View label audit in queue →</a>' : '<button class="link" data-action="benchmark">Plan a label audit →</button>'}</article>`;
}
export function simulation(data, index = 2) {
  if (!data) {
    return "";
  }
  const current = data.simulation[scenarios[index]];
  const ticks = [0, 7, 14, 21, 28];

  return `<article class="card review"><span class="eyebrow">SIMULATION · SYNTHETIC</span><h2>Can feedback reach a 30% target?</h2>
 <select class="scenario" aria-label="Simulation scenario">${scenarios.map((k, i) => `<option value="${i}" ${index === i ? "selected" : ""}>${k}</option>`).join("")}</select>
 <svg viewBox="0 0 400 176" role="img" aria-label="Mean topic share over 28 simulated days. Target 30 percent. Inputs stop after day 21." class="curve">
 <rect x="297" y="7" width="90" height="143" fill="#eff4ee"/>
 ${[0, 30, 60, 90].map((v) => `<text x="0" y="${y(v) + 4}">${v}%</text><path d="M36 ${y(v)} H386" stroke="${v === 30 ? "#416458" : "#e2eae8"}" stroke-dasharray="${v === 30 ? "4 3" : "0"}"/>`).join("")}
 ${ticks.map((d) => `<text x="${36 + d * 12.4}" y="168" text-anchor="middle">${d}</text>`).join("")}
 ${actions.map((k, i) => `<polyline points="${current[k].path.map((v, d) => [36 + d * 12.4, y(v)].join(",")).join(" ")}" fill="none" stroke="${colors[i]}" stroke-width="2.8" stroke-dasharray="${i === 1 ? "6 3" : "0"}"/>`).join("")}</svg>
 <small>Day 0–28 · shaded week has no input</small>
 <table><thead><tr><th>Strategy</th><th>Error</th><th>Day 28</th></tr></thead><tbody>${actions.map((k, i) => `<tr><th><i style="color:${colors[i]}">●</i> ${k}</th><td>${format(current[k].error)} pp</td><td>${format(current[k].path.at(-1))}%</td></tr>`).join("")}</tbody></table>
 <details><summary>Assumptions and effort</summary><p>Each scenario uses 1,000 simulated paths starting at 10%. Error is the mean absolute gap from target on days 15–21. Feedback adjusts input from noisy samples. Fixed uses half intensity. The final week tests decay. These assumptions have no calibration to YouTube.</p><p>Input units · fixed ${format(current.Fixed.units)}, feedback ${format(current.Feedback.units)}. Strategies may use different effort.</p></details></article>`;
}
export function sources(data) {
  if (!data) {
    return "";
  }
  return `<article class="card review"><span class="eyebrow">EUROPE PMC · CANDIDATES</span><h2>Reading list</h2><small>Search results · ${safe(new Date(data.created).toLocaleDateString())}</small>${data.papers.map((p) => `<p><a href="https://doi.org/${encodeURIComponent(p.doi).replace("%2F", "/")}" target="_blank" rel="noreferrer">${safe(p.title)} ↗</a><small>${["10.1073/pnas.2313377121", "10.1073/pnas.2318127122"].includes(p.doi) ? "Reviewed · see evidence library" : "Awaiting review"}</small></p>`).join("")}</article>`;
}
