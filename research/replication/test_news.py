import io
import unittest
from news import aggregate


class NewsAnalysis(unittest.TestCase):
    def run_data(self, rows):
        return aggregate(io.StringIO("visaId,intervention\na,control\nb,control\n"),
                         io.StringIO("visaId,intervention_stage,day,source,news\n" + rows))

    def test_surfaces_and_complete_cases(self):
        rows = "".join(f"a,{p},1,h,Y\na,{p},1,u,N\nb,{p},1,h,N\n" for p in ("PRE","MID","POST"))
        totals, _, groups = self.run_data(rows + "b,PRE,1,u,Y\nc,PRE,1,h,Y\n")
        self.assertEqual(groups["paired-h", "control"], [(100, 100, 100)])
        self.assertEqual(totals["unmatched"], 1)
        self.assertEqual(groups["u", "control"], [(0, 0, 0)])
        self.assertEqual(groups["h", "control"], [(100, 100, 100), (0, 0, 0)])
        self.assertEqual(groups["all", "control"], [(50, 50, 50), (50, 0, 0)])

    def test_missing_label(self):
        with self.assertRaises(ValueError):
            self.run_data("a,PRE,1,h,NA\n")

    def test_changes_and_uncertainty_use_people(self):
        from contextlib import redirect_stdout
        from news import report
        output = io.StringIO()
        with redirect_stdout(output):
            report({}, {}, {
                ("h", "control"): [(0, 1, 2), (10, 11, 12)],
                ("h", "background"): [(5, 8, 7), (20, 25, 22)],
            })
        self.assertIn("MID vs PRE minus control (pp): 3.000 [1.040, 4.960]", output.getvalue())
        self.assertIn("POST vs PRE minus control (pp): 0.000", output.getvalue())

    def test_truncated_input_rejected(self):
        import tempfile
        from pathlib import Path
        from news import verified
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "survey_data.csv"
            path.write_text("visaId,intervention")
            with self.assertRaises(ValueError):
                verified(path)

class Checks(unittest.TestCase):
    def test_percentiles_and_overlap(self):
        from checks import measures
        groups = {(s, arm): [(0, i+shift, 1) for i in range(11)]
                  for s in ('h', 'u') for arm,shift in [('control',0),('background',10)]}
        result = measures(groups)
        self.assertEqual(result['noise']['Control P90'],9)
        self.assertEqual(result['overlap']['Viewing'],100)
        self.assertEqual(result['persistence']['h week after'],0)

    def test_threshold(self):
        rows = ''.join(f"a,{p},1,h,Y\n" for p in ("PRE","MID","POST"))
        _,_,groups = aggregate(io.StringIO("visaId,intervention\na,control\n"),
                     io.StringIO("visaId,intervention_stage,day,source,news\n"+rows),2)
        self.assertFalse(groups)


class Baseline(unittest.TestCase):
    def test_missing_slots_are_not_negative_labels(self):
        from baseline import score
        target = dict(history=30, sports=10, other=60)
        session = ['history']*2 + ['sports'] + ['other']*5 + ['unknown']*2
        summary = score([session], target, 10)
        self.assertEqual((summary['best_pp'], summary['worst_pp']), (0, 20))
        with self.assertRaises(ValueError):
            score([session[:-1]], target, 10)

    def test_bounds_match_exhaustive_assignments(self):
        from baseline import score
        from itertools import product
        target = dict(history=30, sports=10, other=60)
        sessions = [['history','sports'], ['unknown','unknown']]
        result = score(sessions, target, 2)
        distances = []
        for a,b in product(target, repeat=2):
            labels = sessions[0]+[a,b]
            distances.append(sum(abs(labels.count(k)*25-v) for k,v in target.items()) / 2)
        self.assertEqual((result['best_pp'], result['worst_pp']), (min(distances),max(distances)))
