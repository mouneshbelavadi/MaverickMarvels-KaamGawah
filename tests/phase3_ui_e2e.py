"""End-to-end Playwright UI verification for KaamGawah Phase 3 (M3)."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path


def _wait_health(base_url: str) -> None:
    for _ in range(50):
        try:
            with urllib.request.urlopen(f"{base_url}/api/health", timeout=3) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("Uvicorn server failed to become ready.")


def _assert_no_overflow(page, label: str) -> None:
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    assert not overflow, f"Horizontal overflow detected at {label}"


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


def run_phase3_ui_checks(base_url: str, screenshot_dir: Path) -> None:
    from playwright.sync_api import sync_playwright

    screenshot_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            # ------------------------------------------------------------------
            # 1. Complete canonical journey through real Touch/Review UI (Desktop)
            # ------------------------------------------------------------------
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            console_errors: list[str] = []
            allow_net_err = {"active": False}

            def on_console(msg) -> None:
                if msg.type != "error":
                    return
                if allow_net_err["active"] and "ERR_FAILED" in msg.text:
                    return
                console_errors.append(f"console.{msg.type}: {msg.text}")

            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            page.on("console", on_console)

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)

            # Register / Sign in via clean Login screen first
            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # Step 1: Create work order (100 pairs @ Rs 18, Ramesh)
            page.get_by_role("button", name="Create Work Batch").or_(
                page.get_by_role("button", name="New Work Batch")
            ).first.click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)

            dialog.get_by_label("Assigned quantity", exact=False).fill("100")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("18")
            dialog.get_by_label("Contractor", exact=False).fill("Ramesh")
            dialog.locator('button[type="submit"]').click()

            # Step 2 review screen -> Confirm & Save
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # Step 2: Atomic bundle (+35 completed + Rs 40 thread expense)
            page.get_by_role("button", name="Progress + Expense").first.click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)
            dialog.get_by_label("Completed quantity", exact=False).fill("35")
            dialog.get_by_label("Also log a material expense", exact=False).check()
            dialog.get_by_label("Expense amount", exact=False).fill("40")
            dialog.get_by_label("Expense item note", exact=False).fill("thread")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # Navigate to Work tab for steps 3, 4, and 7
            page.get_by_role("link", name="Work").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)

            # Step 3: Remaining +65 completed
            page.get_by_role("button", name="Add Progress + Expense").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Completed quantity", exact=False).fill("65")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # Step 4: Delivery classification 80 / 15 / 0 / 5
            page.get_by_role("button", name="Record Delivery Split").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Total delivered quantity", exact=False).fill("100")
            dialog.get_by_label("Accepted quantity", exact=False).fill("80")
            dialog.get_by_label("Correction / rework quantity", exact=False).fill("15")
            dialog.get_by_label("Rejected quantity", exact=False).fill("0")
            dialog.get_by_label("Unaccounted quantity", exact=False).fill("5")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # Verify 4-way piece reconciliation buckets on Work detail (condition-based wait)
            page.locator(".kg-piece-grid").get_by_text("80", exact=True).wait_for(state="visible", timeout=5000)
            piece_grid_text = page.locator(".kg-piece-grid").inner_text()
            for token in ["80", "15", "0", "5"]:
                assert token in piece_grid_text, f"Missing piece count {token} in Work grid: {piece_grid_text}"

            # Step 7: Partial payment Rs 1,000
            page.get_by_role("button", name="Record Payment").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Amount", exact=False).fill("1000")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            page.screenshot(path=str(screenshot_dir / "work-passbook-desktop.png"), full_page=True)

            # Receipt preview (personal expenses excluded by default)
            page.get_by_role("button", name="Share Preview Receipt").first.click()
            receipt_dialog = page.get_by_role("dialog")
            receipt_dialog.wait_for(state="visible", timeout=5000)
            exp_checkbox = receipt_dialog.locator('input[type="checkbox"]')
            assert not exp_checkbox.is_checked(), "Personal expenses must default unchecked on contractor receipt"
            receipt_text_default = receipt_dialog.locator(".kg-receipt-box").inner_text()
            assert "1,440" in receipt_text_default
            exp_checkbox.check()
            page.wait_for_timeout(200)
            receipt_text_with_exp = receipt_dialog.locator(".kg-receipt-box").inner_text()
            assert "40" in receipt_text_with_exp
            receipt_dialog.get_by_role("button", name="Close").first.click()

            # Navigate to Earnings & verify exact canonical numbers + separation + hourly omission
            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)

            confirmed_text = page.locator(".kg-zone-confirmed").inner_text()
            costs_text = page.locator(".kg-zone-costs").inner_text()
            conditional_text = page.locator(".kg-zone-conditional").inner_text()

            for expected in ["₹1,440", "₹1,000", "₹440"]:
                assert expected in confirmed_text, f"Confirmed zone missing {expected}: {confirmed_text}"
            for expected in ["₹40", "₹1,400", "₹960", "Working hours not recorded"]:
                assert expected in costs_text, f"Costs zone missing {expected}: {costs_text}"
            assert "₹0/hr" not in costs_text
            for expected in ["₹1,800", "₹270", "₹90"]:
                assert expected in conditional_text, f"Conditional zone missing {expected}: {conditional_text}"

            page.screenshot(path=str(screenshot_dir / "earnings-desktop.png"), full_page=True)

            # Verify failed-save draft retention & retry recovery
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Log Expense / Time / Note", exact=True).click()
            page.get_by_role("button", name="Log Expense", exact=True).click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)
            dialog.get_by_label("Expense amount", exact=False).fill("25")
            dialog.get_by_label("Note", exact=False).fill("needles retry test")
            dialog.locator('button[type="submit"]').click()

            # Intercept POST /api/events/confirm once to simulate transient network failure
            intercepted = {"count": 0}
            seen_keys: list[str] = []

            def fail_once(route):
                body_raw = route.request.post_data or "{}"
                try:
                    seen_keys.append(json.loads(body_raw).get("idempotency_key", ""))
                except Exception:
                    pass
                intercepted["count"] += 1
                if intercepted["count"] == 1:
                    route.abort("failed")
                else:
                    route.continue_()

            allow_net_err["active"] = True
            page.route("**/api/events/confirm", fail_once)
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.locator('[role="alert"], .kg-banner').first.wait_for(state="visible", timeout=5000)
            allow_net_err["active"] = False
            assert dialog.is_visible(), "Draft dialog must stay open after save failure"
            # Retry confirm -> succeeds and preserves exact same idempotency_key
            dialog.get_by_role("button", name="Confirm & Save").click()
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)
            page.unroute("**/api/events/confirm")
            assert len(seen_keys) == 2 and seen_keys[0] and seen_keys[0] == seen_keys[1], (
                f"Expected identical idempotency key on retry, got {seen_keys}"
            )

            # Verify simplified Settings Load Sample Data + Clear All My Data
            page.get_by_role("link", name="Settings").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Load Sample Data").click()
            page.get_by_role("button", name="Confirm & Save").first.click()
            page.locator("text=Workspace reset completed").first.wait_for(state="visible", timeout=5000)

            # Verify keyboard Tab navigation focus visibility on Speak screen
            page.get_by_role("link", name="Speak").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.keyboard.press("Tab")
            focused_tag = page.evaluate("document.activeElement ? document.activeElement.tagName : ''")
            assert focused_tag in {"A", "BUTTON", "SELECT", "INPUT"}, f"Unexpected initial focus element: {focused_tag}"
            page.screenshot(path=str(screenshot_dir / "speak-home-desktop.png"), full_page=True)

            # Also verify Clear All My Data logs out cleanly back to Login screen
            page.get_by_role("link", name="Settings").first.click()
            page.get_by_role("button", name="Clear All My Data").click()
            page.get_by_role("button", name="Confirm & Save").first.click()
            page.get_by_role("button", name="Start My Passbook").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Try Sample Account (Lakshmi)").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            assert not console_errors, f"Unexpected console/page errors: {console_errors}"
            page.close()

            # ------------------------------------------------------------------
            # 2. Multi-viewport reflow + Hindi/Tamil + 200% font size audit
            # ------------------------------------------------------------------
            for width, height, tag in [
                (320, 640, "320px"),
                (360, 740, "360px"),
                (390, 844, "390px"),
                (768, 1024, "768px"),
                (1280, 900, "1280px"),
            ]:
                vp_page = browser.new_page(viewport={"width": width, "height": height})
                for locale_code in ["hi-IN", "ta-IN", "en-IN"]:
                    vp_page.goto(f"{base_url}/work", wait_until="domcontentloaded")
                    vp_page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
                    _switch_locale(vp_page, locale_code)
                    vp_page.wait_for_timeout(80)
                    _assert_no_overflow(vp_page, f"{tag} /work {locale_code}")

                    vp_page.goto(f"{base_url}/earnings", wait_until="domcontentloaded")
                    vp_page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
                    _assert_no_overflow(vp_page, f"{tag} /earnings {locale_code}")

                if tag == "360px":
                    vp_page.goto(f"{base_url}/work", wait_until="domcontentloaded")
                    vp_page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
                    vp_page.screenshot(path=str(screenshot_dir / "work-passbook-360px.png"), full_page=True)

                    # Simulate 200% text size zoom (html font-size: 200%) at 360px
                    vp_page.evaluate("document.documentElement.style.fontSize = '200%'")
                    vp_page.wait_for_timeout(150)
                    _assert_no_overflow(vp_page, "360px 200%-text-zoom /work")

                vp_page.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="KaamGawah passbook UI E2E checks.")
    parser.add_argument(
        "--screenshot-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "kaamgawah-e2e-screenshots" / "phase3",
        help="Directory to write verification screenshots into.",
    )
    args = parser.parse_args()
    screenshot_dir = args.screenshot_dir
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase3_e2e.db"
        log_path = Path(tmp) / "uvicorn_phase3.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8767"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8767"
                _wait_health(base_url)
                run_phase3_ui_checks(base_url, screenshot_dir)
                print("PHASE3_UI_E2E_PASSED (local-uvicorn)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
