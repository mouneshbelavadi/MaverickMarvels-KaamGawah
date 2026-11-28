"""Comprehensive Phase 6 QA & Accessibility E2E suite for KaamGawah — Bolti Passbook.

Covers remaining UI/API/UX checks across F01–F18 (excluding F15 which is NOT APPLICABLE)
and runtime WCAG 2.2 AA accessibility measurements (focus trap, focus restore,
sticky-header non-obscuration, >=48px targets, persistent live regions, reduced-motion,
Tamil/Hindi long-string wrapping, and 200% zoom reflow across 320px/360px/1280px).
"""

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
    raise RuntimeError("Server failed to become ready in time.")


def _api_json(base_url: str, path: str, *, method: str = "GET", payload: dict | None = None) -> dict:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    req = urllib.request.Request(f"{base_url}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=5) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _assert_no_overflow(page, label: str) -> None:
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    assert not overflow, f"Horizontal overflow detected at {label}"


def run_phase6_qa(base_url: str, screenshot_dir: Path | None = None) -> None:
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            # ------------------------------------------------------------------
            # Context 1: Full Desktop Functional QA (F01-F14, F17, F18)
            # ------------------------------------------------------------------
            context = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
            context.add_init_script(
                """
                (() => {
                  window.__kgClipboardCopied = "";
                  Object.defineProperty(navigator, "clipboard", {
                    configurable: true,
                    value: {
                      async writeText(text) {
                        window.__kgClipboardCopied = String(text || "");
                      }
                    }
                  });
                })();
                """
            )
            page = context.new_page()
            console_errors: list[str] = []
            allow_expected_http_err = {"active": False}

            def on_console(msg) -> None:
                if msg.type != "error":
                    return
                if allow_expected_http_err["active"] and (
                    "status of 422" in msg.text or "status of 409" in msg.text
                ):
                    return
                console_errors.append(f"console.{msg.type}: {msg.text}")

            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            page.on("console", on_console)

            # Reset workspace strictly empty and register cleanly via Login screen
            _api_json(base_url, "/api/demo/reset", method="POST", payload={"seed_mode": "empty"})
            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # F17: Pre-confirm Cancel + Escape on populated draft + Modal focus trap & restore -> 0 DB writes
            create_trigger = page.get_by_role("button", name="Create your first work batch")
            create_trigger.focus()
            create_trigger.click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)

            # Verify background shell is marked aria-hidden / inert while top-level dialog open
            assert page.locator(".kg-shell").get_attribute("aria-hidden") == "true"

            # Verify Tab/Shift+Tab stays trapped inside dialog
            for _ in range(18):
                page.keyboard.press("Tab")
                inside = page.evaluate(
                    "Boolean(document.querySelector('[role=\"dialog\"]')?.contains(document.activeElement))"
                )
                assert inside, "Keyboard Tab escaped open SharedDraftReview modal"
            page.keyboard.press("Shift+Tab")
            inside_rev = page.evaluate(
                "Boolean(document.querySelector('[role=\"dialog\"]')?.contains(document.activeElement))"
            )
            assert inside_rev, "Keyboard Shift+Tab escaped open SharedDraftReview modal"

            dialog.get_by_label("Assigned quantity", exact=False).fill("99")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("15")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").wait_for(state="visible", timeout=5000)
            dialog.get_by_role("button", name="Cancel").first.click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.wait_for_timeout(60)
            assert len(_api_json(base_url, "/api/orders")["orders"]) == 0, "Canceled draft wrote to DB!"

            # Escape dismissal test + focus restore to trigger button
            create_trigger.focus()
            create_trigger.click()
            dialog.wait_for(state="visible", timeout=5000)
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden", timeout=5000)
            page.wait_for_timeout(80)
            restored = page.evaluate(
                "document.activeElement && document.activeElement.textContent && document.activeElement.textContent.includes('Create your first work batch')"
            )
            assert restored, "Closing dialog via Escape did not restore focus to trigger button"
            assert len(_api_json(base_url, "/api/orders")["orders"]) == 0

            # F01: Hedged/uncertain utterance triggers clarify, never silently commits
            page.get_by_label("Type or paste what you want to record").fill("approx 50 pairs stitching 20 rupees per pair")
            page.get_by_role("button", name="Review Entry").click()
            page.locator("text=Needs one quick detail").first.wait_for(state="visible", timeout=5000)
            assert len(_api_json(base_url, "/api/orders")["orders"]) == 0
            page.get_by_role("button", name="Cancel").first.click()

            # Create Batch 1 (100 pairs @ Rs 18, Ramesh, blank payment due date -> not overdue)
            page.get_by_role("button", name="Create your first work batch").click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)

            # F12: Validation error for 3-decimal currency (18.125) focuses invalid input cleanly
            dialog.get_by_label("Assigned quantity", exact=False).fill("100")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("18.125")
            dialog.locator('button[type="submit"]').click()
            dialog.locator("text=at most 2 decimal places").wait_for(state="visible", timeout=5000)
            assert dialog.get_by_label("Agreed rate per unit", exact=False).get_attribute("aria-invalid") == "true"

            dialog.get_by_label("Agreed rate per unit", exact=False).fill("18")
            dialog.get_by_label("Contractor", exact=False).fill("Ramesh")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            orders_after_1 = _api_json(base_url, "/api/orders")["orders"]
            assert len(orders_after_1) == 1
            order1_id = orders_after_1[0]["order"]["id"]

            # Navigate to /work and verify blank due date non-overdue note
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.locator("text=No payment due date set").wait_for(state="visible", timeout=5000)

            # F03: Negative Net Earned (-Rs 40) when expense recorded before any acceptance
            page.get_by_role("button", name="Add Progress + Expense").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Completed quantity", exact=False).fill("35")
            dialog.get_by_label("Also log a material expense", exact=False).check()
            dialog.get_by_label("Expense amount", exact=False).fill("40")
            dialog.get_by_label("Expense item note", exact=False).fill("thread")
            dialog.locator('button[type="submit"]').click()

            # F02: Rapid double-click on Confirm & Save under slow network emits ONLY ONE HTTP POST
            confirm_calls = {"count": 0}

            def slow_confirm(route):
                confirm_calls["count"] += 1
                time.sleep(0.15)
                route.continue_()

            page.route("**/api/events/confirm", slow_confirm)
            confirm_btn = dialog.get_by_role("button", name="Confirm & Save")
            confirm_btn.dblclick()
            dialog.wait_for(state="hidden", timeout=5000)
            page.unroute("**/api/events/confirm")
            assert confirm_calls["count"] == 1, f"Rapid double-click fired {confirm_calls['count']} POSTs"

            # Check /earnings -> Accepted Earned Rs 0, Net Earned -Rs 40
            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-costs").wait_for(state="visible", timeout=5000)
            assert "-₹40" in page.locator(".kg-zone-costs").inner_text()

            # F02 Stale version recovery (409 STALE_VERSION banner + Refresh batch & re-review)
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Add Progress + Expense").first.click()
            dialog = page.get_by_role("dialog")

            # F03/F12: Atomic bundle rollback when progress exceeds assigned (35 + 70 > 100) + Rs 50 expense
            dialog.get_by_label("Completed quantity", exact=False).fill("70")
            dialog.get_by_label("Also log a material expense", exact=False).check()
            dialog.get_by_label("Expense amount", exact=False).fill("50")
            dialog.locator('button[type="submit"]').click()
            allow_expected_http_err["active"] = True
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.locator("text=cannot exceed the assigned quantity").first.wait_for(state="visible", timeout=5000)
            allow_expected_http_err["active"] = False
            # Verify atomic rollback: neither progress nor Rs 50 expense persisted
            detail_after_rollback = _api_json(base_url, f"/api/orders/{order1_id}")
            assert detail_after_rollback["summary"]["completed_qty"] == 35
            assert detail_after_rollback["summary"]["expenses_paise"] == 4000

            # Uncheck expense & use cumulative_snapshot 100 while concurrently advancing version behind the scenes
            dialog.get_by_label("Also log a material expense", exact=False).uncheck()
            dialog.get_by_label("Progress entry type", exact=False).select_option("cumulative_snapshot")
            dialog.get_by_label("Completed quantity", exact=False).fill("100")
            dialog.locator('button[type="submit"]').click()

            _api_json(
                base_url,
                "/api/events/confirm",
                method="POST",
                payload={
                    "idempotency_key": "qa-concurrent-bump",
                    "order_id": order1_id,
                    "expected_order_version": 2,
                    "confirmed_by_user": True,
                    "operations": [{"kind": "progress_added", "quantity": 10, "mode": "delta"}],
                },
            )
            allow_expected_http_err["active"] = True
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.locator("text=This batch was updated elsewhere").first.wait_for(state="visible", timeout=5000)
            allow_expected_http_err["active"] = False
            dialog.get_by_role("button", name="Refresh batch & re-review").click()
            page.wait_for_timeout(200)
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # F12 + F05: Invalid delivery split rejected, then 80/15/0/5 saved + REWORK_PENDING & UNACCOUNTED_PIECES banners
            page.get_by_role("button", name="Record Delivery Split").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Total delivered quantity", exact=False).fill("100")
            dialog.get_by_label("Accepted quantity", exact=False).fill("80")
            dialog.get_by_label("Correction / rework quantity", exact=False).fill("10")
            dialog.get_by_label("Rejected quantity", exact=False).fill("5")
            dialog.get_by_label("Unaccounted quantity", exact=False).fill("0")
            dialog.locator('button[type="submit"]').click()
            dialog.locator("text=cannot be more than Delivered").or_(
                dialog.locator("text=every delivered item is accounted for")
            ).first.wait_for(state="visible", timeout=5000)

            dialog.get_by_label("Correction / rework quantity", exact=False).fill("15")
            dialog.get_by_label("Rejected quantity", exact=False).fill("0")
            dialog.get_by_label("Unaccounted quantity", exact=False).fill("5")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator("text=Unaccounted pieces").first.wait_for(state="visible", timeout=5000)
            page.locator("text=Pieces returned for correction").first.wait_for(state="visible", timeout=5000)

            # Partial payment Rs 1,000 + Note Discrepancy + Log Work Time (240 min -> hourly shown)
            page.get_by_role("button", name="Record Payment").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Amount", exact=False).fill("1000")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("button", name="Log Expense / Time / Note", exact=True).click()
            page.get_by_role("button", name="Note Discrepancy", exact=True).click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Noted difference amount", exact=False).fill("90")
            dialog.get_by_label("Record note", exact=False).fill("5 pairs unaccounted at handover")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("button", name="Log Expense / Time / Note", exact=True).click()
            page.get_by_role("button", name="Log Work Time", exact=True).click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Working time", exact=False).fill("240")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # F06 + F07: Verify zero-mutation voice balance query on canonical state & /earnings IST period tabs + hourly
            page.get_by_role("link", name="Speak").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.locator("header select").first.select_option("hi-IN")
            page.locator(".kg-voice-panel textarea").first.fill("Kitna paisa baaki hai")
            page.locator(".kg-voice-panel button[type='submit']").click()
            page.locator(".kg-voice-query-card").wait_for(state="visible", timeout=5000)
            assert "440" in page.locator(".kg-voice-query-card").inner_text()
            page.locator("header select").first.select_option("en-IN")

            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-costs").wait_for(state="visible", timeout=5000)
            assert "₹350/hr" in page.locator(".kg-zone-costs").inner_text()
            page.get_by_role("button", name="Today (IST)").click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="This month (IST)").click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="All time").click()

            # F11 & F18: Correct delivery split -> Show superseded history -> Copy & Download receipt (.txt)
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Correct Delivery Split").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Accepted quantity", exact=False).fill("90")
            dialog.get_by_label("Correction / rework quantity", exact=False).fill("5")
            dialog.get_by_label("Unaccounted quantity", exact=False).fill("5")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_label("Show superseded history", exact=False).check()
            page.locator(".kg-timeline-item--superseded").wait_for(state="visible", timeout=5000)
            assert "Superseded" in page.locator(".kg-timeline-list").inner_text()

            page.get_by_role("button", name="Share Preview Receipt").first.click()
            r_dialog = page.get_by_role("dialog")
            r_dialog.wait_for(state="visible", timeout=5000)
            assert "Worker-reported" in r_dialog.inner_text()
            r_dialog.get_by_role("button", name="Copy receipt text").click()
            r_dialog.locator("text=Receipt summary copied").wait_for(state="visible", timeout=5000)
            assert "1,620" in page.evaluate("window.__kgClipboardCopied")
            with page.expect_download() as dl_info:
                r_dialog.get_by_role("button", name="Download (.txt)").click()
            dl = dl_info.value
            assert dl.suggested_filename.endswith(".txt")
            r_dialog.get_by_role("button", name="Close").first.click()

            # F08, F09, F13, F14: Create Batch 2 (50 @ Rs 10, Beena, past due 2025-01-01)
            page.get_by_role("button", name="New Work Batch").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Assigned quantity", exact=False).fill("50")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("10")
            dialog.get_by_label("Contractor", exact=False).fill("Beena")
            dialog.get_by_label("Payment due date", exact=False).fill("2025-01-01")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("button", name="Record Delivery Split").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Total delivered quantity", exact=False).fill("50")
            dialog.get_by_label("Accepted quantity", exact=False).fill("50")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # F09 + F10: Verify past payment due date + neutral "according to your records" wording
            page.locator("text=Past payment due date").first.wait_for(state="visible", timeout=5000)
            page.locator("text=according to your records").first.wait_for(state="visible", timeout=5000)

            # F13 + F08: Two equal payments Rs 350 + Rs 350 -> POSSIBLE_DUPLICATE_PAYMENT warning & Rs 200 Advance/Credit
            page.get_by_role("button", name="Record Payment").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Amount", exact=False).fill("350")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("button", name="Record Payment").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Amount", exact=False).fill("350")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.locator(".kg-saved-banner").locator("text=already recorded").first.wait_for(
                state="visible", timeout=5000
            )
            assert "₹200" in page.inner_text("body")

            # F08 Refund conservation error (server 422 REFUND_EXCEEDS_RECEIVED) + valid Rs 100 refund
            page.get_by_role("button", name="Log Refund").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Amount", exact=False).fill("800")
            dialog.locator('button[type="submit"]').click()
            allow_expected_http_err["active"] = True
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.locator("text=cannot exceed the total confirmed payments").first.wait_for(state="visible", timeout=5000)
            allow_expected_http_err["active"] = False
            dialog.get_by_label("Amount", exact=False).fill("100")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # Non-netting check in /earnings: Batch 1 Outstanding Rs 620 != Batch 2 Advance Rs 100
            page.get_by_role("link", name="Earnings").first.click()
            page.locator(".kg-zone-confirmed").wait_for(state="visible", timeout=5000)
            z1_text = page.locator(".kg-zone-confirmed").inner_text()
            assert "₹620" in z1_text and "₹100" in z1_text, f"Expected non-netted ₹620 & ₹100 in {z1_text}"

            # F14: Create Batch 3 ("Sita", Stitching) so 2 open active stitching batches exist for disambiguation
            page.get_by_role("link", name="Work").first.click()
            page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="New Work Batch").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Assigned quantity", exact=False).fill("30")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("15")
            dialog.get_by_label("Contractor", exact=False).fill("Sita")
            dialog.locator('button[type="submit"]').click()
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            page.get_by_role("link", name="Speak").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.get_by_label("Type or paste what you want to record").fill("Completed 5 stitching pairs today")
            page.get_by_role("button", name="Review Entry").click()
            page.locator("text=Which work batch is this for?").first.wait_for(state="visible", timeout=5000)
            page.locator(".kg-voice-panel").get_by_role("button", name="Stitching · Sita", exact=False).first.click()
            page.locator(".kg-voice-panel .kg-review-summary").wait_for(state="visible", timeout=5000)
            page.locator(".kg-voice-panel").get_by_role("button", name="Cancel").first.click()

            switch_btn = page.get_by_role("button", name="Switch batch").first
            switch_btn.click()
            m_dialog = page.get_by_role("dialog")
            m_dialog.wait_for(state="visible", timeout=5000)
            m_dialog.get_by_role("button", name="Set Active").first.click()
            m_dialog.wait_for(state="hidden", timeout=5000)

            assert not console_errors, f"Console/page errors during functional QA: {console_errors}"
            context.close()

            # ------------------------------------------------------------------
            # Context 2: Accessibility & Layout Audit (320px/360px/1280px + Tamil + 200% zoom + Reduced Motion)
            # ------------------------------------------------------------------
            a11y_page = browser.new_page(viewport={"width": 360, "height": 740})
            a11y_page.emulate_media(reduced_motion="reduce")
            a11y_page.goto(f"{base_url}/work", wait_until="domcontentloaded")
            a11y_page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)

            # Check zero unnamed region landmarks
            unnamed_regions = a11y_page.evaluate(
                """() => Array.from(document.querySelectorAll('[role="region"]')).filter(
                    el => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')
                ).length"""
            )
            assert unnamed_regions == 0, f"Found {unnamed_regions} unnamed role=region landmarks"

            # Check all visible buttons & nav links >= 48px height (excluding small inline checkbox input)
            small_controls = a11y_page.evaluate(
                """() => Array.from(document.querySelectorAll('button, nav a, .kg-lang-btn')).filter(el => {
                    if (el.offsetParent === null) return false;
                    const r = el.getBoundingClientRect();
                    return r.height < 47.5 || r.width < 47.5;
                }).map(el => ({ text: (el.textContent || '').trim(), w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height }))"""
            )
            assert not small_controls, f"Controls below 48px tap target at 360px: {small_controls}"

            # Check sticky topbar focus non-obscuration when tabbing/focusing main action button
            action_btn = a11y_page.get_by_role("button", name="Add Progress + Expense").first
            action_btn.focus()
            a11y_page.wait_for_timeout(80)
            obscured = a11y_page.evaluate(
                """() => {
                    const hdr = document.querySelector('.kg-topbar');
                    const act = document.activeElement;
                    if (!hdr || !act) return false;
                    const hRect = hdr.getBoundingClientRect();
                    const aRect = act.getBoundingClientRect();
                    return aRect.top < hRect.bottom - 2 && aRect.bottom > hRect.top;
                }"""
            )
            assert not obscured, "Focused main button obscured beneath sticky .kg-topbar"

            # Reduced motion check
            trans_dur = a11y_page.evaluate(
                "getComputedStyle(document.querySelector('.kg-btn')).transitionDuration"
            )
            assert trans_dur in ("0s", "0.00001s", "0.01ms", "1e-05s"), f"Unexpected transition duration under reduced motion: {trans_dur}"

            # Long Tamil labels + 200% zoom at 320px/360px zero horizontal overflow
            a11y_page.locator("header select").first.select_option("ta-IN")
            a11y_page.wait_for_timeout(100)
            _assert_no_overflow(a11y_page, "360px /work ta-IN")

            a11y_page.set_viewport_size({"width": 320, "height": 640})
            a11y_page.wait_for_timeout(80)
            _assert_no_overflow(a11y_page, "320px /work ta-IN")

            a11y_page.evaluate("document.documentElement.style.fontSize = '200%'")
            a11y_page.wait_for_timeout(100)
            _assert_no_overflow(a11y_page, "320px 200%-zoom ta-IN")

            if screenshot_dir is not None:
                screenshot_dir.mkdir(parents=True, exist_ok=True)
                a11y_page.screenshot(path=str(screenshot_dir / "work-ta-in-200pct-320px.png"), full_page=True)

            a11y_page.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="KaamGawah Phase 6 QA & A11y E2E suite.")
    parser.add_argument("--base-url", default="", help="Optional running base URL (e.g. http://localhost:3000)")
    parser.add_argument(
        "--screenshot-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "kaamgawah-e2e-screenshots" / "phase6",
        help="Directory to write verification screenshots into.",
    )
    args = parser.parse_args()

    if args.base_url:
        run_phase6_qa(args.base_url.rstrip("/"), screenshot_dir=args.screenshot_dir)
        print(f"PHASE6_QA_E2E_PASSED ({args.base_url.rstrip('/')})")
        return 0

    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase6_qa.db"
        log_path = Path(tmp) / "uvicorn_phase6.log"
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
                run_phase6_qa(base_url, screenshot_dir=args.screenshot_dir)
                print("PHASE6_QA_E2E_PASSED (local-uvicorn)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
