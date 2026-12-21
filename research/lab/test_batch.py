import unittest

import numpy as np
from discover import choose, effect, samples, split
from papers import shortlist
from simulate import scenario
from topics import benchmark


class Lab(unittest.TestCase):
    def test_selection_is_blind_to_validation(self):
        arms = {str(i): ("control", "background")[i % 2] for i in range(400)}
        cells = {
            (p, s, w): [
                int(p) % (7 if s == "h" else 5) * w
                + (15 if w == 2 and a == "background" and s == "h" else 0),
                100,
            ]
            for p, a in arms.items()
            for w in range(1, 4)
            for s in ("h", "u")
        }
        before = choose(arms, cells)
        self.assertEqual(before[2], 9)
        for key in cells:
            if split(key[0]):
                cells[key] = (0, 10)
        self.assertEqual(choose(arms, cells), before)
        self.assertEqual(effect(*samples(arms, cells, before[0], 1)), 0)
        self.assertIsNone(choose({}, {}))

    def test_surface_pairs(self):
        arms = {"p": "control"}
        cells = {
            ("p", s, w): (v, 100)
            for s, w, v in [("h", 1, 20), ("h", 2, 30), ("u", 1, 10), ("u", 2, 16)]
        }
        q = ("h minus u", (1, 2))
        self.assertEqual(samples(arms, cells, q, split("p"))[0].tolist(), [4])
        del cells["p", "u", 2]
        self.assertEqual(len(samples(arms, cells, q, split("p"))[0]), 0)

    def test_no_response_and_bounds(self):
        r = scenario(0.85, 0, trials=30)
        self.assertEqual(r["Feedback"]["path"], r["None"]["path"])
        self.assertEqual(r["Fixed"]["units"], 10.5)
        for s in scenario(0.9, 1, trials=20).values():
            self.assertTrue(all(0 <= x <= 100 for x in s["path"]))

    def test_proxy(self):
        categories = np.repeat(["Food", "Computing", "Science"], 4)
        channels = np.repeat(list("abcdef"), 2)
        d = benchmark(categories, categories, channels)
        self.assertEqual(d["models"]["word"]["macro"], 100)
        # Channel-specific features alone must fail to generalize.
        d = benchmark(np.array(["name" + c for c in channels]), categories, channels)
        self.assertLess(d["models"]["word"]["accuracy"], 50)

    def test_search(self):
        paper = {"title": "YouTube algorithm impact", "doi": "10.1234/paper"}
        data = {
            "resultList": {
                "result": [paper, paper, dict(paper, doi="javascript:alert(1)")]
            }
        }
        self.assertEqual(shortlist(data), [paper])

    def test_blind_review(self):
        from audit import compare, packets

        a, b = packets(["a", "b", "c", "d"], 4)
        with self.assertRaises(ValueError):
            compare(a, b)
        for row in a + b:
            row["label"] = "Food" if row["id"] < 2 else "Science"
        self.assertEqual(compare(a, b)["kappa"], 1.0)
        a[0]["label"] = "Unknown"
        self.assertEqual(compare(a, b)["uncertain"], 0.25)
        b[0]["title"] = "changed"
        with self.assertRaises(ValueError):
            compare(a, b)
