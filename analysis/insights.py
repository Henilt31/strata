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
