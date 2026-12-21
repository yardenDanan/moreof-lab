import { capabilities } from "./experiment.js";
import { preferences } from "./personal.js";
import { insight, proxy, simulation, sources } from "./report.js";
let scenarioIndex = 2;
import { limits, titles } from "./dispatch.js";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
} from "chart.js";
import {
  createElement,
  LayoutGrid,
  BookOpen,
  ListChecks,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowRight,
  ArrowUp,
  Plus,
  X,
  Clock3,
  CircleCheck,
  LogOut,
  Monitor,
  FlaskConical,
  ChevronRight,
  ChevronDown,
  FileText,
} from "lucide";
Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
);
const root = document.querySelector("#root"),
  modal = document.querySelector("dialog"),
  toast = document.querySelector("#toast");
const icon = (shape, size = 18) =>
  createElement(shape, {
    width: size,
    height: size,
    "stroke-width": 1.8,
    "aria-hidden": true,
  }).outerHTML;
const safe = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const repo = "https://github.com/yardenDanan/moreof-lab/blob/main/research/";
const evidence = [
  [
    "E04",
    "News exposure rose after viewing",
    "Independent analysis",
    "14.31 pp",
    "Among 740 participants observed across three phases on source h, the news share increased by 14.31 percentage points more than control during treatment. The approximate 95% interval spans 12.54–16.08 points. The Home mapping is provisional. Selection after assignment may bias the result.",
    repo + "YT-001-results.md#e04--independent-reanalysis-of-published-data",
  ],
  [
    "E01",
    "Viewing history and news recommendations",
    "Yu et al. · 2024",
    "1,188 people",
    "The authors combined Home and Up Next. In the intervention arm, average news share rose from 7.90% to 16.42% during treatment and was 19.02% the following week. Their activity threshold differs from our complete-case analysis.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC11604067/",
  ],
  [
    "E02",
    "Feedback works differently across surfaces",
    "Liu et al. · 2024",
    "139 runs",
    "Repeated “Not interested” feedback reduced topic share by 88% on Home versus 9% on video pages in simulated runs. These are relative changes after concentrated viewing, across four topics.",
    "https://arxiv.org/pdf/2307.14551#page=6",
  ],
  [
    "E03",
    "Unwanted recommendations still return",
    "Mozilla · 2022",
    "22,722 donors",
    "Channel suppression prevented about 43% of unwanted recommendations versus control. “Not interested” prevented about 11%. The study measured similarity to rejected videos. It did not measure which topics replaced them.",
    "https://www.mozillafoundation.org/documents/264/Mozilla-Report-YouTube-User-Controls.pdf#page=23",
  ],
  [
    "E05",
    "Recommendation surfaces adapt at different speeds",
    "Hosseinmardi et al. · 2024",
    "Bot study",
    "When simulated viewers changed to moderate content, the sidebar shifted faster than Home. This is evidence about partisan history under a particular protocol. It cannot set a general time limit for changing a personal feed.",
    "https://doi.org/10.1073/pnas.2313377121",
  ],
  [
    "E06",
    "Feed composition and personal outcomes differ",
    "Liu et al. · 2025",
    "4 experiments",
    "Four experiments in a YouTube-like interface found limited short-term effects on political attitudes. Measure what people see, what they watch and how they feel about it separately.",
    "https://doi.org/10.1073/pnas.2318127122",
  ],
];
const surfaces = [
  [
    "Home*",
    740,
    14.31,
    16.47,
    [
      [5.017, 20.499, 22.63],
      [5.112, 5.933, 6.574],
      [5.616, 6.791, 6.763],
    ],
  ],
  [
    "Up Next*",
    493,
    9.94,
    13.43,
    [
      [4.555, 13.916, 18.34],
      [3.858, 4.457, 4.704],
      [5.71, 5.129, 6.065],
    ],
  ],
  [
    "Combined",
    750,
    13.38,
    16.09,
    [
      [4.948, 18.739, 21.687],
      [4.667, 5.535, 5.947],
      [5.918, 6.328, 6.565],
    ],
  ],
];
const groups = ["Viewing", "Reminder", "Control"],
  colors = ["#087b64", "#e39032", "#7966ce"],
  phases = ["Baseline", "Treatment", "Follow-up"];
const tabs = [
  ["Overview", LayoutGrid],
  ["Research", BookOpen],
  ["Queue", ListChecks],
  ["Operations", SlidersHorizontal],
];
let state,
  chart,
  surface = 0,
  busy = false,
  timer;
const nav = () =>
  Math.max(
    0,
    tabs.findIndex(([name]) => location.hash === "#" + name),
  );
const openTasks = () => state.tasks.filter((t) => !t.done);
const button = (cmd, label, cls = "") =>
  `<button class="${cls}" data-action="${cmd}">${label}</button>`;
const ext = (url, name) =>
  `<a href="${url}" target="_blank" rel="noreferrer">${name} ${icon(ArrowUpRight, 16)}</a>`;
function notify(message) {
  clearTimeout(timer);
  toast.textContent = message;
  timer = setTimeout(() => (toast.textContent = ""), 3800);
}
function dialog(title, body) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${button("close", icon(X), "square")}</div>${body}`;
  modal.querySelector(".square").ariaLabel = "Close";
  if (!modal.open) {
    modal.showModal();
  }
  modal.querySelector("input")?.focus();
}
async function request(change) {
  if (busy && change?.type !== "stop") {
    return;
  }
  busy = true;
  try {
    const r = await fetch(
      "/api/state",
      change
        ? {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ...change, revision: state.revision }),
          }
        : {},
    );
    if (r.status === 401) {
      location.reload();
      return;
    }
    if (r.status === 409 && change?.type === "stop") {
      busy = false;
      if (!change.retry) {
        await request({ type: "stop", retry: true });
        return;
      }
      notify("Stop unconfirmed. Retry immediately.");
      return;
    }
    if (r.status === 409) {
      modal.close();
      notify("Queue changed on another device. Review and retry.");
      state = await (await fetch("/api/state")).json();
    } else if (!r.ok) {
      throw Error("Could not save. Check the values and retry.");
    } else {
      const incoming = await r.json();
      if (state && incoming.revision < state.revision) {
        return;
      }
      state = incoming;
      if (change) {
        modal.close();
        notify("Changes saved");
      }
    }
    render();
  } catch (error) {
    if (!state) {
      root.innerHTML =
        '<main>Unable to load the lab. <a href="/">Retry</a></main>';
    }
    if (modal.open) {
      modal.querySelector("[role=alert]").textContent =
        "Save failed. Check your connection and retry.";
    } else {
      notify(error.message);
    }
  } finally {
    busy = false;
  }
}
function graph() {
  const [name, count, lift, after] = surfaces[surface];
  return `<article class="card chart"><div class="row"><h2>News recommendations</h2><label class="select"><select aria-label="Recommendation surface">${surfaces.map(([s], i) => `<option value="${i}" ${i === surface ? "selected" : ""}>${s}</option>`).join("")}</select>${icon(ChevronDown, 15)}</label></div>
 <div class="metric">+${lift.toFixed(2)} <small>pp</small> ${icon(ArrowUpRight, 27)}</div>
 <div class="muted">Treatment lift vs. control · ${count} participants</div>
 <div class="legend">${groups.map((g, i) => `<span><b style="background:${colors[i]}"></b>${g}</span>`).join("")}</div>
 <div class="canvas"><canvas aria-label="News share during three study phases. Open data for exact values." role="img"></canvas></div>
 <div class="row foot"><span>Week after treatment <strong>+${after.toFixed(2)} pp</strong></span>${button("data", "View data " + icon(ArrowRight, 15), "link")}</div>
 ${surface === 2 ? "" : `<div class="note">* ${name.slice(0, -1)} is an inferred source label. ${button("evidence:0", "See limitations", "link")}</div>`}</article>`;
}
function plot() {
  const canvas = document.querySelector("canvas");
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext("2d"),
    grad = ctx.createLinearGradient(0, 0, 0, canvas.parentElement.clientHeight);
  grad.addColorStop(0, "rgba(25,173,123,.19)");
  grad.addColorStop(1, "rgba(25,173,123,0)");
  Chart.defaults.font.family = "Inter, sans-serif";
  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: phases,
      datasets: groups.map((label, i) => ({
        label,
        data: surfaces[surface][4][i],
        borderColor: colors[i],
        backgroundColor: i ? colors[i] : grad,
        pointBackgroundColor: colors[i],
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 6,
        borderWidth: i ? 2 : 3,
        borderDash: i === 1 ? [5, 4] : [],
        fill: i === 0,
      })),
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      layout: { padding: { right: 5 } },
      plugins: {
        tooltip: {
          callbacks: {
            label: (c) => c.dataset.label + " " + c.raw.toFixed(2) + "%",
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: "#656e70", padding: 8 },
        },
        y: {
          min: 0,
          max: 25,
          border: { display: false, dash: [4, 4] },
          grid: { color: "#e4e9e7" },
          ticks: {
            stepSize: 5,
            callback: (x) => x + "%",
            padding: 8,
            color: "#76807f",
          },
        },
      },
    },
  });
}
function tasks(list) {
  return (
    list
      .map(
        (
          t,
          i,
        ) => `<div class="task ${t.done ? "done" : ""}"><button class="tick" data-action="toggle:${t.id}" aria-label="${t.done ? "Reopen" : "Complete"} ${safe(t.title)}">${t.done ? icon(CircleCheck) : "<i></i>"}</button>
 <div>${!i && !t.done ? "<small>UP NEXT</small>" : ""}${safe(t.title)}</div>
 ${!t.done && i ? button("promote:" + t.id, icon(ArrowUp, 16), "raise") : ""}</div>`,
      )
      .join("") || "<p>No open tasks.</p>"
  );
}
function queue(compact = false) {
  const pending = openTasks(),
    done = state.tasks.filter((t) => t.done);
  return `<article class="card queue"><div class="row"><h2>Research queue <em>${pending.length}</em></h2>${button("add", icon(Plus), "square")}</div>
 ${tasks(compact ? pending.slice(0, 3) : pending)}
 ${compact ? '<a class="link more" href="#Queue">Manage queue ' + icon(ArrowRight, 15) + "</a>" : done.length ? "<h3>Completed</h3>" + tasks(done) : ""}</article>`;
}
function active() {
  return state.active && state.active.until > Date.now();
}
function ops() {
  const b = state.budget,
    stop = state.mode === "stopped",
    paused = state.mode === "paused",
    stale = state.active && !active();
  return `<article class="card ops"><div class="row"><h2>Research Lead</h2><span class="pill">${stop ? "Stopped" : stale ? "Lease expired" : paused ? "Paused" : active() ? "Running" : "Idle"}</span></div>
 <p class="row"><span>${icon(Monitor)} Mac worker</span><strong>${active() ? "Connected" : stale ? "Stale" : "Offline"}</strong></p>
 ${active() ? `<p>${titles[state.active.topic]}</p>` : ""}
 ${stop ? `<p>${state.active ? "Stop requested · " + (stale ? "lease expired, no acknowledgement" : "waiting for acknowledgement") : "New runs locked"}</p>` : ""}
 <p class="row"><span>${icon(Clock3)} Saved limit</span><strong>${b ? b.minutes + " min" : "Not set"}</strong></p>
 ${button("budget", icon(SlidersHorizontal, 16) + (b ? "Edit limits" : "Set budget"), "wide")}
 <div class="controls">${stop ? (active() ? "" : button("clear", "Clear stop and pause")) : button(paused ? "resume" : "pause", paused ? "Resume dispatch" : "Pause new runs") + button("stop", "Emergency stop", "danger")}</div>
 </article>`;
}
function bars(values, unit) {
  const data = Object.values(values);
  const max = Math.max(1, ...data, -3 * Math.min(...data));
  return Object.entries(values)
    .map(
      ([k, v]) =>
        `<div class="measure"><span>${safe(k)}</span><div><i style="width:${(Math.abs(v) / max) * 75}%;${v < 0 ? "right:75%;background:#bf6529" : "left:25%"}"></i></div><strong>${v}${unit}</strong></div>`,
    )
    .join("");
}
function sensitivity() {
  const r = state.sensitivity;
  if (!r) {
    return "";
  }
  return `<article class="card review"><span class="eyebrow">SAMPLE CHECK · SOURCE H</span><h2>${titles.cohort}</h2><p>Change in news share during treatment above control, by minimum recommendations per participant in each phase.</p>${bars(r.values, " pp")}<small>${safe(r.sample)} · participants at each threshold</small><p>Stricter cutoffs change who qualifies. This check covers the likely Home source only.</p><a class="link" href="#Queue">Review open questions →</a></article>`;
}
function reviews(all = false) {
  const runs = (state.history || []).filter((j) => j.result);
  if (!runs.length) {
    return "";
  }
  return runs
    .slice(0, all ? 30 : 1)
    .map((j, i) => {
      const r = j.result,
        followed =
          (r.next === "cohort" && state.sensitivity) ||
          runs.slice(0, i).some((other) => other.topic === r.next),
        queued = state.tasks.find(
          (t) => t.id === r.next || t.title === titles[r.next],
        ),
        unit = j.topic === "overlap" ? "%" : " pp";
      return `<article class="card review"><div class="row"><span class="eyebrow">OFFLINE REVIEW · ${runs.length - i}</span><small>${new Date(j.end).toLocaleDateString()}</small></div><h2>${titles[j.topic]}</h2>
 <p>${safe(r.finding)}</p>
 ${bars(r.values, unit)}
 <small>${safe(r.sample)} · h ≈ Home · u ≈ Up Next</small>
 <details><summary>How to read this</summary><p>${safe(r.caution)}</p><p>${j.topic === "noise" ? "P10, median and P90 show the 10th, 50th and 90th percentiles of individual changes." : j.topic === "overlap" ? "Share of participants whose increase was above the control group’s 90th percentile." : "Mean change from baseline in the viewing group minus the control group’s change."} News recommendations per person, measured across all three phases. pp means percentage points. Source labels are provisional.</p>${ext(repo + "replication/README.md", "Study method")}</details>
 <div class="next"><strong>${followed ? "Followed up" : "Next"} · ${titles[r.next]}</strong><p>${safe(r.reason)}</p>${followed ? "" : queued ? '<a class="link" href="#Queue">View in queue →</a>' : button("propose:" + r.next, "Add to queue " + icon(Plus, 15), "link")}</div>
 ${!all && runs.length > 1 ? '<a class="link" href="#Research">All ' + runs.length + " reviews and sample check →</a>" : ""}</article>`;
    })
    .join("");
}
function usage() {
  const b = limits(state),
    runs = (state.history || []).filter(
      (j) =>
        Math.floor(j.start / 86_400_000) ===
        Math.floor(Date.now() / 86_400_000),
    );
  const used = runs.reduce((s, j) => s + j.seconds, 0);
  return `<article class="card review"><h2>Verification limits</h2><p>Today · UTC · completed or interrupted</p><strong>${used} / ${b.seconds} seconds</strong><meter min="0" max="${b.seconds || 1}" value="${used}"></meter><strong>${runs.length} / ${b.runs} reviews</strong><meter min="0" max="${b.runs || 1}" value="${runs.length}"></meter>
 <p>Last allowance · ${!Number.isInteger(state.remaining) ? "Unavailable" : state.remaining + "% remaining"}<br>Last sync · ${state.sync ? new Date(state.sync).toLocaleString() : "None"}<br>Stop threshold · ${b.reserve}%<br>One review at a time · 120s max<br>Recurring schedule off · Paid fallback off</p>
 <small>Local batches only. Saved limits can tighten these caps. Saving never starts work.</small></article>
 <article class="card review"><h2>Run history</h2>${(state.history || []).map((j) => `<p>${titles[j.topic]}<br><small>${new Date(j.end).toLocaleString()} · ${safe(j.status)} · ${j.seconds}s · ${safe(j.model)} · ${safe(j.effort)}</small></p>`).join("") || "<p>No runs yet</p>"}</article>`;
}
function studies(full = false) {
  return `<section class="card studies"><div class="row"><h2>Evidence library</h2>${full ? ext(repo + "YT-001-results.md", "Full report") : '<a href="#Research" class="link">View all ' + icon(ArrowRight, 15) + "</a>"}</div>
 ${evidence
   .slice(0, full ? evidence.length : 3)
   .map(([code, name, source, unit], i) =>
     button(
       "evidence:" + i,
       `<span class="tile">${icon(i ? FileText : FlaskConical, 19)}</span><span class="grow">${name}<small>${code} · ${source}</small></span><span class="unit">${unit}</span>${icon(ChevronRight, 16)}`,
       "study",
     ),
   )
   .join("")}</section>`;
}
function today() {
  const date = new Date().toDateString();
  const events = state.events.filter(
    (e) => new Date(e.now).toDateString() === date,
  );
  return `<article class="card history"><div class="row"><h2>Today</h2><a class="link" href="#Operations">Activity ${icon(ArrowRight, 15)}</a></div>${
    events
      .slice(0, 2)
      .map(
        (e) =>
          `<p>${safe(e.label)}<small>${new Date(e.now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></p>`,
      )
      .join("") || "<p>No changes today.</p>"
  }</article>`;
}
function history() {
  return `<section class="card history"><h2>Activity</h2>${state.events.map((e) => `<p>${safe(e.label)}<small>${new Date(e.now).toLocaleString()}</small></p>`).join("") || "<p>Queue and budget changes will appear here.</p>"}</section>`;
}
let connection;
async function checkConnection() {
  try {
    const r = await fetch("/api/youtube/status");
    if (r.ok) {
      connection = await r.json();
    }
  } catch {
    connection = undefined;
  }
  if (state && !modal.open) {
    render();
  }
}
async function googleAction(op) {
  const r = await fetch("/api/youtube/" + op, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  if (!r.ok) {
    throw Error("Account request failed");
  }
  return r.json();
}
async function accountAction(op) {
  try {
    if (op === "start") {
      const url = new URL((await googleAction(op)).url);
      if (url.origin !== "https://accounts.google.com") {
        throw Error("Unexpected destination");
      }
      location.assign(url.href);
    } else if (op === "account") {
      const data = await googleAction(op);
      const groups = [
        ["channels", "Signed-in channel"],
        ["subscriptions", "Subscriptions"],
        ["likes", "Liked videos"],
      ];
      dialog(
        "YouTube account",
        `<p>Live YouTube data · first page only. No items saved.</p>${groups.map(([key, name]) => `<h3>${name}</h3>${data[key].map((row) => `<p>${ext("https://www.youtube.com/" + (key === "likes" ? "watch?v=" : "channel/") + encodeURIComponent(row.id), safe(row.title))}</p>`).join("") || "<p>No results</p>"}`).join("")}`,
      );
    } else if (op === "disconnect") {
      const { revoked } = await googleAction(op);
      modal.close();
      await checkConnection();
      dialog(
        "Connection removed",
        revoked
          ? "<p>Google confirmed revocation.</p>"
          : `<p>Google revocation was not confirmed. Check ${ext("https://myaccount.google.com/connections", "Google connections")}.</p>`,
      );
    }
  } catch {
    dialog(
      "Connection unavailable",
      "<p>Check the Google grant and try again. If it expired, disconnect and reconnect.</p>",
    );
  }
}
function connector() {
  const d = state.design;
  return `<article class="card review"><span class="eyebrow">YOUTUBE · READ ONLY</span><h2>${!connection ? "Checking connection" : !connection.configured ? "Google setup needed" : connection.linked ? "Google grant saved" : "Ready for consent"}</h2>
 ${!connection ? "" : !connection.configured ? `<p>Requires a Google web client with the YouTube Data API enabled.</p>${button("setup", "View setup details", "link")}` : connection.linked ? `<p>Channel, subscriptions and liked videos only.</p>${button("google:account", "View account", "primary")} ${button("unlink", "Disconnect", "link")}` : button("consent", "Connect Google", "primary")}
 <details><summary>Access and limits</summary>${Object.entries(capabilities)
   .map(([key, value]) => `<p><strong>${key}</strong> · ${value}</p>`)
   .join(
     "",
   )}<p>Only MoreOf’s offline examples use topic analysis. YouTube account data stays separate.</p></details>
 </article>
 <article class="card review"><span class="eyebrow">OFFLINE · SYNTHETIC ONLY</span><h2>Experiment rehearsal</h2>
 ${d ? `<p>${safe(d.more)} ↑ · ${safe(d.less)} ↓<br>${d.visits} visits per phase · ${d.slots} cards per visit</p>` : "<p>Test a comparison with invented recommendations before any account experiment.</p>"}
 ${d?.result ? `<p>Scripted example only. These changes were built into the fixture.</p>${d.result.map((r) => `<p><strong>${safe(r.name)}</strong> · ${r.delta > 0 ? "+" : ""}${r.delta.toFixed(1)} pp</p>${["before", "after"].map((k) => `<div class="phasebar"><span>${k === "before" ? "Before" : "After"}</span><div><i style="width:${Number(r[k])}%"></i></div>${r[k].toFixed(1)}%</div>`).join("")}<small>Including unclear cards · ${r.low.toFixed(1)} to ${r.high.toFixed(1)} pp</small>`).join("")}` : ""}
 ${state.preferences?.more.length && state.preferences?.less.length ? button("designOpen", d ? "Edit plan" : "Plan rehearsal", "link") : button("profile", "Choose two topics", "link")}
 ${d ? (state.mode === "stopped" ? "<p>Emergency stop active</p>" : button("rehearse", "Run synthetic test", "primary")) : ""}
 </article>`;
}
function integrationClick(type, id) {
  if (type === "setup") {
    dialog(
      "Google web client",
      `<p>Enable YouTube Data API v3 in a dedicated project. Configure a web OAuth client for your test user.</p><p>Authorized redirect URI</p><code style="overflow-wrap:anywhere">${safe(location.origin)}/api/youtube/callback</code><p>Credentials belong in Worker secrets only. Never paste secrets in chat.</p>${ext("https://console.cloud.google.com/auth/clients", "Google Auth Platform")}`,
    );
  }
  if (type === "consent") {
    dialog(
      "Connect Google",
      `<p>MoreOf will request read-only YouTube access. It uses this to show your channel and up to 25 subscriptions and liked videos on demand. No automatic actions or feed monitoring.</p><p>The refresh token is encrypted in private storage. Disconnect to remove the grant. ${ext("https://policies.google.com/privacy", "Google Privacy Policy")} · ${ext("https://www.youtube.com/t/terms", "YouTube Terms")}</p>${button("google:start", "Continue to Google", "primary")}`,
    );
  }
  if (type === "google") {
    void accountAction(id);
  }
  if (type === "unlink") {
    dialog(
      "Disconnect Google?",
      `<p>Remove MoreOf’s stored grant and ask Google to revoke it.</p>${button("google:disconnect", "Disconnect now", "primary")}`,
    );
  }
  if (type === "designOpen") {
    const d = state.design;
    dialog(
      "Plan a rehearsal",
      `<form data-edit="design"><p>Illustrative data only. Saving replaces the previous rehearsal.</p>${["more", "less"].map((k) => `<label>${k === "more" ? "Increase" : "Decrease"}<select name="${k}">${state.preferences[k].map((topic, i) => `<option value="${i}" ${d?.[k] === topic ? "selected" : ""}>${safe(topic)}</option>`).join("")}</select></label>`).join("")}<label>Visits per phase<input type="number" required min="2" max="14" name="visits" value="${d?.visits || 7}"></label><p role="alert"></p><button class="primary">Save plan</button></form>`,
    );
  }
  if (type === "rehearse") {
    void request({ type });
  }
}

function personal() {
  const profile = state.preferences;
  return `<article class="card review"><div class="row"><span class="eyebrow">MY YOUTUBE GOAL</span>${button("profile", profile ? "Edit topics" : "Set topics", "link")}</div>
 <h2>Automatic Home measurement</h2>
 ${profile ? ["more", "less"].map((k) => (profile[k].length ? `<p class="interests"><strong>${k === "more" ? "More" : "Less"}</strong> ${profile[k].map((v) => `<span>${safe(v)}</span>`).join(" ")}</p>` : "")).join("") : ""}
 <div class="next"><strong>Blocked · Home feed access</strong><p>Google’s API does not return personalized Home recommendations. Account reads cannot measure this feed. Live interventions are off.</p>${ext("https://developers.google.com/youtube/data/reference/rest/v3/activities/list", "Check API limits")}</div>
 </article>`;
}
function render() {
  chart?.destroy();
  const tab = nav();
  root.innerHTML = `<header><div class="wrap"><a class="brand" href="#Overview"><i></i>MoreOf <span>Lab</span></a>
 <nav>${tabs.map(([name, shape], i) => `<a href="#${name}" ${tab === i ? 'aria-current="page"' : ""}>${icon(shape, 17)}${name}</a>`).join("")}</nav>
 <div class="account"><a href="#Operations"><b></b>${active() ? "Worker online" : "Worker offline"}</a><a href="/cdn-cgi/access/logout" aria-label="Sign out" title="Sign out">${icon(LogOut)}</a></div></div></header>
 <main class="wrap"><div class="row intro"><div><div class="eyebrow"><i></i> YOUTUBE HOME <span>/</span> YT-001</div><h1>${["Lab overview", "Research", "Research queue", "Operations"][tab]}</h1></div>
 ${tab === 0 ? button("add", icon(Plus) + "Add task", "primary") : tab === 1 ? ext(repo + "YT-001.md", "Study brief") : ""}</div>
 ${
   tab === 0
     ? `<div class="grid"><div>${personal()}${insight(state.report)}${reviews()}${graph()}${studies()}</div><aside>${connector()}${queue(true)}${ops()}${today()}</aside></div>`
     : tab === 1
       ? `<div class="grid"><div>${insight(state.report, true)}${sensitivity()}${reviews(true)}${graph()}</div><aside>${proxy(
           state.report,
           state.tasks.some(
             (t) =>
               t.id === "independent-labels" ||
               t.title ===
                 "Audit topic labels on an independent sample with two reviewers",
           ),
         )}<div id="sim">${simulation(state.report, scenarioIndex)}</div>${sources(state.report)}<article class="card"><h2>Can we steer Home?</h2><p>News share rose during the viewing intervention. Most controls also saw some increase. The size of that change matters.</p><p>These are published study data. We have run no live interventions.</p>${button("data", "Compare groups " + icon(ArrowRight), "link")}</article></aside></div>${studies(true)}`
       : tab === 2
         ? `<div class="grid"><div>${queue()}</div><aside>${history()}</aside></div>`
         : `<div class="grid"><div>${ops()}${usage()}</div><aside>${history()}</aside></div>`
 }
 <footer><a href="/notices" target="_blank" rel="noreferrer">Software credits</a> <span>Study data · Dec 2026 review</span></footer></main>`;
  for (const el of document.querySelectorAll(".raise")) {
    el.title = el.ariaLabel = "Move to top";
  }
  const add = document.querySelector(".queue .square");
  if (add) {
    add.ariaLabel = "Add research task";
  }
  plot();
}
function edit(type) {
  const b = state.budget || { minutes: 6, runs: 3, reserve: 40 };
  dialog(
    type === "add" ? "Add research task" : "Daily budget",
    `<form data-edit="${type}">${
      type === "add"
        ? '<label>Task<input name="title" required maxlength="120" placeholder="What should we investigate?"></label>'
        : `<p>Saving never starts work. During verification, the stricter limits apply. At most 6 minutes and 3 reviews per UTC day, with at least a 40% stop threshold.</p>${[
            ["minutes", "Agent minutes", 1440],
            ["runs", "Maximum runs", 100],
            ["reserve", "Minimum subscription reserve (%)", 100],
          ]
            .map(
              ([key, name, max]) =>
                `<label>${name}<input type="number" required min="0" max="${max}" name="${key}" value="${b[key]}"></label>`,
            )
            .join("")}`
    }<p role="alert"></p><button class="primary">${type === "add" ? "Add task" : "Save limits"}</button></form>`,
  );
}
document.addEventListener("click", (e) => {
  const cmd = e.target.closest("[data-action]")?.dataset.action;
  if (!cmd) {
    return;
  }
  const [type, id] = cmd.split(":");
  integrationClick(type, id);
  if (type === "profile") {
    dialog(
      "My YouTube goal",
      `<form data-edit="preferences"><p>One topic per line, up to eight per list. Saving updates the private profile and clears any rehearsal.</p>${["more", "less"].map((k) => `<label>${k === "more" ? "More of" : "Less of"}<textarea name="${k}" rows="4" maxlength="647">${safe((state.preferences?.[k] || []).join("\n"))}</textarea></label>`).join("")}<p role="alert"></p><button class="primary">Save preferences</button></form>`,
    );
  }
  if (["pause", "resume", "stop", "clear"].includes(type)) {
    void request({ type });
  }
  if (type === "benchmark") {
    edit("add");
    modal.querySelector("input").value =
      "Audit topic labels on an independent sample with two reviewers";
  }
  if (type === "propose") {
    edit("add");
    modal.querySelector("input").value = titles[id];
  }
  if (type === "follow") {
    edit("add");
    const input = modal.querySelector("input");
    input.value = "Investigate " + evidence[id][0] + " — " + evidence[id][1];
    input.select();
  }
  if (type === "close") {
    modal.close();
  }
  if (type === "add" || type === "budget") {
    edit(type);
  }
  if (type === "toggle" || type === "promote") {
    void request({ type, id });
  }
  if (type === "evidence") {
    const [code, title, source, , body, url] = evidence[id];
    dialog(
      "Evidence · " + code,
      `<h3>${title}</h3><small>${source}</small><p>${body}</p>${ext(url, "Read source")}${button("follow:" + id, icon(Plus) + "Add follow-up", "wide follow")}`,
    );
  }
  if (type === "data") {
    const [name, n, , , values] = surfaces[surface];
    dialog(
      "News share · " + name,
      `<p>${n} participants with observations in every phase. Each person has equal weight.</p><table><thead><tr><th>Group</th><th>Pre</th><th>During</th><th>After</th></tr></thead><tbody>${values.map((vs, i) => "<tr><th>" + groups[i] + "</th>" + vs.map((v) => "<td>" + v.toFixed(2) + "%</td>").join("") + "</tr>").join("")}</tbody></table><p>Lift in percentage points (pp) compares the viewing group’s change from baseline with the control group’s change. Source labels are inferred. This sample can differ from the published study.</p>${ext(repo + "replication/README.md", "Analysis method")}`,
    );
  }
});
modal.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = e.target.dataset.edit;
  const data = Object.fromEntries(new FormData(e.target));
  if (type === "preferences") {
    try {
      for (const k of ["more", "less"]) {
        data[k] = data[k]
          .split("\n")
          .flatMap((v) => (v.trim() ? [v.trim()] : []));
      }
      preferences(data);
    } catch {
      modal.querySelector("[role=alert]").textContent =
        "Use distinct topics up to 80 characters each. Enter at least one topic.";
      return;
    }
  }
  if (type === "budget" || type === "design") {
    for (const k in data) {
      data[k] = Number(data[k]);
    }
  }
  if (type === "add" && !data.title.trim()) {
    return;
  }
  void request({ type, ...data });
});
root.addEventListener("change", (e) => {
  if (e.target.classList.contains("scenario")) {
    scenarioIndex = Number(e.target.value);
    document.querySelector("#sim").innerHTML = simulation(
      state.report,
      scenarioIndex,
    );
    document.querySelector(".scenario").focus({ preventScroll: true });
    return;
  }
  if (e.target.tagName === "SELECT") {
    surface = Number(e.target.value);
    render();
  }
});
window.addEventListener("hashchange", () => {
  modal.close();
  if (state) {
    render();
  }
  window.scrollTo(0, 0);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !modal.open) {
    void request();
  }
});
void request();

async function refresh() {
  if (document.hidden || busy || modal.open || !state) {
    return;
  }
  try {
    const latest = await (await fetch("/api/state")).json();
    if (
      !busy &&
      !modal.open &&
      (latest.revision > state.revision || (state.active && !active()))
    ) {
      state = latest;
      render();
    }
  } catch {
    if (state.active && !active()) {
      render();
    }
  }
}
setInterval(() => {
  void refresh();
}, 10_000);

void checkConnection();
const oauthResult = new URL(location.href).searchParams.get("youtube");
if (oauthResult) {
  window.history.replaceState(null, "", "/#Overview");
  notify(
    oauthResult === "connected"
      ? "Google grant saved"
      : "Google connection was not completed",
  );
}
modal.addEventListener("close", () => {
  if (!modal.open) {
    modal.replaceChildren();
  }
});
