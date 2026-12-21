export const capabilities = Object.freeze({
  subscriptions: "Read only · Google consent required",
  likes: "Read only · Google consent required",
  home: "Blocked · no approved live source",
  feedback: "Blocked · no account writes",
  replay: "Available · synthetic data only",
});
export function plan(profile, more, less, visits) {
  if (
    !profile ||
    !Number.isInteger(more) ||
    !profile.more[more] ||
    !Number.isInteger(less) ||
    !profile.less[less] ||
    !Number.isInteger(visits) ||
    visits < 2 ||
    visits > 14
  ) {
    throw Error("Invalid design");
  }
  return {
    more: profile.more[more],
    less: profile.less[less],
    visits,
    slots: 10,
    source: "synthetic",
    version: 1,
  };
}
// Synthetic snapshots model rendered order separately from visibility and identity.
export function observe(view, slots) {
  if (
    view.source !== "synthetic" ||
    view.surface !== "home" ||
    !view.session ||
    !Array.isArray(view.cards)
  ) {
    throw Error("Wrong source");
  }
  const seen = new Set(),
    items = [];
  for (const card of view.cards) {
    if (
      typeof card.visible !== "boolean" ||
      !["video", "mix", "ad", "short"].includes(card.kind)
    ) {
      throw Error("Unknown card");
    }
    if (!card.visible || card.kind !== "video") {
      continue;
    }
    if (
      !card.id ||
      !card.position ||
      seen.has(card.position) ||
      !Number.isInteger(card.position) ||
      card.position < 1
    ) {
      throw Error("Invalid placement");
    }
    seen.add(card.position);
    items.push(card);
  }
  if (items.length < slots) {
    throw Error("Incomplete window");
  }
  return items.sort((a, b) => a.position - b.position).slice(0, slots);
}
const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function classify(title, p) {
  if (!title?.trim()) {
    return "unknown";
  }
  const text = " " + normalize(title) + " ";
  const matches = ["more", "less"].filter((k) =>
    p[k].split(/[,;]/).some((word) => {
      const term = normalize(word);
      return term && text.includes(" " + term + " ");
    }),
  );
  return matches.length === 1
    ? matches[0]
    : matches.length
      ? "unknown"
      : "other";
}
export function compare(p, before, after) {
  if (
    p.source !== "synthetic" ||
    before.length !== p.visits ||
    after.length !== p.visits
  ) {
    throw Error("Missing visits");
  }
  const ids = new Set();
  const summarize = (views) => {
    const counts = { more: 0, less: 0, unknown: 0, other: 0 };
    for (const view of views) {
      if (ids.has(view.session)) {
        throw Error("Duplicate visit");
      }
      ids.add(view.session);
      for (const card of observe(view, p.slots)) {
        counts[classify(card.title, p)]++;
      }
    }
    return Object.fromEntries(
      Object.entries(counts).map(([k, v]) => [
        k,
        (100 * v) / (p.slots * p.visits),
      ]),
    );
  };
  const base = summarize(before),
    end = summarize(after);
  return ["more", "less"].map((k) => {
    const delta = end[k] - base[k];
    return {
      name: p[k],
      before: base[k],
      after: end[k],
      delta,
      low: delta - base.unknown,
      high: delta + end.unknown,
    };
  });
}
export function replay(p) {
  const windowFor = (phase) =>
    Array.from({ length: p.visits }, (_, i) => {
      const cards = Array.from({ length: p.slots }, (_, j) => ({
        id: "demo-" + (j % 8),
        kind: "video",
        visible: true,
        position: j + 1,
        title:
          j === 9
            ? ""
            : j < (phase ? 4 : 2) + (i % 2)
              ? p.more
              : j < 7
                ? p.less
                : "Illustrative unrelated example",
      }));
      return {
        session: phase + "-" + i,
        source: "synthetic",
        surface: "home",
        cards: [
          { kind: "ad", visible: true },
          { kind: "video", visible: false },
          ...cards.reverse(),
        ],
      };
    });
  return compare(p, windowFor(0), windowFor(1));
}
