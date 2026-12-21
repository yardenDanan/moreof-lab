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
  if (busy) {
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
    if (r.status === 409) {
      modal.close();
      notify("Queue changed on another device. Review and retry.");
      state = await (await fetch("/api/state")).json();
    } else if (!r.ok) {
      throw Error("Could not save. Check the values and retry.");
    } else {
      state = await r.json();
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
function ops() {
  const b = state.budget;
  return `<article class="card ops"><div class="row"><h2>Research Lead</h2><span class="pill">Paused</span></div>
 <p class="row"><span>${icon(Monitor)} Mac worker</span><strong>Offline</strong></p>
 <p class="row"><span>${icon(Clock3)} Daily limit</span><strong>${b ? b.minutes + " min" : "Not set"}</strong></p>
 ${button("budget", icon(SlidersHorizontal, 16) + (b ? "Edit limits" : "Set budget"), "wide")}</article>`;
}
function studies(full = false) {
  return `<section class="card studies"><div class="row"><h2>Evidence library</h2>${full ? ext(repo + "YT-001-results.md", "Full report") : '<a href="#Research" class="link">View all ' + icon(ArrowRight, 15) + "</a>"}</div>
 ${evidence
   .slice(0, full ? 4 : 3)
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
      .join("") || "<p>No changes today. The worker is offline.</p>"
  }</article>`;
}
function history() {
  return `<section class="card history"><h2>Activity</h2>${state.events.map((e) => `<p>${safe(e.label)}<small>${new Date(e.now).toLocaleString()}</small></p>`).join("") || "<p>Queue and budget changes will appear here.</p>"}</section>`;
}
function render() {
  chart?.destroy();
  const tab = nav(),
    b = state.budget;
  root.innerHTML = `<header><div class="wrap"><a class="brand" href="#Overview"><i></i>MoreOf <span>Lab</span></a>
 <nav>${tabs.map(([name, shape], i) => `<a href="#${name}" ${tab === i ? 'aria-current="page"' : ""}>${icon(shape, 17)}${name}</a>`).join("")}</nav>
 <div class="account"><a href="#Operations"><b></b>Worker offline</a><a href="/cdn-cgi/access/logout" aria-label="Sign out" title="Sign out">${icon(LogOut)}</a></div></div></header>
 <main class="wrap"><div class="row intro"><div><div class="eyebrow"><i></i> YOUTUBE HOME <span>/</span> YT-001</div><h1>${["Lab overview", "Research", "Research queue", "Operations"][tab]}</h1></div>
 ${tab === 0 ? button("add", icon(Plus) + "Add task", "primary") : tab === 1 ? ext(repo + "YT-001.md", "Study brief") : ""}</div>
 ${tab === 0 ? `<div class="grid"><div>${graph()}${studies()}</div><aside>${queue(true)}${ops()}${today()}</aside></div>` : tab === 1 ? `<div class="grid"><div>${graph()}</div><aside><article class="card"><h2>Can we steer Home?</h2><p>News share rose during the viewing intervention. Most controls also saw some increase. The size of that change matters.</p><p>These are published study data. We have run no live interventions.</p>${button("data", "Compare groups " + icon(ArrowRight), "link")}</article></aside></div>${studies(true)}` : tab === 2 ? `<div class="grid"><div>${queue()}</div><aside>${history()}</aside></div>` : `<div class="grid"><div>${ops()}<article class="card"><h2>Execution limits</h2><p>Schedule disabled · No active runs</p><p>Daily runs · ${b ? b.runs : "Unset"}<br>Subscription reserve · ${b ? b.reserve + "%" : "Unset"}<br>Live allowance · Unavailable<br>Concurrency · 1<br>Paid API fallback · Off</p><p>Limits are stored for the future runner. Saving them does not start work.</p></article></div><aside>${history()}</aside></div>`}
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
  const b = state.budget || { minutes: 90, runs: 6, reserve: 40 };
  dialog(
    type === "add" ? "Add research task" : "Daily budget",
    `<form data-edit="${type}">${
      type === "add"
        ? '<label>Task<input name="title" required maxlength="120" placeholder="What should we investigate?"></label>'
        : `<p>Saving limits leaves the worker paused. These limits will apply when execution is connected.</p>${[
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
  if (type === "budget") {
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
