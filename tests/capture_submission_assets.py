"""Capture genuine canonical UI screenshots for KaamGawah Phase 7 pitch deck & guide."""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
import urllib.request
import json
from pathlib import Path


def _wait_health(base_url: str) -> None:
    for _ in range(40):
        try:
            with urllib.request.urlopen(f"{base_url}/api/health", timeout=3) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.25)
    raise RuntimeError("Uvicorn server failed to start for asset capture.")


def capture_assets(base_url: str, out_dir: Path) -> None:
    from playwright.sync_api import sync_playwright

    out_dir.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(
        f"{base_url}/api/demo/reset",
        data=json.dumps({"seed_mode": "canonical_demo"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as r:
        assert r.status == 200

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            # 1. Desktop 1280x800 captures (Speak HI, Work EN, Earnings EN, Draft Review EN, Settings EN)
            page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=2)

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)
            if page.get_by_role("button", name="Try Sample Account (Lakshmi)").count() > 0:
                page.get_by_role("button", name="Try Sample Account (Lakshmi)").click()
                page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
            page.locator("header select").first.select_option("hi-IN")
            page.wait_for_timeout(120)
            page.locator(".kg-voice-panel").scroll_into_view_if_needed()
            page.screenshot(path=str(out_dir / "speak-home-hi-desktop.png"), full_page=False)

            page.locator("header select").first.select_option("en-IN")
            page.wait_for_timeout(80)
            close_hint = page.locator("button:has-text('Close')").first
            if close_hint.count() > 0 and close_hint.is_visible():
                close_hint.click()
                page.wait_for_timeout(80)

            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.locator(".kg-piece-grid").scroll_into_view_if_needed()
            page.wait_for_timeout(120)
            page.screenshot(path=str(out_dir / "work-passbook-en-desktop.png"), full_page=False)

            page.get_by_role("button", name="Add Progress + Expense").first.click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)
            dialog.get_by_label("Completed quantity", exact=False).fill("20")
            dialog.get_by_label("Also log a material expense", exact=False).check()
            dialog.get_by_label("Expense amount", exact=False).fill("40")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(100)
            page.screenshot(path=str(out_dir / "draft-review-en-desktop.png"), full_page=False)
            dialog.get_by_role("button", name="Cancel").first.click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
            page.locator(".kg-zone-confirmed").scroll_into_view_if_needed()
            page.wait_for_timeout(120)
            page.screenshot(path=str(out_dir / "earnings-en-desktop.png"), full_page=False)

            page.get_by_role("link", name="Settings").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(120)
            page.screenshot(path=str(out_dir / "settings-en-desktop.png"), full_page=False)
            page.close()

            # 2. Mobile 390x780 Work Passbook & Speak capture
            mob = browser.new_page(viewport={"width": 390, "height": 780}, device_scale_factor=2)
            mob.goto(f"{base_url}/work", wait_until="domcontentloaded")
            mob.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            mob_close = mob.locator("button:has-text('Close')").first
            if mob_close.count() > 0 and mob_close.is_visible():
                mob_close.click()
                mob.wait_for_timeout(60)
            mob.locator(".kg-piece-grid").scroll_into_view_if_needed()
            mob.wait_for_timeout(120)
            mob.screenshot(path=str(out_dir / "work-passbook-en-mobile.png"), full_page=False)
            mob.close()
        finally:
            browser.close()


def main() -> int:
    out_dir = Path(__file__).resolve().parents[1] / "docs" / "submission" / "assets"
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "capture.db"
        log_path = Path(tmp) / "capture.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8772"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8772"
                _wait_health(base_url)
                capture_assets(base_url, out_dir)
                print(f"CAPTURED_SUBMISSION_ASSETS ({out_dir})")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
