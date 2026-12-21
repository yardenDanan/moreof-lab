"""Private blind annotation rehearsal. Do not redistribute the source titles."""

import argparse
import json
import os
from pathlib import Path
from random import Random

from sklearn.metrics import cohen_kappa_score
from topics import CHANNELS, load

LABELS = set(CHANNELS) | {"Other", "Unknown"}


def packets(titles, count=100):
    if len(set(titles)) != len(titles):
        raise ValueError("Duplicate items")
    rows = [
        {"id": i, "title": str(t), "label": ""}
        for i, t in enumerate(Random(249).sample(list(titles), count))
    ]
    for seed in (80, 91):
        yield Random(seed).sample([dict(row) for row in rows], count)


def compare(left, right):
    def index(rows):
        result = {}
        for row in rows:
            key = row["id"]
            if key in result or row["label"] not in LABELS:
                raise ValueError("Duplicate or incomplete review")
            result[key] = (row["title"], row["label"])
        return result

    a, b = index(left), index(right)
    if not a or a.keys() != b.keys() or any(a[k][0] != b[k][0] for k in a):
        raise ValueError("Unmatched reviews")
    y, z = [[d[k][1] for k in a] for d in (a, b)]
    return {
        "n": len(y),
        "agreement": sum(u == v for u, v in zip(y, z)) / len(y),
        "kappa": float(cohen_kappa_score(y, z)) if len(set(y + z)) > 1 else None,
        "uncertain": sum("Unknown" in pair for pair in zip(y, z)) / len(y),
    }


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--score", action="store_true")
    args = parser.parse_args()
    if args.directory.resolve().is_relative_to(Path(__file__).resolve().parents[2]):
        raise ValueError("Use private storage")
    paths = [args.directory / f"review-{k}.json" for k in ("a", "b")]
    if args.score:
        print(json.dumps(compare(*(json.loads(p.read_text()) for p in paths))))
    else:
        if any(p.exists() for p in paths):
            raise FileExistsError("Existing packets")
        for path, rows in zip(paths, packets(load(args.directory)[0])):
            with path.open("x") as f:
                json.dump(rows, f, ensure_ascii=False, indent=2)
