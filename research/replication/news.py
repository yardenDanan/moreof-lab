"""Participant-weighted descriptive analysis of Yu et al. OSF t5gwn."""
import csv
import hashlib
import math
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

HASHES = {
    "survey_data.csv": "d75c666c04ec5b775580a11ca504aa6984cd8bf6f095d58101f49a63a44a8fab",
    "dat_recommendations_02.csv": "4ccf3846362d4d0f1e0b81e032a45ef9f45ce4fed39f00ac0c0bb3327a28f14d",
}
PHASES = ("PRE", "MID", "POST")


def verified(path):
    with path.open("rb") as f:
        digest = hashlib.sha256()
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    if digest.hexdigest() != HASHES[path.name]:
        raise ValueError(f"Unexpected version or incomplete file: {path.name}")
    return path.open(encoding="utf-8", newline="")


def aggregate(survey, recommendations, minimum=1):
    arms = {}
    for row in csv.DictReader(survey):
        person, arm = row["visaId"], row["intervention"]
        if not person or person in arms or arm not in {"control", "banner", "background"}:
            raise ValueError("Invalid assignment")
        arms[person] = arm
    counts = defaultdict(lambda: [0, 0])
    rows = csv.reader(recommendations)
    if next(rows) != ["visaId", "intervention_stage", "day", "source", "news"]:
        raise ValueError("Unexpected recommendations schema")
    totals = Counter()
    for person, phase, _, source, label in rows:
        if phase not in PHASES or label not in ("Y", "N") or source not in ("h", "u"):
            raise ValueError("Unexpected category")
        totals[source] += 1
        if person not in arms:
            totals["unmatched"] += 1
            continue
        for surface in ("all", source):
            pair = counts[person, surface, phase]
            pair[0] += label == "Y"
            pair[1] += 1
    groups = defaultdict(list)
    for person, surface, phase in counts:
        if phase != "PRE":
            continue
        cells = [counts.get((person, surface, p)) for p in PHASES]
        if all(c and c[1] >= minimum for c in cells):
            shares = tuple(100 * yes / n for yes, n in cells)
            groups[surface, arms[person]].append(shares)
            if surface != "all" and all(counts.get((person, other, p), (0, 0))[1] >= minimum
                                        for other in ("h", "u") for p in PHASES):
                groups["paired-" + surface, arms[person]].append(shares)
    return totals, Counter(arms.values()), groups


def report(totals, assignments, groups):
    print("Rows", dict(totals), "Assigned", dict(assignments))
    for (surface, arm), participants in sorted(groups.items()):
        means = [statistics.mean(v) for v in zip(*participants)]
        print(surface, arm, len(participants), *(f"{m:.3f}" for m in means))
        changes = [mid - pre for pre, mid, _ in participants]
        print(f"  Median MID change (pp): {statistics.median(changes):.3f}, "
              f"positive: {100 * sum(x > 0 for x in changes) / len(changes):.1f}%")
        if arm == "control":
            continue
        for i in (1, 2):
            samples = [[row[i] - row[0] for row in group]
                       for group in (participants, groups[surface, "control"])]
            delta = statistics.mean(samples[0]) - statistics.mean(samples[1])
            se = math.sqrt(sum(statistics.variance(x) / len(x) for x in samples))
            print(f"  {PHASES[i]} vs PRE minus control (pp): {delta:.3f} "
                  f"[{delta - 1.96*se:.3f}, {delta + 1.96*se:.3f}]")


if __name__ == "__main__":
    directory = Path(sys.argv[1])
    with verified(directory / "survey_data.csv") as survey, \
            verified(directory / "dat_recommendations_02.csv") as recommendations:
        report(*aggregate(survey, recommendations))
