"""One local, finite YT-001 batch. No remote command or prompt inputs."""
import argparse
import datetime
import json
import os
from pathlib import Path
import signal
import sys
import subprocess as sp
import tempfile
import time
import urllib.request
import urllib.error
import uuid

HOME = Path.home() / ".moreof-lab"
WORK = HOME / "work"
ENV = {k: os.environ[k] for k in ("HOME", "PATH", "TMPDIR", "USER", "LANG") if k in os.environ}
MODEL = "gpt-5.6-luna"
TOPICS = {
    "noise": "How variable were baseline-to-treatment changes in news share? Percentiles in percentage points.",
    "overlap": "What percent in each group exceeded the 90th percentile of control changes during treatment?",
    "persistence": "Compare mean change from baseline minus control during and one week after treatment, percentage points.",
    "cohort": "Does mean change minus control during treatment depend on minimum recommendations per phase? Percentage points."
}


def allowance(r):
    q = r["rateLimits"]
    if (not r.get("ordinaryUsageAllowed") or q.get("limitId") != "codex"
            or q.get("spendControlReached") or q.get("rateLimitReachedType")
            or not q.get("primary") or q.get("credits", {}).get("hasCredits")):
        raise ValueError("No confirmed subscription window")
    windows = [q["primary"]] + ([q["secondary"]] if q.get("secondary") else [])
    if any(type(w.get("usedPercent")) is not int or not 0 <= w["usedPercent"] <= 100
           or w.get("resetsAt", 0) <= time.time() for w in windows):
        raise ValueError("Unknown allowance")
    return min(100-w["usedPercent"] for w in windows)


def quota():
    calls = [("initialize", {"clientInfo": {"name": "moreof", "version": "1"}}),
             ("account/rateLimits/read", {})]
    with sp.Popen(["codex", "app-server"], cwd=WORK, env=ENV,
                  stdin=sp.PIPE, stdout=sp.PIPE, stderr=sp.DEVNULL, text=True) as p:
        import select
        import os as system
        data = b""
        try:
            for i, (method, params) in enumerate(calls):
                p.stdin.write(json.dumps(dict(id=i, method=method, params=params))+"\n")
                p.stdin.flush()
                until = time.monotonic()+5
                while True:
                    if b"\n" not in data:
                        if not select.select([p.stdout], [], [], max(0, until-time.monotonic()))[0]:
                            raise TimeoutError("Quota unavailable")
                        chunk = system.read(p.stdout.fileno(), 65536)
                        if not chunk:
                            raise RuntimeError("CLI stopped")
                        data += chunk
                        continue
                    line, data = data.split(b"\n", 1)
                    msg = json.loads(line)
                    if msg.get("id") == i:
                        result = msg["result"]
                        break
            return allowance(result)
        finally:
            p.terminate()


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def send(**action):
    config = json.loads((HOME / "machine.json").read_text())
    req = urllib.request.Request(config["url"], json.dumps(action).encode(),
                                 {"User-Agent": "MoreOf-Lab-Worker/1.0", "Authorization": config["key"], "Content-Type": "application/json"})
    for attempt in range(2):
        try:
            with urllib.request.build_opener(Direct()).open(req, timeout=4) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if attempt or e.code != 409:
                raise


def terminate(p):
    if p.poll() is None:
        os.killpg(p.pid, signal.SIGKILL)
        p.wait()


def review(topic, data, options, previous):
    fields = {k: {"type": "string"} for k in ("finding", "caution", "reason", "next")}
    fields["next"]["enum"] = options
    schema = dict(type="object", properties=fields, required=list(fields), additionalProperties=False)
    prompt = """You are the MoreOf Research Lead. Use only the numbers below. No tools.
Yu et al., news recommendations per participant, baseline week, two treatment weeks
(news viewing introduced into watch history vs control), one follow-up week.
Complete cases per source across phases. h likely Home and u likely Up Next, unverified.
No personal forecast. Write a concrete finding under 240 characters, one important caution
under 175, and choose the most informative next check from the options with a reason under
180. No markdown. Do not invent numbers. Prior results are context only.\n"""
    prompt += json.dumps(dict(question=TOPICS[topic], data=data, earlier=previous,
                              options={k: TOPICS[k] for k in options}))
    with tempfile.TemporaryDirectory(dir=WORK) as directory:
        path = Path(directory)
        (path/"schema.json").write_text(json.dumps(schema))
        cmd = ["codex", "exec", "--ephemeral", "--skip-git-repo-check", "--ignore-user-config",
               "--sandbox", "read-only", "-m", MODEL, "-c", 'model_reasoning_effort="low"',
               "-c", 'web_search="disabled"', "--output-schema", "schema.json", "-o", "answer.json"]
        for feature in ("apps", "plugins", "shell_tool", "multi_agent"):
            cmd.extend(["--disable", feature])
        cmd.append("-")
        run = dict(id=str(uuid.uuid4()), topic=topic, remaining=quota())
        started = time.time()
        response = send(type="claim", **run)
        if response["status"] != "running":
            raise RuntimeError(response["status"])
        deadline = started + response["ttl"]/1000 - 2
        guard = p = None
        try:
            with (HOME/"last-review.log").open("w") as log:
                if time.time() >= deadline:
                    raise TimeoutError
                p = sp.Popen(cmd, cwd=directory, env=ENV, stdin=sp.PIPE, stdout=sp.DEVNULL,
                             stderr=log, start_new_session=True, text=True)
                guard = sp.Popen([sys.executable, str(Path(__file__).with_name("watch.py")), str(p.pid), str(deadline)],
                                 stdin=sp.PIPE, text=True, start_new_session=True, env=ENV)
                p.stdin.write(prompt)
                p.stdin.close()
                last = started
                while p.poll() is None:
                    if time.time() >= deadline:
                        raise TimeoutError("Lease expired")
                    if time.time()-last >= 6:
                        last = time.time()
                        if deadline-last < 16:
                            raise TimeoutError("Insufficient lease")
                        run["remaining"] = quota()
                        response = send(type="beat", **run)
                        if response["status"] != "running":
                            raise RuntimeError("Permission withdrawn")
                        deadline = last + response["ttl"]/1000 - 2
                        print(deadline, file=guard.stdin, flush=True)
                    time.sleep(.2)
                if p.returncode:
                    raise RuntimeError("Review failed")
            result = json.loads((path/"answer.json").read_text())
            if set(result) != set(fields) or result["next"] not in options:
                raise ValueError("Unexpected answer")
            result.update(data)
            run["remaining"] = quota()
            if time.time() >= deadline or send(type="finish", result=result, **run)["status"] != "complete":
                raise RuntimeError("Completion rejected")
            return result
        except BaseException:
            if p is not None:
                terminate(p)
            send(type="abort", **run)
            raise
        finally:
            if guard is not None:
                guard.communicate("done\n")


def main():
    os.umask(0o077)
    WORK.mkdir(parents=True, exist_ok=True)
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", type=int, choices=[1, 2, 3], default=1)
    parser.add_argument("--first", choices=TOPICS, default="noise")
    parser.add_argument("--at", type=datetime.datetime.fromisoformat)
    args = parser.parse_args()
    if args.at:
        time.sleep(max(0, args.at.timestamp()-time.time()))
    if "ChatGPT" not in sp.run(["codex", "login", "status"], cwd=WORK, env=ENV,
                               stdout=sp.PIPE, stderr=sp.STDOUT, text=True, check=True).stdout:
        raise RuntimeError("ChatGPT login required")
    data = json.loads((HOME/"results.json").read_text())
    previous = {}
    topic = args.first
    for _ in range(args.runs):
        result = review(topic, data[topic], [k for k in TOPICS if k != topic and k not in previous], previous)
        print(topic, result, flush=True)
        previous[topic] = data[topic]
        topic = result["next"]


if __name__ == "__main__":
    main()
