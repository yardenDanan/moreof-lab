"""Explore time contrasts on one participant split. Evaluate one on the other."""

import csv
import hashlib
import itertools
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.stats import bootstrap

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "replication"))
from news import verified

PHASE = ("PRE", "MID", "MID", "POST")
WEEKS = ("baseline", "first treatment week", "second treatment week", "follow-up")
ARMS = ("control", "background")


def split(person):
    return hashlib.sha256(("timing-v1/" + person).encode()).digest()[0] % 2


def read(directory):
    with verified(directory / "survey_data.csv") as f:
        arms = {r["visaId"]: r["intervention"] for r in csv.DictReader(f)}
    cells = defaultdict(lambda: [0, 0])
    excluded = rows = 0
    with verified(directory / "dat_recommendations_02.csv") as f:
        reader = csv.reader(f)
        next(reader)
        for person, stage, day, surface, news in reader:
            rows += 1
            week = int(day) // 7
            if week not in range(4) or PHASE[week] != stage:
                excluded += 1
                continue
            if arms.get(person) not in ARMS:
                continue
            c = cells[person, surface, week]
            c[0] += news == "Y"
            c[1] += 1
    return arms, cells, {"rows": rows, "excluded": excluded}


def candidates():
    # Follow up on timing, including the difference between surfaces.
    return list(itertools.product(("h", "u", "h minus u"), [(1, 2), (1, 3), (2, 3)]))


def samples(arms, cells, question, fold, minimum=10):
    source, (a, b) = question
    surfaces = ("h", "u") if source == "h minus u" else (source,)
    groups = {arm: [] for arm in ARMS}
    for person, arm in arms.items():
        if arm not in groups or split(person) != fold:
            continue
        pairs = [cells.get((person, s, w)) for s in surfaces for w in (a, b)]
        if not all(x and x[1] >= minimum for x in pairs):
            continue
        shares = [100 * y / n for y, n in pairs]
        delta = shares[1] - shares[0]
        if len(shares) == 4:
            delta -= shares[3] - shares[2]
        groups[arm].append(delta)
    return tuple(np.asarray(groups[k]) for k in ARMS)


def effect(control, viewing, axis=-1):
    return np.mean(viewing, axis=axis) - np.mean(control, axis=axis)


def choose(arms, cells):
    scores = []
    for question in candidates():
        groups = samples(arms, cells, question, 0)
        if min(map(len, groups)) < 25:
            continue
        se = np.sqrt(sum(np.var(v, ddof=1) / len(v) for v in groups))
        if se > 0:
            scores.append((abs(effect(*groups)) / se, question, float(effect(*groups))))
    if not scores:
        return None
    _, question, estimate = max(scores)
    return question, estimate, len(scores)


def investigate(directory):
    arms, cells, report = read(directory)
    chosen = choose(arms, cells)
    if not chosen:
        return dict(report, status="insufficient")
    q, initial, count = chosen
    surface, (a, b) = q
    hold = samples(arms, cells, q, 1)
    report.update(
        surface=surface,
        earlier=WEEKS[a],
        later=WEEKS[b],
        candidates=count,
        discovery=round(initial, 2),
        sizes=list(map(len, hold)),
    )
    if min(map(len, hold)) < 25:
        return dict(report, status="insufficient")
    interval = bootstrap(
        hold,
        effect,
        method="percentile",
        n_resamples=5000,
        rng=np.random.default_rng(432),
        batch=250,
    ).confidence_interval
    supported = min(interval) * initial > 0 and max(interval) * initial > 0
    report.update(
        estimate=round(float(effect(*hold)), 2),
        interval=[round(float(x), 2) for x in interval],
        status="supported" if supported else "uncertain",
    )
    # Explore sensitivity only for a successful holdout, never switch questions.
    if supported:
        report["checks"] = {}
        for minimum in (1, 25, 50, 100):
            values = samples(arms, cells, q, 1, minimum)
            sizes = list(map(len, values))
            report["checks"][str(minimum)] = {
                "sizes": sizes,
                "estimate": (
                    round(float(effect(*values)), 2) if min(sizes) >= 25 else None
                ),
            }
    return report


if __name__ == "__main__":
    import json

    print(json.dumps(investigate(Path(sys.argv[1]))))
