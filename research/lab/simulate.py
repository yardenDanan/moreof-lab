"""Counterfactual toy dynamics. No platform mapping or calibrated parameters."""

import numpy as np


def scenario(memory, gain, bias=0.0, trials=1000, seed=734):
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 0.015, (28, trials))
    samples = rng.random((28, trials, 20))
    results = {}
    for policy in ("None", "Fixed", "Feedback"):
        share = np.full(trials, 0.10)
        path = [10.0]
        cost = 0.0
        errors = []
        smooth = share.copy()
        for day, shocks in enumerate(noise):
            observed = (samples[day] < np.clip(share + bias, 0, 1)[:, None]).mean(
                axis=1
            )
            smooth = 0.7 * smooth + 0.3 * observed
            dose = {
                "None": 0.0,
                "Fixed": 0.5,
                "Feedback": np.clip(0.5 + 4 * (0.3 - smooth), 0, 1),
            }[policy]
            if day >= 21:
                dose = 0.0
            cost += float(np.mean(dose))
            share = np.clip(0.10 + memory * (share - 0.10) + gain * dose + shocks, 0, 1)
            if 14 <= day < 21:
                errors.append(np.abs(0.30 - share))
            path.append(round(100 * float(share.mean()), 2))
        results[policy] = {
            "error": round(100 * float(np.mean(errors)), 2),
            "units": round(cost, 2),
            "path": path,
        }
    return results


def simulate():
    return {
        name: scenario(*args)
        for name, args in {
            "No response": (0.85, 0),
            "Fast decay": (0.55, 0.06),
            "Persistent": (0.94, 0.06),
            "Biased labels": (0.94, 0.06, 0.10),
        }.items()
    }
