"""Phase 5 UI polish, reflow, keyboard, reduced-motion, locale, state, and arithmetic E2E checks."""

from __future__ import annotations

import argparse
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


def _assert_no_overflow_or_clipping(page, label: str) -> None:
    report = page.evaluate(
        """() => {
            const overflowX = document.documentElement.scrollWidth > window.innerWidth;
            const clipped = [];
            const candidates = document.querySelectorAll(
                "button, a.kg-nav-link, .kg-pill, .kg-piece-label, .kg-metric-label, .kg-summary-row-note"
            );
            for (const el of candidates) {
                const style = window.getComputedStyle(el);
                if (style.display === "none" || style.visibility === "hidden") continue;
                const rect = el.getBoundingClientRect();
                if (rect.width === 0 || rect.height === 0) continue;
                if (el.scrollWidth > el.clientWidth + 3 && (style.overflowX === "hidden" || style.overflowX === "clip")) {
                    clipped.push({
                        tag: el.tagName,
                        cls: el.className,
                        text: (el.innerText || "").slice(0, 40),
                        scrollW: el.scrollWidth,
                        clientW: el.clientWidth,
                    });
                }
            }
            return { overflowX, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, clipped };
        }"""
    )
    assert not report["overflowX"], (
        f"Horizontal overflow at {label}: scrollWidth={report['scrollW']} > innerWidth={report['innerW']}"
    )
    assert not report["clipped"], f"Clipped UI text at {label}: {report['clipped']}"


def run_phase5_ui_polish_checks(base_url: str, screenshot_dir: Path) -> None:
    from playwright.sync_api import sync_playwright

    screenshot_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            # ------------------------------------------------------------------
            # 1. Empty, Loading, Error recovery & Keyboard/Focus/Reduced-Motion
            # ------------------------------------------------------------------
            context = browser.new_context(
                viewport={"width": 1280, "height": 900},
                reduced_motion="reduce",
            )
            page = context.new_page()
            console_errors: list[str] = []
            allow_net_err = {"active": False}

            def on_console(msg) -> None:
                if msg.type != "error":
                    return
                if allow_net_err["active"] and ("ERR_FAILED" in msg.text or "500" in msg.text):
                    return
                console_errors.append(f"console.{msg.type}: {msg.text}")

            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            page.on("console", on_console)

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)

            # Register fresh worker profile to test authentic empty states
            page.get_by_label("Your Name", exact=False).fill("Kavita")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # Verify no duplicate status badge clutter when idle and no duplicate Sample heading tag
            stage_badge = page.get_by_test_id("workflow-stage-badge")
            assert "kg-sr-only" in (stage_badge.get_attribute("class") or ""), (
                "Steady idle workflow badge must not render a duplicate visible pill"
            )
            assert page.locator(".kg-sample-tag").count() == 0, "Duplicate .kg-sample-tag should be removed"
            disclosure = page.locator("details.kg-disclosure")
            assert disclosure.count() == 1 and disclosure.get_attribute("open") is None

            # Verify tap target height >= 48px on Speak CTA and primary controls
            speak_box = page.locator("button.kg-btn--speak").bounding_box()
            assert speak_box is not None and speak_box["height"] >= 48, f"Speak CTA too small: {speak_box}"

            # Keyboard-only Tab traversal -> skip link -> interactive focus ring visibility -> open disclosure via Enter
            page.keyboard.press("Tab")
            skip_info = page.evaluate(
                """() => {
                    const el = document.activeElement;
                    const s = el ? window.getComputedStyle(el) : null;
                    return {
                        cls: el ? el.className : '',
                        outlineStyle: s ? s.outlineStyle : '',
                        outlineW: s ? parseFloat(s.outlineWidth || '0') : 0,
                    };
                }"""
            )
            assert "kg-skip-link" in skip_info["cls"], f"First Tab must focus skip link, got {skip_info}"
            assert skip_info["outlineStyle"] != "none" and skip_info["outlineW"] >= 2

            # Verify reduced motion disables active pulse animation and slow transitions
            reduced_check = page.evaluate(
                """() => {
                    const btn = document.querySelector('button.kg-btn--speak');
                    const s = btn ? window.getComputedStyle(btn) : null;
                    return s ? s.transitionDuration : '';
                }"""
            )
            assert reduced_check in {"0s", "0.01ms", "0.00001s", "1e-05s"}, (
                f"Expected reduced-motion transition duration near 0, got {reduced_check}"
            )

            # Empty state on /work and /earnings
            page.get_by_role("link", name="Work").first.click()
            page.get_by_text("No work batches recorded yet").wait_for(state="visible", timeout=5000)
            page.get_by_role("link", name="Earnings").first.click()
            page.get_by_text("No batches recorded yet").wait_for(state="visible", timeout=5000)

            # Loading state + Server error + Retry recovery on /work and /earnings
            allow_net_err["active"] = True
            orders_calls = {"n": 0}

            def mock_orders_fail_once(route):
                orders_calls["n"] += 1
                if orders_calls["n"] == 1:
                    time.sleep(0.25)
                    route.fulfill(
                        status=500,
                        body='{"detail":"Simulated outage"}',
                        headers={"content-type": "application/json"},
                    )
                else:
                    route.continue_()

            page.route("**/api/orders*", mock_orders_fail_once)
            page.goto(f"{base_url}/work", wait_until="domcontentloaded")
            page.locator('[role="alert"], .kg-banner--danger, .kg-banner--caution').first.wait_for(
                state="visible", timeout=5000
            )
            page.get_by_role("button", name="Retry").first.click()
            page.get_by_text("No work batches recorded yet").wait_for(state="visible", timeout=5000)
            page.unroute("**/api/orders*")

            summary_calls = {"n": 0}

            def mock_summary_fail_once(route):
                summary_calls["n"] += 1
                if summary_calls["n"] == 1:
                    time.sleep(0.25)
                    route.fulfill(
                        status=500,
                        body='{"detail":"Summary error"}',
                        headers={"content-type": "application/json"},
                    )
                else:
                    route.continue_()

            page.route("**/api/summary*", mock_summary_fail_once)
            page.goto(f"{base_url}/earnings", wait_until="domcontentloaded")
            page.locator('[role="alert"], .kg-banner--danger, .kg-banner--caution').first.wait_for(
                state="visible", timeout=5000
            )
            page.get_by_role("button", name="Retry").first.click()
            page.get_by_text("No batches recorded yet").wait_for(state="visible", timeout=5000)
            page.unroute("**/api/summary*")
            allow_net_err["active"] = False

            # ------------------------------------------------------------------
            # 2. Seed Canonical 100 pairs @ Rs 18 -> 80/15/0/5 -> Rs 40 -> Rs 1,000 via real UI
            # ------------------------------------------------------------------
            page.get_by_role("link", name="Speak").first.click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
            manual_box = page.get_by_label("Type or paste what you want to record")

            for idx, utterance in enumerate([
                "New order 100 pairs stitching at 18 rupees per pair from Ramesh",
                "Delivered 100 pairs, 80 accepted, 15 returned for rework, 5 unaccounted, got 1000",
                "Spent 40 on thread",
            ]):
                manual_box.fill(utterance)
                page.get_by_role("button", name="Review Entry").click()
                page.locator(".kg-review-summary").wait_for(state="visible", timeout=5000)
                page.locator(".kg-review-summary input[type='checkbox']").first.check()
                page.locator(".kg-review-summary").get_by_role(
                    "button", name="Confirm & Save"
                ).click()
                saved_banner = page.locator(".kg-saved-banner")
                saved_banner.wait_for(state="visible", timeout=5000)
                if idx < 2:
                    saved_banner.get_by_role("button", name="Done").click()
                    saved_banner.wait_for(state="hidden", timeout=5000)

            # Verify Speak Home compact UI + screenshot
            page.get_by_text("₹440").first.wait_for(state="visible", timeout=5000)
            page.screenshot(path=str(screenshot_dir / "polish-speak-desktop.png"), full_page=True)

            # Expand disclosure via keyboard Enter and confirm samples remain usable
            summary_el = page.locator("details.kg-disclosure summary")
            summary_el.focus()
            page.keyboard.press("Enter")
            assert disclosure.get_attribute("open") is not None
            assert page.locator("details.kg-disclosure .kg-sample-btn").count() == 4

            # Verify /work plain-language labels, non-nested piece headers & canonical figures
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            assert page.locator(".kg-piece-card .kg-pill").count() == 0, (
                "Piece cards should use clean headers instead of redundant nested pills"
            )
            work_text = page.locator("main").inner_text()
            for expected in [
                "Sent back to fix — not earned pay until re-accepted",
                "Missing pieces — check with contractor",
                "From accepted pieces only",
                "Already paid to you",
                "Contractor still owes you",
                "₹1,440",
                "₹1,000",
                "₹440",
                "₹1,800",
            ]:
                assert expected in work_text, f"Missing expected copy/amount '{expected}' on /work"
            page.screenshot(path=str(screenshot_dir / "polish-work-desktop.png"), full_page=True)

            # Verify /earnings distinct zones + exact canonical math + hints
            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
            confirmed_text = page.locator(".kg-zone-confirmed").inner_text()
            costs_text = page.locator(".kg-zone-costs").inner_text()
            conditional_text = page.locator(".kg-zone-conditional").inner_text()
            for token in ["₹1,440", "₹1,000", "₹440", "From accepted pieces only", "Already paid to you", "Contractor still owes you"]:
                assert token in confirmed_text, f"Confirmed zone missing {token}: {confirmed_text}"
            for token in ["₹40", "₹1,400", "₹960", "Working hours not recorded"]:
                assert token in costs_text, f"Costs zone missing {token}: {costs_text}"
            for token in ["₹1,800", "₹270", "₹90"]:
                assert token in conditional_text, f"Conditional zone missing {token}: {conditional_text}"
            page.screenshot(path=str(screenshot_dir / "polish-earnings-desktop.png"), full_page=True)

            assert not console_errors, f"Unexpected browser console errors: {console_errors}"
            saved_state = context.storage_state()
            context.close()

            # ------------------------------------------------------------------
            # 3. 6-Language x Mobile/Desktop x 200%-Zoom Reflow & Clipping Audit
            # ------------------------------------------------------------------
            vp_configs = [
                (320, 640, "320px", False),
                (360, 740, "360px", True),
                (1280, 900, "1280px", False),
            ]
            locales_to_check = ["en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN"]
            routes_to_check = [("/", "button.kg-btn--speak"), ("/work", ".kg-piece-grid"), ("/earnings", ".kg-zone-confirmed"), ("/settings", "main h1")]

            for width, height, vp_tag, check_200_zoom in vp_configs:
                vp_ctx = browser.new_context(
                    viewport={"width": width, "height": height},
                    storage_state=saved_state,
                )
                vp_page = vp_ctx.new_page()

                for loc in locales_to_check:
                    for route_path, wait_sel in routes_to_check:
                        vp_page.goto(f"{base_url}{route_path}", wait_until="domcontentloaded")
                        vp_page.locator(wait_sel).wait_for(state="visible", timeout=5000)
                        vp_page.locator("header select").first.select_option(loc)
                        vp_page.wait_for_timeout(40)
                        _assert_no_overflow_or_clipping(vp_page, f"{vp_tag} {route_path} {loc}")

                # Save Tamil & Mobile 320px screenshots for visual inspection
                if vp_tag == "320px":
                    vp_page.goto(f"{base_url}/", wait_until="domcontentloaded")
                    vp_page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
                    vp_page.locator("header select").first.select_option("en-IN")
                    vp_page.wait_for_timeout(40)
                    vp_page.screenshot(path=str(screenshot_dir / "polish-speak-320px.png"), full_page=True)

                    vp_page.goto(f"{base_url}/work", wait_until="domcontentloaded")
                    vp_page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
                    vp_page.locator("header select").first.select_option("ta-IN")
                    vp_page.wait_for_timeout(40)
                    vp_page.screenshot(path=str(screenshot_dir / "polish-work-320px-tamil.png"), full_page=True)

                # Test 200% font scaling on narrow mobile across en/hi/ta/kn
                if check_200_zoom:
                    for zoom_loc in ["en-IN", "hi-IN", "ta-IN", "kn-IN"]:
                        for route_path, wait_sel in routes_to_check:
                            vp_page.goto(f"{base_url}{route_path}", wait_until="domcontentloaded")
                            vp_page.locator(wait_sel).wait_for(state="visible", timeout=5000)
                            vp_page.locator("header select").first.select_option(zoom_loc)
                            vp_page.evaluate("document.documentElement.style.fontSize = '200%'")
                            vp_page.wait_for_timeout(40)
                            _assert_no_overflow_or_clipping(vp_page, f"360px 200%-zoom {route_path} {zoom_loc}")

                vp_ctx.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="KaamGawah Phase 5 UI polish E2E audit.")
    parser.add_argument(
        "--screenshot-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "kaamgawah-e2e-screenshots" / "phase5-polish",
        help="Directory to write verification screenshots into.",
    )
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase5_polish.db"
        log_path = Path(tmp) / "uvicorn_phase5_polish.log"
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
                run_phase5_ui_polish_checks(base_url, args.screenshot_dir)
                print(f"PHASE5_UI_POLISH_E2E_PASSED screenshots={args.screenshot_dir}")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
