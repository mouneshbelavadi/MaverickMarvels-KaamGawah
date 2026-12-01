"""End-to-end HTTP and Playwright Chromium smoke verification for KaamGawah."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path


def _http_json(url: str, *, method: str = "GET") -> tuple[int, dict[str, object], dict[str, str]]:
    req = urllib.request.Request(url, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, json.loads(resp.read().decode("utf-8")), headers
    except urllib.error.HTTPError as exc:
        headers = {k.lower(): v for k, v in exc.headers.items()}
        body = exc.read().decode("utf-8")
        return exc.code, json.loads(body), headers


def verify_http_contracts(base_url: str) -> None:
    """Verify health, capabilities, API 404 isolation, and strict asset 404s."""
    status, health, headers = _http_json(f"{base_url}/api/health")
    assert status == 200, f"/api/health expected 200, got {status}"
    assert health.get("status") == "ok"
    assert health.get("database") == "ready"
    assert int(health.get("schema_version", 0)) >= 1
    assert health.get("demo_mode") is True
    assert "x-request-id" in headers

    status, caps, _ = _http_json(f"{base_url}/api/capabilities")
    assert status == 200, f"/api/capabilities expected 200, got {status}"
    assert caps.get("keyless_mode") is True
    assert caps.get("speech_provider") == "browser"
    assert caps.get("upload_stt_configured") is False
    assert caps.get("llm_parser_configured") is False

    status, err_api, _ = _http_json(f"{base_url}/api/nonexistent-route")
    assert status == 404, f"Unknown API route expected 404, got {status}"
    assert isinstance(err_api.get("error"), dict)
    assert err_api["error"].get("code") == "API_ROUTE_NOT_FOUND"  # type: ignore[index]

    status, err_asset, _ = _http_json(f"{base_url}/assets/nonexistent-smoke.js")
    assert status == 404, f"Missing asset expected 404, got {status}"
    assert isinstance(err_asset.get("error"), dict)
    assert err_asset["error"].get("code") == "NOT_FOUND"  # type: ignore[index]


def verify_browser_ui(base_url: str, screenshot_dir: Path | None = None) -> None:
    """Verify rendered DOM, SPA deep routes, locale switch, and 320px-1280px reflow."""
    from playwright.sync_api import sync_playwright

    viewports = [
        (320, 640, "mobile-320"),
        (360, 740, "mobile-360"),
        (390, 844, "mobile-390"),
        (1280, 800, "desktop-1280"),
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for width, height, label in viewports:
                page = browser.new_page(viewport={"width": width, "height": height})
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
                assert "KaamGawah" in page.title(), f"Unexpected title: {page.title()}"

                # Test 6-language switcher cleanly across Login (buttons) and signed-in views (header dropdown)
                locale_checks = [
                    ("हिन्दी", "hi-IN"),
                    ("தமிழ்", "ta-IN"),
                    ("తెలుగు", "te-IN"),
                    ("ಕನ್ನಡ", "kn-IN"),
                    ("മലയാളം", "ml-IN"),
                    ("English", "en-IN"),
                ]
                is_signed_in = page.locator("button.kg-btn--speak").count() > 0
                for btn_label, expected_lang in locale_checks:
                    if is_signed_in:
                        page.locator("header select").first.select_option(expected_lang)
                    else:
                        page.get_by_role("button", name=btn_label, exact=True).first.click()
                    actual_lang = page.evaluate("document.documentElement.lang")
                    assert actual_lang == expected_lang, f"Expected {expected_lang}, got {actual_lang}"
                    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
                    assert not overflow, f"Horizontal overflow on {label} ({expected_lang})"

                # Sign in cleanly if on LoginScreen (persisted SQLite active profile stays signed in across viewports)
                if page.locator("button.kg-btn--speak").count() == 0:
                    login_text = page.locator("main").inner_text()
                    assert "What work do you usually do" not in login_text, "Removed work/rate card must not appear on Login"
                    if screenshot_dir is not None:
                        screenshot_dir.mkdir(parents=True, exist_ok=True)
                        page.screenshot(path=str(screenshot_dir / f"{label}-login.png"), full_page=True)
                    if page.get_by_role("button", name="Lakshmi").count() > 0:
                        page.get_by_role("button", name="Lakshmi").first.click()
                    else:
                        page.get_by_label("Your Name", exact=False).fill("Lakshmi")
                        page.get_by_label("Phone Number", exact=False).fill("8123007634")
                        page.get_by_label("4-Digit PIN", exact=False).fill("1234")
                        page.get_by_role("button", name="Start My Passbook").click()
                    page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

                # Verify deep SPA routes & simplified Settings without technical diagnostics
                for spa_path in ["/work", "/work/ord_demo", "/earnings", "/settings"]:
                    page.goto(f"{base_url}{spa_path}", wait_until="domcontentloaded")
                    page.locator("h1").wait_for(state="visible", timeout=5000)
                    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
                    assert not overflow, f"Horizontal overflow on {label} {spa_path}"

                settings_text = page.locator("main").inner_text()
                assert "Server Diagnostics" not in settings_text, "Technical diagnostics should not appear in simplified Settings"
                assert "Active Language Coverage" not in settings_text, "Language disclaimer should not appear in simplified Settings"
                assert "Your Profile" in settings_text
                assert "Not configured (key not set)" in settings_text, "Settings should display keyless provider status"

                # Verify global Log Out button is visible right in the header & signs out cleanly
                if label == "desktop-1280":
                    page.get_by_role("button", name="Log Out").first.click()
                    page.get_by_role("button", name="Try Sample Account (Lakshmi)").wait_for(state="visible", timeout=5000)
                    if screenshot_dir is not None:
                        screenshot_dir.mkdir(parents=True, exist_ok=True)
                        page.screenshot(path=str(screenshot_dir / "desktop-1280-login.png"), full_page=True)
                    if page.get_by_role("button", name="Lakshmi").count() > 0:
                        page.get_by_role("button", name="Lakshmi").first.click()
                        page.wait_for_timeout(120)
                        quick_pin = page.locator("input[name='kg_quick_pin_unlock']")
                        if quick_pin.count() > 0 and quick_pin.first.is_visible():
                            quick_pin.first.fill("1234")
                            quick_pin.first.locator("..").get_by_role("button", name="Sign In").click()
                    else:
                        page.get_by_label("Your Name", exact=False).fill("Lakshmi")
                        page.get_by_role("button", name="Start My Passbook").click()
                    page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

                # Verify minimum 48px tap targets on visible nav links
                nav_heights = page.evaluate(
                    """() => Array.from(document.querySelectorAll('nav a'))
                        .filter(el => el.offsetParent !== null)
                        .map(el => el.getBoundingClientRect().height)"""
                )
                assert nav_heights and min(nav_heights) >= 48, f"Tap target < 48px on {label}: {nav_heights}"

                if screenshot_dir is not None:
                    screenshot_dir.mkdir(parents=True, exist_ok=True)
                    page.goto(f"{base_url}/", wait_until="domcontentloaded")
                    page.locator("h1").wait_for(state="visible", timeout=5000)
                    page.screenshot(path=str(screenshot_dir / f"{label}-home.png"), full_page=True)
                    page.goto(f"{base_url}/settings", wait_until="domcontentloaded")
                    page.locator("h1").wait_for(state="visible", timeout=5000)
                    page.screenshot(path=str(screenshot_dir / f"{label}-settings.png"), full_page=True)

                assert not errors, f"Browser console/page errors on {label}: {errors}"
                page.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Run KaamGawah HTTP + Playwright smoke checks.")
    parser.add_argument("--base-url", default="", help="Check an already running server URL (e.g. http://localhost:3000)")
    parser.add_argument("--http-only", action="store_true", help="Skip Playwright browser UI checks")
    parser.add_argument("--screenshot-dir", default="", help="Optional folder for viewport PNGs")
    args = parser.parse_args()

    screenshot_dir = Path(args.screenshot_dir) if args.screenshot_dir else None

    if args.base_url:
        base_url = args.base_url.rstrip("/")
        verify_http_contracts(base_url)
        if not args.http_only:
            verify_browser_ui(base_url, screenshot_dir=screenshot_dir)
        print(f"SMOKE_E2E_PASSED ({base_url})")
        return 0

    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "smoke.db"
        log_path = Path(tmp) / "uvicorn.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8766"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8766"
                for _ in range(40):
                    try:
                        status, _, _ = _http_json(f"{base_url}/api/health")
                        if status == 200:
                            break
                    except Exception:
                        time.sleep(0.25)
                else:
                    raise RuntimeError("Local Uvicorn smoke server did not become ready")

                verify_http_contracts(base_url)
                if not args.http_only:
                    verify_browser_ui(base_url, screenshot_dir=screenshot_dir)
                print("SMOKE_E2E_PASSED (local-uvicorn)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
