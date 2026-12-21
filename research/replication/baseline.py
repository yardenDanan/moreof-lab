"""Offline bounds on topic mix. No browser, identifiers or account integration."""
from collections import Counter
from statistics import mean


def score(sessions, target, slots):
    """Equal-weight sessions. Unknown slots may take any target category."""
    if (not sessions or not target or 'unknown' in target or type(slots) is not int
            or slots <= 0 or any(type(v) is not int or v < 0 for v in target.values())
            or sum(target.values()) != 100):
        raise ValueError("Specify complete target shares and a fixed sample size")
    counts = []
    for labels in sessions:
        if len(labels) != slots or set(labels) - set(target) - {'unknown'}:
            raise ValueError("Incomplete session or unknown taxonomy")
        counts.append(Counter(labels))
    shares = {k: 100 * mean(c[k] for c in counts) / slots for k in [*target, 'unknown']}
    # TV distance equals total excess. Assigning unknown mass to deficits first
    # minimizes it. Convexity puts a maximum at an extreme allocation.
    def excess(category=None):
        return sum(max(0, shares[k] + (shares['unknown'] if k == category else 0) - v)
                   for k, v in target.items())
    return {'sessions': len(counts), 'shares': shares, 'best_pp': excess(),
            'worst_pp': max(excess(k) for k in target)}
