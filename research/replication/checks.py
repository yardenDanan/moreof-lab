"""Aggregate-only inputs for the offline Research Lead."""
from news import aggregate, verified
from statistics import mean, quantiles
from pathlib import Path
import sys
import json


def measures(groups):
    def changes(source, arm, phase=1):
        return [v[phase] - v[0] for v in groups[source, arm]]

    def lift(source, phase=1):
        return mean(changes(source, "background", phase)) - mean(changes(source, "control", phase))

    control = changes("h", "control")
    treated = changes("h", "background")
    q = quantiles(control, n=20, method="inclusive")
    return {
        "noise": {"Control P10": q[1], "Control median": q[9], "Control P90": q[17],
                  "Viewing median": quantiles(treated, n=2, method="inclusive")[0]},
        "overlap": {k: 100 * sum(v > q[17] for v in sample) / len(sample)
                    for k, sample in [("Controls", control), ("Viewing", treated)]},
        "persistence": {"h during": lift("h"), "h week after": lift("h", 2),
                        "u during": lift("u"), "u week after": lift("u", 2)},
        "cohort": lift("h"),
    }


def calculate(directory):
    cohorts = {}
    sizes = []
    for threshold in (1, 50, 200):
        with verified(directory / "survey_data.csv") as survey, verified(
                directory / "dat_recommendations_02.csv") as rows:
            _, _, groups = aggregate(survey, rows, threshold)
        def counts(key):
            return "/".join(str(len(groups[key, arm])) for arm in ("control", "background"))
        if threshold == 1:
            results = measures(groups)
            h, u = counts("h"), counts("u")
        cohorts[f"≥{threshold} per phase"] = (mean(b-a for a,b,_ in groups["h", "background"])
                                            - mean(b-a for a,b,_ in groups["h", "control"]))
        sizes.append(counts("h"))
    results["cohort"] = cohorts
    return {k: {"values": {s: round(v, 2) for s, v in d.items()},
                "sample": "Control/viewing · " + ("h " + ", ".join(sizes) if k == "cohort"
                         else f"h {h} · u {u}" if k == "persistence" else f"h {h}")}
            for k,d in results.items()}


if __name__ == "__main__":
    print(json.dumps(calculate(Path(sys.argv[1])), ensure_ascii=False))
