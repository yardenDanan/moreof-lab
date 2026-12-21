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
