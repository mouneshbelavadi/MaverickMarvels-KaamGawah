"""Automated Playwright E2E checks for Phase 2 clarification, read-back, & confirmation workflow.

Proves in a real Chromium browser with local server + SQLite:
1. Explicit workflow state badges & zero ledger mutation during clarification.
2. 'I got 30,000 for 10 pairs' clarification options & deterministic read-back facts.
3. '15 returned' multi-turn rework classification clarification.
4. 'Got 1000' across 2 active batches clarifies which batch before read-back.
5. Spoken read-back completion gating (`en-IN`) vs TTS-unavailable accessible review (`hi-IN`).
6. Attempted Confirm BEFORE read-back or accessible review is blocked cleanly (0 POSTs).
7. Correction after read-back invalidates confirmation and requires fresh read-back/review.
8. Cancellation clears state and writes 0 records; save failure preserves draft cleanly.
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


def _switch_locale(page, locale_code: str) -> None:
    avatar = page.locator("button.kg-avatar-trigger").first
    if avatar.count() > 0 and avatar.is_visible():
        avatar.click()
        dialog = page.get_by_role("dialog")
        dialog.wait_for(state="visible", timeout=5000)
        dialog.locator(f'button.kg-lang-btn[lang="{locale_code}"]').first.click()
        dialog.locator(f'button.kg-lang-btn[lang="{locale_code}"][aria-pressed="true"]').wait_for(
            state="visible", timeout=5000
        )
        dialog.locator(".kg-modal-header button").first.click()
        dialog.wait_for(state="hidden", timeout=5000)
    else:
        page.locator(f'button.kg-lang-btn[lang="{locale_code}"]').first.click()
        page.wait_for_timeout(120)


def run_phase2_checks(base_url: str) -> None:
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
                if msg.type == "error"
                else None,
            )

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)

            # Register a fresh worker profile cleanly
            page.get_by_label("Your Name", exact=False).fill("Savita")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # 1. 'I got 30,000 for 10 pairs' -> clarifies received payment vs agreed total -> Cancel saves 0
            manual_box = page.get_by_label("Type or paste what you want to record")
            manual_box.fill("I got 30,000 for 10 pairs")
            page.get_by_role("button", name="Review Entry").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Needs clarification"
            ).wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Agreed total for batch").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Ready for read-back"
            ).wait_for(state="visible", timeout=5000)
            facts_text = page.get_by_test_id("readback-facts-grid").inner_text()
            assert "3,000" in facts_text and "30,000" in facts_text

            # Attempted saving without spoken read-back OR accessible checkbox MUST block cleanly!
            confirm_posts = {"count": 0}
            page.on(
                "request",
                lambda req: confirm_posts.__setitem__("count", confirm_posts["count"] + 1)
                if "/api/events/confirm" in req.url and req.method == "POST"
                else None,
            )
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Validation failed"
            ).wait_for(state="visible", timeout=5000)
            assert confirm_posts["count"] == 0, "Unreviewed confirm must never POST to server!"

            # Spoken read-back completes -> advances to Awaiting confirmation -> Cancel saves nothing!
            page.locator(".kg-review-summary").get_by_role("button", name="Read Summary").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Awaiting confirmation"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-review-summary").get_by_role("button", name="Cancel").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text("Cancelled").wait_for(
                state="visible", timeout=5000
            )
            assert confirm_posts["count"] == 0

            # 2. Seed two active batches cleanly via New order + Read Summary + Confirm & Save
            manual_box.fill("New order 100 pairs stitching at 18 rupees per pair from Ramesh")
            page.get_by_role("button", name="Review Entry").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Ready for read-back"
            ).wait_for(state="visible", timeout=5000)
            # Correction after read-back ("100 nahi, 120 jodi") keeps ready_for_read_back (fresh review)
            page.locator(".kg-review-summary").get_by_role("button", name="Read Summary").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Awaiting confirmation"
            ).wait_for(state="visible", timeout=5000)
            manual_box.fill("100 nahi, 120 jodi")
            page.get_by_role("button", name="Review Entry").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Ready for read-back"
            ).wait_for(state="visible", timeout=5000)
            # Must block Confirm again because correction invalidated prior read-back!
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            assert confirm_posts["count"] == 0
            # Re-review using accessible checkbox -> Confirm & Save commits 120 pairs!
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Awaiting confirmation"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Saved"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)
            assert confirm_posts["count"] == 1

            # Create second batch (Beena beading)
            manual_box.fill("New order 50 pieces beading at 20 rupees per piece from Beena")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Saved"
            ).wait_for(state="visible", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # 3. 'Got 1000' across 2 active batches -> Needs clarification -> select Beena -> Save failure test
            manual_box.fill("Got 1000")
            page.get_by_role("button", name="Review Entry").click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Needs clarification"
            ).wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Beading · Beena").first.click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Ready for read-back"
            ).wait_for(state="visible", timeout=5000)
            assert "Beena" in page.get_by_test_id("readback-facts-grid").inner_text()

            # Simulate server save failure -> transitions cleanly to Save failed & keeps draft!
            def fail_save(route):
                route.fulfill(
                    status=503,
                    content_type="application/json",
                    body='{"error":{"code":"PROVIDER_UNAVAILABLE","message":"Simulated save failure","details":{},"retryable":true,"request_id":"req_e2e_fail"}}',
                )

            page.route("**/api/events/confirm", fail_save)
            page.locator(".kg-review-summary input[type='checkbox']").first.check()
            page.locator(".kg-review-summary").get_by_role(
                "button", name="Confirm & Save"
            ).click()
            page.get_by_test_id("workflow-stage-badge").get_by_text(
                "Save failed"
            ).wait_for(state="visible", timeout=5000)
            assert page.locator(".kg-review-summary").count() == 1
            errors.clear()
            page.unroute("**/api/events/confirm")
            page.locator(".kg-review-summary").get_by_role("button", name="Cancel").click()

            # 4. Hindi locale (no TTS voice in mock) -> discloses unavailable speech + 'Ramesh 15 returned' works cleanly
            _switch_locale(page, "hi-IN")
            page.get_by_label("जो दर्ज करना है वह लिखें या पेस्ट करें").fill("Ramesh 15 returned")
            page.get_by_role("button", name="एंट्री जांचें").click()
            page.get_by_role("button", name="Returned for rework").click()
            page.get_by_label("जो दर्ज करना है वह लिखें या पेस्ट करें").fill(
                "100 delivered, 85 accepted"
            )
            page.get_by_role("button", name="एंट्री जांचें").click()
            page.locator(".kg-voice-panel .kg-review-summary").wait_for(
                state="visible", timeout=5000
            )
            assert "उपलब्ध नहीं" in page.locator(".kg-voice-panel").inner_text()

            assert not errors, f"Console/page errors during Phase 2 checks: {errors}"
            page.close()
        finally:
            browser.close()


def main() -> int:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase2_e2e.db"
        log_path = Path(tmp) / "uvicorn_phase2.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8769"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8769"
                _wait_health(base_url)
                run_phase2_checks(base_url)
                print("PHASE2_CLARIFICATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
