"""Forecasts and associations for Strata. Reads JSON on stdin, writes JSON on stdout.

Standard library only. Two rules: say nothing until there is enough data, and
never report a pattern that shuffled data would produce just as easily.
"""
import json
import random
import sys
from datetime import date, timedelta

FORECAST_MIN_DAYS = 10
LINK_MIN_DAYS = 14
WINDOW = 56
SIMULATIONS = 1000
PERMUTATIONS = 2000
HORIZON = 3650
PAIRS = [
    ("sleep", "minutes"),
    ("sleep", "focus"),
    ("energy", "focus"),
    ("mood", "minutes"),
    ("focus", "finished"),
]


def ranks(values):
    """Average ranks, so ties (common on 1-5 scales) are handled correctly."""
    order = sorted(range(len(values)), key=values.__getitem__)
    out = [0.0] * len(values)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and values[order[j + 1]] == values[order[i]]:
            j += 1
        for k in range(i, j + 1):
            out[order[k]] = (i + j) / 2
        i = j + 1
    return out


def pearson(x, y):
    n = len(x)
    mx, my = sum(x) / n, sum(y) / n
    sxy = sum((a - mx) * (b - my) for a, b in zip(x, y))
    sxx = sum((a - mx) ** 2 for a in x)
    syy = sum((b - my) ** 2 for b in y)
    return sxy / (sxx * syy) ** 0.5 if sxx and syy else 0.0


def association(x, y, rng):
    """Spearman's rho with a two-sided permutation p-value."""
    rx, ry = ranks(x), ranks(y)
    rho = pearson(rx, ry)
    shuffled = ry[:]
    hits = 0
    for _ in range(PERMUTATIONS):
        rng.shuffle(shuffled)
        if abs(pearson(rx, shuffled)) >= abs(rho) - 1e-12:
            hits += 1
    return rho, (hits + 1) / (PERMUTATIONS + 1)


def holm(ps):
    """Holm correction: testing several pairs must not manufacture a finding."""
    out = [0.0] * len(ps)
    worst = 0.0
    for place, i in enumerate(sorted(range(len(ps)), key=ps.__getitem__)):
        worst = max(worst, min(1.0, ps[i] * (len(ps) - place)))
        out[i] = worst
    return out


def links(days, rng):
    reviewed = [d for d in days if "mood" in d]
    result = {"ready": len(reviewed) >= LINK_MIN_DAYS, "days": len(reviewed), "need": LINK_MIN_DAYS, "pairs": []}
    if not result["ready"]:
        return result
    tested = [association([d[a] for d in reviewed], [d[b] for d in reviewed], rng) for a, b in PAIRS]
    for (a, b), (rho, _), p in zip(PAIRS, tested, holm([p for _, p in tested])):
        result["pairs"].append({
            "a": a, "b": b, "n": len(reviewed), "rho": round(rho, 2), "p": round(p, 4),
            "verdict": "clear" if p < 0.05 else "none",
        })
    return result


def forecast(days, roadmaps, today, rng):
    """Replays randomly chosen past weeks until the remaining minutes run out.

    Whole weeks are drawn so weekday patterns and streaky stretches survive.
    """
    history = [d["minutes"] for d in days[:-1]][-WINDOW:]  # today is unfinished
    result = {"ready": len(history) >= FORECAST_MIN_DAYS and sum(history) > 0, "days": len(history),
              "need": FORECAST_MIN_DAYS, "roadmaps": []}
    if not result["ready"]:
        return result
    share = max(1, len(roadmaps))
    starts = range(len(history) - 6)
    start_day = date.fromisoformat(today)
    totals = [sum(history[s:s + 7]) for s in starts]
    for r in roadmaps:
        target = r["remaining"] * share
        finishes = []
        for _ in range(SIMULATIONS):
            left, elapsed = target, 0
            while elapsed < HORIZON:
                s = rng.choice(starts)
                if totals[s] < left:
                    left -= totals[s]
                    elapsed += 7
                    continue
                for minutes in history[s:s + 7]:
                    left -= minutes
                    elapsed += 1
                    if left <= 0:
                        break
                break
            finishes.append(min(elapsed, HORIZON))
        finishes.sort()

        def at(q):
            n = finishes[int(q * (SIMULATIONS - 1))]
            return None if n >= HORIZON else (start_day + timedelta(days=n)).isoformat()

        result["roadmaps"].append({"roadmap": r["roadmap"], "early": at(0.1), "likely": at(0.5), "late": at(0.9)})
    return result


def analyse(data):
    rng = random.Random(data["today"])  # same record, same answer
    return {
        "forecast": forecast(data["days"], data["roadmaps"], data["today"], rng),
        "links": links(data["days"], rng),
    }


if __name__ == "__main__":
    json.dump(analyse(json.load(sys.stdin)), sys.stdout)
