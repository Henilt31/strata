import random
import unittest
from datetime import date, timedelta

from insights import analyse, holm, pearson, ranks


def days(n, make):
    return [{"day": (date(2026, 1, 1) + timedelta(days=i)).isoformat(), **make(i)} for i in range(n)]


class Insights(unittest.TestCase):
    def test_ties_share_a_rank(self):
        self.assertEqual(ranks([3, 1, 3]), [1.5, 0.0, 1.5])

    def test_constant_series_has_no_correlation(self):
        self.assertEqual(pearson([1, 1, 1], [1, 2, 3]), 0.0)

    def test_holm_is_monotone_and_capped(self):
        self.assertEqual([round(p, 3) for p in holm([0.01, 0.04, 0.9])], [0.03, 0.08, 0.9])

    def test_stays_silent_without_enough_data(self):
        r = analyse({"today": "2026-01-05", "days": days(5, lambda i: {"minutes": 60, "finished": 1}), "roadmaps": [{"roadmap": "a", "remaining": 600}]})
        self.assertFalse(r["forecast"]["ready"])
        self.assertFalse(r["links"]["ready"])

    def test_steady_pace_forecasts_exactly(self):
        r = analyse({"today": "2026-01-21", "days": days(21, lambda i: {"minutes": 60, "finished": 1}), "roadmaps": [{"roadmap": "a", "remaining": 600}]})
        self.assertEqual(r["forecast"]["roadmaps"][0], {"roadmap": "a", "early": "2026-01-31", "likely": "2026-01-31", "late": "2026-01-31"})

    def test_finds_a_real_link_and_ignores_noise(self):
        rng = random.Random(4)

        def make(i):
            sleep = 5 + (i % 5)
            return {"minutes": sleep * 10 + rng.random(), "finished": rng.randint(0, 3), "mood": rng.randint(1, 5), "energy": rng.randint(1, 5), "focus": rng.randint(1, 5), "sleep": sleep}

        pairs = {(p["a"], p["b"]): p for p in analyse({"today": "2026-02-10", "days": days(40, make), "roadmaps": []})["links"]["pairs"]}
        self.assertEqual(pairs[("sleep", "minutes")]["verdict"], "clear")
        self.assertEqual(pairs[("energy", "focus")]["verdict"], "none")


if __name__ == "__main__":
    unittest.main()
