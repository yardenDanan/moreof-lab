import subprocess
import time
import unittest
from lead import allowance, terminate


class Safety(unittest.TestCase):
    def test_windows(self):
        window = dict(usedPercent=5, resetsAt=time.time()+50)
        q = dict(limitId='codex', primary=window, secondary=dict(window, usedPercent=62))
        r = dict(ordinaryUsageAllowed=True, rateLimits=q)
        self.assertEqual(allowance(r), 38)
        for bad in [None, {}, dict(window, resetsAt=1), dict(window, usedPercent=-1)]:
            q['primary'] = bad
            with self.assertRaises(ValueError):
                allowance(r)

    def test_cancel(self):
        p = subprocess.Popen(['sleep', '60'], start_new_session=True)
        terminate(p)
        self.assertLess(p.returncode, 0)

    def test_guard(self):
        from pathlib import Path
        import sys
        for timeout in (.2, 60):
            p = subprocess.Popen(['sleep','60'], start_new_session=True)
            guard = subprocess.Popen([sys.executable, str(Path(__file__).with_name("watch.py")),
                                      str(p.pid), str(time.time()+timeout)], stdin=subprocess.PIPE)
            if timeout > 1:
                guard.stdin.close()
            self.assertLess(p.wait(timeout=2), 0)
            guard.wait(timeout=2)
            guard.stdin.close()
