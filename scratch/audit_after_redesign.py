"""Capture comprehensive post-redesign screenshots and layout metrics across desktop, tablet, mobile, 320px, 200% zoom, and Tamil/Hindi scripts."""

from __future__ import annotations

import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "scratch" / "after-screenshots"


def wait_health(base_url: str) -> None:
    for _ in range(50):
        try:
            with urllib.request.urlopen(f"{base_url}/api/health", timeout=3) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("Uvicorn server failed to start.")


def check_layout(page, label: str) -> dict[str, object]:
    metrics = page.evaluate(
        """() => {
            const doc = document.documentElement;
            const bodyStyle = getComputedStyle(document.body);
            const h1 = document.querySelector('h1');
            const h1Style = h1 ? getComputedStyle(h1) : null;
            return {
                overflowX: doc.scrollWidth > window.innerWidth,
                scrollWidth: doc.scrollWidth,
                innerWidth: window.innerWidth,
                bodyFont: bodyStyle.fontFamily,
                bodySize: bodyStyle.fontSize,
                h1Font: h1Style ? h1Style.fontFamily : null,
                h1Size: h1Style ? h1Style.fontSize : null,
                fontsLoaded: document.fonts ? document.fonts.size : 0,
            };
        }"""
    )
    print(f"[{label}] {metrics}")
    assert not metrics["overflowX"], f"Horizontal overflow on {label}: {metrics}"
    return metrics


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(Path(tmp) / "audit_after.db")
        env["PYTHONPATH"] = str(ROOT / "backend")

        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", 0))
            port = int(s.getsockname()[1])
        base_url = f"http://127.0.0.1:{port}"
        proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(port)],
            cwd=str(ROOT / "backend"),
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            wait_health(base_url)
            with sync_playwright() as p:
                browser = p.chromium.launch()
                try:
                    # 1. Desktop 1440 Login + sample flow
                    page = browser.new_page(viewport={"width": 1440, "height": 900})
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    page.locator("h1").wait_for(state="visible", timeout=5000)
                    check_layout(page, "after-desktop-1440-login")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-login.png"), full_page=True)

                    # Mobile 390 Login
                    m_login = browser.new_page(viewport={"width": 390, "height": 844})
                    m_login.goto(f"{base_url}/", wait_until="networkidle")
                    m_login.locator("h1").wait_for(state="visible", timeout=5000)
                    check_layout(m_login, "after-mobile-390-login")
                    m_login.screenshot(path=str(OUT_DIR / "after-mobile-390-login.png"), full_page=True)
                    m_login.close()

                    # Enter Sample Account (Lakshmi) on desktop
                    page.get_by_role("button", name="Try Sample Account (Lakshmi)").click()
                    page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
                    page.wait_for_timeout(300)
                    check_layout(page, "after-desktop-1440-speak")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-speak.png"), full_page=True)

                    # Desktop Work Master-Detail
                    page.goto(f"{base_url}/work", wait_until="networkidle")
                    page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
                    check_layout(page, "after-desktop-1440-work")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-work.png"), full_page=True)

                    # Desktop Earnings
                    page.goto(f"{base_url}/earnings", wait_until="networkidle")
                    page.locator(".kg-equation-strip").wait_for(state="visible", timeout=5000)
                    check_layout(page, "after-desktop-1440-earnings")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-earnings.png"), full_page=True)

                    # Desktop Settings
                    page.goto(f"{base_url}/settings", wait_until="networkidle")
                    page.locator("h1").wait_for(state="visible", timeout=5000)
                    logout_count = page.get_by_role("button", name="Log Out").count()
                    signout_count = page.get_by_role("button", name="Sign Out").count()
                    print(f"[after-desktop-1440-settings] Log Out buttons={logout_count}, Sign Out buttons={signout_count}")
                    check_layout(page, "after-desktop-1440-settings")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-settings.png"), full_page=True)

                    # Desktop Hindi 200% text zoom
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    page.locator("header select").first.select_option("hi-IN")
                    page.wait_for_timeout(200)
                    page.evaluate("document.documentElement.style.fontSize = '200%'")
                    page.wait_for_timeout(150)
                    check_layout(page, "after-desktop-1440-speak-hi-zoom200")
                    page.screenshot(path=str(OUT_DIR / "after-desktop-1440-speak-hi-zoom200.png"), full_page=True)
                    page.close()

                    # Tablet 768 Speak
                    t_page = browser.new_page(viewport={"width": 768, "height": 1024})
                    t_page.goto(f"{base_url}/", wait_until="networkidle")
                    t_page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
                    check_layout(t_page, "after-tablet-768-speak")
                    t_page.screenshot(path=str(OUT_DIR / "after-tablet-768-speak.png"), full_page=True)
                    t_page.close()

                    # Mobile 390 Speak & Work Detail
                    m_page = browser.new_page(viewport={"width": 390, "height": 844})
                    m_page.goto(f"{base_url}/", wait_until="networkidle")
                    m_page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
                    check_layout(m_page, "after-mobile-390-speak")
                    m_page.screenshot(path=str(OUT_DIR / "after-mobile-390-speak.png"), full_page=True)

                    m_page.goto(f"{base_url}/work", wait_until="networkidle")
                    m_page.locator("a[href^='/work/']").first.click()
                    m_page.locator(".kg-detail-transition-bar button").wait_for(state="visible", timeout=5000)
                    m_page.locator(".kg-piece-grid").wait_for(state="visible", timeout=5000)
                    check_layout(m_page, "after-mobile-390-work-detail")
                    m_page.screenshot(path=str(OUT_DIR / "after-mobile-390-work-detail.png"), full_page=True)
                    m_page.close()

                    # Mobile 320px Tamil reflow
                    m320 = browser.new_page(viewport={"width": 320, "height": 640})
                    m320.goto(f"{base_url}/", wait_until="networkidle")
                    m320.locator("header select").first.select_option("ta-IN")
                    m320.wait_for_timeout(200)
                    check_layout(m320, "after-mobile-320-speak-ta")
                    m320.screenshot(path=str(OUT_DIR / "after-mobile-320-speak-ta.png"), full_page=True)
                    m320.close()
                finally:
                    browser.close()
        finally:
            proc.terminate()
            proc.wait(timeout=10)
    print("AFTER_AUDIT_CAPTURE_OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
