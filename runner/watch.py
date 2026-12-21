"""Kill the isolated review process group on lease expiry or parent pipe loss."""
import os
import select
import signal
import sys
import time


def guard(pid, deadline):
    while deadline > time.time():
        if select.select([sys.stdin], [], [], min(1, deadline-time.time()))[0]:
            line = sys.stdin.readline()
            if line == "done\n":
                return
            if not line:
                break
            deadline = float(line)
    try:
        os.killpg(pid, signal.SIGKILL)
    except ProcessLookupError:
        pass


if __name__ == "__main__":
    guard(int(sys.argv[1]), float(sys.argv[2]))
