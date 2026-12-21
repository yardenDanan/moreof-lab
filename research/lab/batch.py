"""Produce one private report. Never write credentials or upload automatically."""

import argparse
import datetime
import json
import os
from pathlib import Path

from discover import investigate
from papers import fetch, shortlist
from simulate import simulate
from topics import benchmark, load


def batch(directory, refresh):
    path = directory / "papers.json"
    if refresh:
        raw = fetch()
        shortlist(raw)
        path.write_text(json.dumps(raw))
    articles = shortlist(json.loads(path.read_text()))
    timing = investigate(directory)
    classification = benchmark(*load(directory))
    simulation = simulate()
    return {
        "version": 1,
        "created": datetime.datetime.now(datetime.UTC).isoformat(),
        "timing": timing,
        "proxy": classification,
        "simulation": simulation,
        "papers": articles,
    }


if __name__ == "__main__":
    os.umask(0o077)
    p = argparse.ArgumentParser()
    p.add_argument("directory", type=Path)
    p.add_argument("--refresh", action="store_true")
    args = p.parse_args()
    directory = args.directory.resolve()
    if directory.is_relative_to(Path(__file__).resolve().parents[2]):
        raise ValueError("Use private storage outside the repository")
    report = batch(directory, args.refresh)
    tmp = directory / "report.tmp"
    tmp.write_text(json.dumps(report, allow_nan=False))
    tmp.replace(directory / "report.json")
    print("Aggregate report ready for review")
