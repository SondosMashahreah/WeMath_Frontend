"""External checks with bounded retries, no response content in logs."""
import json
import os
import re
import time
from release import fetch


def check(base):
    html, _ = fetch(base + "/")
    script = re.search(rb'src="(/assets/[a-zA-Z0-9_.-]+\.js)"', html)
    if not script or b'id="root"' not in html:
        raise ValueError("Invalid site shell")
    body, headers = fetch(base + script[1].decode("ascii"))
    if not body or "javascript" not in headers.get("Content-Type", "").lower():
        raise ValueError("Entry script missing")


def run(base, probe=check, pause=time.sleep):
    if not re.fullmatch(r"https://[A-Za-z0-9.-]+", base):
        raise SystemExit("Invalid origin")
    for attempt in range(3):
        started = time.monotonic()
        try:
            probe(base)
            seconds = time.monotonic() - started
            print(json.dumps({"probe":"site","attempt":attempt+1,"seconds":round(seconds,2)}))
            if seconds <= 8:
                return
            print("::warning::Slow response")
        except Exception:
            print("::warning::Probe failed")
        if attempt < 2:
            pause(15)
    raise SystemExit("::error::Site or entry script unavailable or slow after three checks")


if __name__ == "__main__":
    run(os.environ["SERVICE_URL"].rstrip("/"))
