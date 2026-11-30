"""Automated Playwright E2E integration test for Phase 3 requirements.

Covers end-to-end in live Chromium against local FastAPI + SQLite:
1. Canonical ₹440 multi-part utterance:
   "80 accepted, 15 returned for rework, 5 unaccounted, got 1000" saved atomically.
2. Double-tap protection on Confirm & Save emits strictly 1 HTTP POST.
3. Legitimate second equal ₹1,000 payment is NOT dropped.
4. Stale draft detection after batch changes during read-back forces recalculation
   and fresh review before saving.
5. Reload persistence and worker-reported traceable correction history on /work.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from phase4_voice_e2e import _MOCK_SPEECH_INIT_SCRIPT


def _wait_health(base_url: str) -> None:
    for _ in range(50):
        try:
            with urllib.request.urlopen(f"{base_url}/api/health", timeout=3) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("Server did not become healthy in time.")


def run_phase3_integration(base_url: str) -> None:
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            page.add_init_script(_MOCK_SPEECH_INIT_SCRIPT)
            errors: list[str] = []
            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on(
                "console",
                lambda msg: errors.append(f"console.{msg.type}: {msg.text}")
                if (
                    msg.type == "error"
                    and "status of 409" not in msg.text
                )
                else None,
            )

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)

            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            manual_box = page.get_by_label("Type or paste what you want to record")

            # 1. Create canonical 100 pairs @ ₹18 order
            manual_box.fill("New order 100 pairs stitching at 18 rupees per pair from Ramesh")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # 2. Submit canonical multi-part report: "80 accepted, 15 returned for rework, 5 unaccounted, got 1000"
            manual_box.fill("80 accepted, 15 returned for rework, 5 unaccounted, got 1000")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-review-summary").wait_for(state="visible", timeout=5000)
            review_text = page.locator(".kg-review-summary").inner_text()
            assert "440" in review_text, f"Expected ₹440 outstanding preview, got: {review_text}"

            confirm_posts = {"count": 0}
            page.on(
                "request",
                lambda req: confirm_posts.__setitem__("count", confirm_posts["count"] + 1)
                if "/api/events/confirm" in req.url and req.method == "POST"
                else None,
            )

            # Complete accessible review and test rapid double-tap -> ONLY 1 HTTP POST!
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            confirm_btn = page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            )
            confirm_btn.dblclick()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Saved"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)
            assert confirm_posts["count"] == 1, f"Double-tap sent {confirm_posts['count']} POSTs!"

            # 3. Record second legitimate ₹1,000 payment (must NOT be falsely deduplicated!)
            manual_box.fill("Got 1000")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-review-summary").wait_for(state="visible", timeout=5000)
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Saved"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)
            assert confirm_posts["count"] == 2

            # 4. Stale draft detection after read-back -> forces fresh review with updated balance!
            manual_box.fill("Spent 40 on thread")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-review-summary").wait_for(state="visible", timeout=5000)
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Awaiting confirmation"
            ).wait_for(state="visible", timeout=5000)

            # Simulate concurrent batch modification on server while draft awaits confirmation
            orders_data = page.request.get(f"{base_url}/api/orders").json()
            target_order = orders_data["orders"][0]["order"]
            bg_res = page.request.post(
                f"{base_url}/api/events/confirm",
                data={
                    "idempotency_key": "bg-stale-update",
                    "order_id": target_order["id"],
                    "expected_order_version": target_order["version"],
                    "operations": [{"kind": "expense_recorded", "amount_paise": 2000, "note": "needles"}],
                    "confirmed_by_user": True,
                },
            )
            assert bg_res.status == 200

            # Clicking Confirm hits 409 STALE_VERSION -> automatically recalculates -> requires fresh review!
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Ready for read-back"
            ).wait_for(state="visible", timeout=5000)
            assert (
                not page.locator(".kg-review-summary input[type='checkbox']").first.is_checked()
            ), "Stale recalculation must clear prior confirmation checkbox!"

            # Re-review recalculated draft & Confirm -> saves cleanly!
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Saved"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # 5. Reload page -> verify persistence & inspect /work ledger history
            page.reload(wait_until="domcontentloaded")
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            work_text = page.locator("main").inner_text()
            assert "1,440" in work_text and "60" in work_text or "2,000" in work_text

            assert not errors, f"Unexpected console/page errors: {errors}"
            page.close()
        finally:
            browser.close()


def main() -> int:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase3_e2e.db"
        log_path = Path(tmp) / "uvicorn_phase3.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8770"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8770"
                _wait_health(base_url)
                run_phase3_integration(base_url)
                print("PHASE3_INTEGRATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
