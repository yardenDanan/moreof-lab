"""Channel-disjoint title benchmark with weak labels. No descriptions or prompts."""

import hashlib
import json
import re
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import confusion_matrix, f1_score
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

CHANNELS = {
    "Food": ["babishculinaryuniverse", "bonappetit", "Munchies", "mattstonie"],
    "Computing": ["Fireship", "LowLevelLearning", "LinusTechTips", "BenEater"],
    "Science": ["veritasium", "SteveMould", "NileRed", "kurzgesagt"],
}
HASHES = {
    "train": "b45772dddfec6b37749ff3f10a3b0a340277c4c0160ba3cf24f49c96e2949951",
    "test": "7d1acb79aac95266c581ffc248a6d84fb597d508744ff56e19d355eeb462b5fc",
    "validation": "60156152694d466c62f5b799fd01727ae33d853008ea8c6d85fc8b099fc88455",
}


def load(directory):
    labels = {c: k for k, channels in CHANNELS.items() for c in channels}
    seen = set()
    rows = []
    for name, expected in HASHES.items():
        data = (directory / (name + ".jsonl")).read_bytes()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError("Unexpected title dataset revision")
        for line in data.splitlines():
            row = json.loads(line)
            channel = row["channel_name"]
            title = re.sub(r"\W+", " ", row["video_title"].casefold()).strip()
            if channel in labels and title and title not in seen:
                seen.add(title)
                rows.append((title, labels[channel], channel))
    return tuple(np.array(x) for x in zip(*rows))


def benchmark(titles, labels, channels):
    results = {}
    for analyzer, ngrams in [("word", (1, 2)), ("char_wb", (3, 5))]:
        guesses = np.empty_like(labels)
        scores = np.zeros(len(labels))
        for train, test in LeaveOneGroupOut().split(titles, labels, channels):
            model = make_pipeline(
                TfidfVectorizer(analyzer=analyzer, ngram_range=ngrams),
                MultinomialNB(fit_prior=False, alpha=0.1),
            )
            model.fit(titles[train], labels[train])
            guess = model.predict_proba(titles[test])
            guesses[test] = model.classes_[guess.argmax(axis=1)]
            scores[test] = guess.max(axis=1)
        certain = scores >= 0.8

        def pct(x):
            return round(100 * float(x), 1)

        results[analyzer] = {
            "macro": pct(f1_score(labels, guesses, average="macro")),
            "accuracy": pct(np.mean(labels == guesses)),
            "coverage": pct(certain.mean()),
            "accepted": pct(np.mean(labels[certain] == guesses[certain]))
            if certain.any()
            else None,
            "matrix": confusion_matrix(labels, guesses, labels=list(CHANNELS)).tolist(),
        }
    return {
        "n": len(labels),
        "channels": len(set(channels)),
        "topics": list(CHANNELS),
        "models": results,
    }


if __name__ == "__main__":
    import sys

    print(json.dumps(benchmark(*load(Path(sys.argv[1])))))
