#!/usr/bin/env python3
"""Switchback Grand Prix — take the four entry screenshots headlessly.

Serves the entry on 127.0.0.1:8321, loads each staged shot (?shot=...&seed=7)
in Chromium, waits for window.__shotReady, and saves a JPEG. Also captures
the title screen and a short interactive drive (ENTER, hold Up) to prove
the game plays, and fails on any page error.

  PYTHONPATH=/home/hatch/.local/lib/python3.12/site-packages python3 test_shots.py
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

ENTRY = os.path.dirname(os.path.abspath(__file__))
PORT = 8321
CHROME = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"

from playwright.sync_api import sync_playwright


def wait_for_server(url, timeout=20):
    for _ in range(timeout * 2):
        try:
            urllib.request.urlopen(url, timeout=2)
            return True
        except Exception:
            time.sleep(0.5)
    return False


def main():
    shots = json.load(open(os.path.join(ENTRY, "shots.json")))["shots"]
    os.makedirs(os.path.join(ENTRY, "screenshots"), exist_ok=True)
    os.makedirs(os.path.join(ENTRY, "test-artifacts"), exist_ok=True)
    server = subprocess.Popen(
        ["node", "serve.ts", f"--port={PORT}"],
        cwd=ENTRY, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    errors = []
    try:
        if not wait_for_server(f"http://127.0.0.1:{PORT}/game/index.html"):
            print("FAIL: server did not come up")
            return 1
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error",) else None)
            # The four staged shots.
            for shot in shots:
                url = f"http://127.0.0.1:{PORT}/game/index.html{shot['query']}&track={shot.get('track', 0)}"
                page.goto(url)
                try:
                    page.wait_for_function("window.__shotReady === true", timeout=15000)
                except Exception:
                    print(f"FAIL: {shot['name']} never became ready")
                    errors.append(f"shot not ready: {shot['name']}")
                    continue
                page.screenshot(path=os.path.join(ENTRY, "screenshots", shot["name"]), type="jpeg", quality=80)
                size = os.path.getsize(os.path.join(ENTRY, "screenshots", shot["name"]))
                print(f"{shot['name']}: {size} bytes")
            # Title screen, then a short interactive drive.
            page.goto(f"http://127.0.0.1:{PORT}/game/index.html?seed=7")
            page.wait_for_timeout(1200)
            page.screenshot(path=os.path.join(ENTRY, "test-artifacts", "title.jpg"), type="jpeg", quality=80)
            page.keyboard.press("Enter")
            page.wait_for_timeout(3200)
            page.keyboard.down("ArrowUp")
            page.wait_for_timeout(5000)
            page.keyboard.up("ArrowUp")
            page.screenshot(path=os.path.join(ENTRY, "test-artifacts", "drive.jpg"), type="jpeg", quality=80)
            status = page.locator("#status").inner_text()
            print(f"drive status: {status}")
            browser.close()
    finally:
        server.terminate()
    if errors:
        print("ERRORS:")
        for e in errors:
            print("  " + e)
        return 1
    print("SHOTS OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
