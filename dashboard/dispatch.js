const string = (v, n) => typeof v === "string" && v.trim() && v.length <= n;
export const titles = {
  noise: "How much did controls move?",
  overlap: "How often did viewing beat the control group’s 90th percentile?",
  persistence: "Did the lift persist for another week?",
  cohort: "Does excluding sparse histories change the lift?",
};
export function limits(state) {
  const b = state.budget;
  return {
    runs: Math.min(3, b?.runs ?? 3),
    seconds: Math.min(360, (b?.minutes ?? 6) * 60),
    reserve: Math.max(40, b?.reserve ?? 40),
  };
}
export function control(state, type) {
  if (type === "stop") {
    state.mode = "stopped";
    if (state.active) {
      state.active.cancel = true;
    }
  } else if (type === "clear" && state.mode === "stopped" && !state.active) {
    state.mode = "paused";
  } else if (type === "pause" && state.mode !== "stopped") {
    state.mode = "paused";
  } else if (type === "resume" && state.mode === "paused") {
    state.mode = "ready";
  } else {
    throw Error("Invalid transition");
  }
  return {
    stop: "Emergency stop requested",
    clear: "Stop cleared · paused",
    pause: "Paused new runs",
    resume: "Enabled local dispatch",
  }[type];
}
export function expire(s, now) {
  if (s.active && s.active.until <= now) {
    finish(s, now, "expired");
    s.mode = s.mode === "stopped" ? "stopped" : "paused";
  }
}
function finish(s, now, status, result) {
  const job = s.active;
  job.status = status;
  job.end = now;
  job.seconds =
    status === "expired"
      ? job.cap
      : Math.min(job.cap, Math.ceil((now - job.start) / 1000));
  if (result) {
    job.result = result;
  }
  s.history.unshift(job);
  s.history.length = Math.min(30, s.history.length);
  s.events.unshift({
    now: new Date(now).toISOString(),
    label: status + " · " + titles[job.topic],
  });
  s.events.length = Math.min(50, s.events.length);
  delete s.active;
}
function valid(r) {
  return (
    r &&
    string(r.finding, 600) &&
    string(r.caution, 450) &&
    string(r.reason, 450) &&
    string(r.sample, 150) &&
    Object.hasOwn(titles, r.next) &&
    typeof r.next === "string" &&
    r.values &&
    Object.keys(r.values).length <= 5 &&
    Object.keys(r.values).length >= 2 &&
    Object.entries(r.values).every(
      ([k, v]) => string(k, 50) && Number.isFinite(v) && Math.abs(v) <= 200,
    )
  );
}
export function dispatch(s, a, now) {
  expire(s, now);
  s.history ??= [];
  const { id, type, remaining, topic } = a;
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) {
    throw Error("id");
  }
  const completed = s.history.find((j) => j.id === id);
  if (completed) {
    return { status: completed.status };
  }
  const known =
    Number.isInteger(remaining) && remaining >= 0 && remaining <= 100;
  const b = limits(s);
  const allowed = known && remaining > b.reserve;
  const day = Math.floor(now / 86_400_000);
  const today = s.history.filter(
    (j) => Math.floor(j.start / 86_400_000) === day,
  );
  const cap = Math.min(
    120,
    b.seconds - today.reduce((sum, j) => sum + j.seconds, 0),
    Math.floor(((day + 1) * 86_400_000 - now) / 1000),
  );
  let j = s.active;
  if (type === "claim") {
    if (j) {
      return { status: "busy" };
    }
    if (!Object.hasOwn(titles, topic) || typeof topic !== "string") {
      throw Error("topic");
    }
    if (
      !allowed ||
      cap < 10 ||
      today.length >= b.runs ||
      ["stopped", "paused"].includes(s.mode)
    ) {
      return { status: "blocked" };
    }
    j = s.active = {
      id,
      topic,
      start: now,
      cap,
      limits: b,
      model: "gpt-5.6-luna",
      effort: "low",
      policy: "offline-v1",
    };
  } else if (!j || j.id !== id) {
    return { status: "lost" };
  }
  s.sync = now;
  s.remaining = known ? remaining : null;
  if (type === "abort") {
    finish(s, now, "cancelled");
    return { status: "cancelled" };
  }
  if (!allowed || j.cancel || now >= j.start + Math.min(cap, j.cap) * 1000) {
    j.cancel = true;
    return { status: "stop" };
  }
  if (type === "finish") {
    if (!valid(a.result)) {
      throw Error("result");
    }
    finish(s, now, "complete", a.result);
    return { status: "complete" };
  }
  if (!["claim", "beat"].includes(type)) {
    throw Error("operation");
  }
  j.until = Math.min(now + 40_000, j.start + Math.min(cap, j.cap) * 1000);
  return { status: "running", ttl: j.until - now, reserve: b.reserve };
}
