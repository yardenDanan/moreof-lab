import subprocess
import time
import unittest

from lead import allowance, terminate


class Safety(unittest.TestCase):
    def test_windows(self):
        window = {"usedPercent": 5, "resetsAt": time.time() + 50}
        q = {
            "limitId": "codex",
            "primary": window,
            "secondary": dict(window, usedPercent=62),
        }
        r = {"ordinaryUsageAllowed": True, "rateLimits": q}
        self.assertEqual(allowance(r), 38)
        for bad in [None, {}, dict(window, resetsAt=1), dict(window, usedPercent=-1)]:
            q["primary"] = bad
            with self.assertRaises(ValueError):
                allowance(r)

    def test_cancel(self):
        p = subprocess.Popen(["sleep", "60"], start_new_session=True)
        terminate(p)
        self.assertLess(p.returncode, 0)

    def test_guard(self):
        import sys
        from pathlib import Path

        for timeout in (0.2, 60):
            p = subprocess.Popen(["sleep", "60"], start_new_session=True)
            guard = subprocess.Popen(
                [
                    sys.executable,
                    str(Path(__file__).with_name("watch.py")),
                    str(p.pid),
                    str(time.time() + timeout),
                ],
                stdin=subprocess.PIPE,
            )
            if timeout > 1:
                guard.stdin.close()
            self.assertLess(p.wait(timeout=2), 0)
            guard.wait(timeout=2)
            guard.stdin.close()

    def test_interrupted_review(self):
        import tempfile
        from pathlib import Path
        from unittest.mock import patch

        import lead

        # Substitute a long local sleep for inference and lose connectivity.
        real = subprocess.Popen
        children = []

        def launch(cmd, **kwargs):
            if cmd[0] == "codex":
                proc = real(["sleep", "60"], **kwargs)
                children.append(proc)
                return proc
            return real(cmd, **kwargs)

        for failure in ("stop", "disconnect"):
            calls = []

            def relay(type, calls=calls, failure=failure, **kwargs):
                calls.append(type)
                if type == "claim":
                    return {"status": "running", "ttl": 40000}
                if type == "beat" and failure == "disconnect":
                    raise ConnectionError
                return {"status": "stop"}

            with (
                tempfile.TemporaryDirectory() as tmp,
                patch.object(lead, "WORK", Path(tmp)),
                patch.object(lead, "HOME", Path(tmp)),
                patch.object(lead, "quota", return_value=80),
                patch.object(lead, "send", relay),
                patch.object(lead.sp, "Popen", launch),
            ):
                with self.assertRaises((ConnectionError, RuntimeError)):
                    lead.review("noise", {}, ["overlap"], {})
                self.assertEqual(calls, ["claim", "beat", "abort"])
                self.assertLess(children[-1].returncode, 0)
