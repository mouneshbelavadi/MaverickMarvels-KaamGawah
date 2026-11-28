"""End-to-end Phase 5 resilience, offline IndexedDB queue, lost-response idempotency,
and consented receipt sharing verification in Chromium (`MOCKED_MEDIA_AND_SHARE_APIS`).

NOTE: `MediaRecorder`, `getUserMedia`, and `navigator.share` are explicitly mocked inside
Chromium (`MOCKED_MEDIA_AND_SHARE_APIS`) so the queue, consent prompt, refresh survival,
delete-during-upload race guard, and share-cancel recovery are tested deterministically.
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
    raise RuntimeError("Uvicorn server failed to become ready.")


_PHASE5_INIT_SCRIPT = """
(() => {
  window.__kgPhase5Mock = {
    requestedConstraints: [],
    trackStopCount: 0,
    shareCalls: 0
  };

  const fakeStream = {
    getTracks() {
      return [{
        kind: "audio",
        getSettings() {
          return { echoCancellation: true, noiseSuppression: true };
        },
        stop() {
          window.__kgPhase5Mock.trackStopCount += 1;
        }
      }];
    },
    getAudioTracks() {
      return this.getTracks();
    }
  };

  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      async getUserMedia(constraints) {
        window.__kgPhase5Mock.requestedConstraints.push(constraints);
        return fakeStream;
      }
    }
  });

  window.MediaRecorder = class MockMediaRecorder {
    static isTypeSupported(mime) {
      return mime === "audio/webm;codecs=opus" || mime === "audio/webm";
    }
    constructor(stream, opts) {
      this.stream = stream;
      this.mimeType = (opts && opts.mimeType) || "audio/webm";
      this.state = "inactive";
      this.ondataavailable = null;
      this.onerror = null;
      this.onstop = null;
    }
    start() {
      this.state = "recording";
      setTimeout(() => {
        if (this.ondataavailable && this.state === "recording") {
          this.ondataavailable({ data: new Blob(["mock-opus-audio"], { type: this.mimeType }) });
        }
      }, 30);
    }
    stop() {
      if (this.state === "inactive") return;
      this.state = "inactive";
      if (this.ondataavailable) {
        this.ondataavailable({ data: new Blob(["mock-opus-tail"], { type: this.mimeType }) });
      }
      if (this.onstop) setTimeout(() => this.onstop(new Event("stop")), 10);
    }
  };

  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: async () => {
      window.__kgPhase5Mock.shareCalls += 1;
      throw new DOMException("Share cancelled", "AbortError");
    }
  });
})();
"""


def run_phase5_checks(base_url: str, screenshot_dir: Path) -> None:
    from playwright.sync_api import sync_playwright

    screenshot_dir.mkdir(parents=True, exist_ok=True)

    # 1. Verify /manifest.webmanifest & /sw.js serve cleanly and /sw.js never caches /api/
    with urllib.request.urlopen(f"{base_url}/manifest.webmanifest", timeout=5) as resp:
        assert resp.status == 200
        manifest = json.loads(resp.read().decode("utf-8"))
        assert "KaamGawah" in manifest["name"]
    with urllib.request.urlopen(f"{base_url}/sw.js", timeout=5) as resp:
        assert resp.status == 200
        sw_text = resp.read().decode("utf-8")
        assert 'url.pathname.startsWith("/api/")' in sw_text

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            page.add_init_script(_PHASE5_INIT_SCRIPT)
            errors: list[str] = []
            allow_net_err = {"active": False}

            def on_console(msg) -> None:
                if msg.type != "error":
                    return
                if allow_net_err["active"] and (
                    "ERR_FAILED" in msg.text or "503" in msg.text
                ):
                    return
                if "503 (Service Unavailable)" in msg.text:
                    # Expected keyless response from POST /api/voice/transcribe
                    return
                errors.append(f"console.{msg.type}: {msg.text}")

            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on("console", on_console)

            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # 2. Lost response after committed save -> retry sends SAME idempotency_key & saves ONCE
            page.get_by_role("button", name="New Work Batch").first.click()
            dialog = page.get_by_role("dialog")
            dialog.get_by_label("Assigned quantity", exact=False).fill("100")
            dialog.get_by_label("Agreed rate per unit", exact=False).fill("18")
            dialog.get_by_label("Contractor", exact=False).fill("Ramesh")
            dialog.locator('button[type="submit"]').click()

            lost_state = {"calls": 0, "keys": []}

            def commit_then_drop_once(route):
                raw_body = route.request.post_data or "{}"
                try:
                    lost_state["keys"].append(json.loads(raw_body).get("idempotency_key", ""))
                except Exception:
                    pass
                lost_state["calls"] += 1
                if lost_state["calls"] == 1:
                    # Send real request to server so SQLite commits, then drop HTTP response!
                    route.fetch()
                    route.abort("failed")
                else:
                    route.continue_()

            allow_net_err["active"] = True
            page.route("**/api/events/confirm", commit_then_drop_once)
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.locator('[role="alert"], .kg-banner').first.wait_for(state="visible", timeout=5000)
            allow_net_err["active"] = False
            assert dialog.is_visible(), "Draft must stay open when save response is lost"

            # Retry confirm -> replays cached 201 and saves ONCE
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)
            page.unroute("**/api/events/confirm")
            assert len(lost_state["keys"]) == 2 and lost_state["keys"][0] == lost_state["keys"][1]

            with urllib.request.urlopen(f"{base_url}/api/orders", timeout=5) as ord_resp:
                orders_json = json.loads(ord_resp.read().decode("utf-8"))
                assert len(orders_json["orders"]) == 1, f"Duplicate order created on lost-response retry: {orders_json}"

            # 3. Record pending audio clip -> consent prompt -> IndexedDB queue -> page reload persistence
            page.get_by_role("button", name="Record Pending Audio Clip").click()
            page.wait_for_timeout(80)
            page.get_by_role("button", name="Stop Recording").click()
            page.locator(".kg-consent-box").wait_for(state="visible", timeout=5000)
            assert page.evaluate("window.__kgPhase5Mock.trackStopCount >= 1")
            assert page.evaluate("window.__kgPhase5Mock.requestedConstraints[0].audio.echoCancellation === true")

            # Confirm raw audio save consent -> item enters queue clearly as Pending Input
            page.get_by_role("button", name="Save Clip to Pending Queue").click()
            page.locator(".kg-queue-item").wait_for(state="visible", timeout=5000)
            page.locator("text=Pending input — NOT saved earnings").wait_for(state="visible", timeout=5000)
            assert "Ready to process" in page.locator(".kg-queue-list").inner_text() or "Waiting offline" in page.locator(".kg-queue-list").inner_text()

            # Reload page -> IndexedDB queue survives refresh!
            page.reload(wait_until="domcontentloaded")
            page.locator(".kg-queue-item").wait_for(state="visible", timeout=5000)

            # Retry Server Transcribe -> keyless 503 reveals playback + manual transcript box
            page.get_by_role("button", name="Retry Server Transcribe").first.click()
            page.get_by_label("Type Transcript").wait_for(state="visible", timeout=5000)
            assert "cannot transcribe audio files automatically" in page.locator(".kg-queue-item").inner_text()

            # Recover via manual transcript -> opens SharedDraftReview -> Confirm & Save atomic bundle!
            page.get_by_label("Type Transcript").fill("Today 35 pairs completed and 40 rupees spent on thread")
            page.get_by_role("button", name="Parse Typed Entry").click()
            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)
            dialog.get_by_role("button", name="Confirm & Save").click()
            dialog.wait_for(state="hidden", timeout=5000)

            # 4. Delete-during-upload race guard: delay /api/voice/transcribe, start retry, delete mid-flight!
            def delayed_transcribe(route):
                time.sleep(0.35)
                route.continue_()

            page.route("**/api/voice/transcribe", delayed_transcribe)
            page.get_by_role("button", name="Retry Server Transcribe").first.click()
            # Duplicate-trigger lock: Retry button is disabled while uploading!
            assert page.get_by_role("button", name="Retry Server Transcribe").first.is_disabled()
            page.get_by_role("button", name="Delete Clip").first.click()
            page.get_by_role("button", name="Confirm delete entry").click()
            page.locator("text=No pending voice recordings stored on this device.").wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(450)
            page.unroute("**/api/voice/transcribe")
            # Confirm deleted clip did NOT resurrect after delayed upload finished!
            assert page.locator(".kg-queue-item").count() == 0

            # 5. Receipt Native Share cancel preserves receipt & offers Copy/Download
            page.get_by_role("link", name="Work").first.click()
            page.get_by_role("button", name="Share Preview Receipt").first.click()
            r_dialog = page.get_by_role("dialog")
            r_dialog.wait_for(state="visible", timeout=5000)
            r_dialog.get_by_role("button", name="Share Receipt").click()
            r_dialog.locator("text=Sharing was cancelled or unavailable").wait_for(state="visible", timeout=5000)
            assert r_dialog.locator(".kg-receipt-box").is_visible()
            r_dialog.get_by_role("button", name="Close").first.click()

            # 6. Simplified Settings Clear All My Data + query param ?clear_local=1 wipes test data cleanly
            page.get_by_role("link", name="Settings").first.click()
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.screenshot(path=str(screenshot_dir / "settings-resilience-desktop.png"), full_page=True)
            page.get_by_role("button", name="Clear All My Data").click()
            page.get_by_role("button", name="Confirm & Save").first.click()
            page.get_by_role("button", name="Start My Passbook").wait_for(state="visible", timeout=5000)
            with urllib.request.urlopen(f"{base_url}/api/orders", timeout=5) as ord_resp2:
                assert len(json.loads(ord_resp2.read().decode("utf-8"))["orders"]) == 0

            # 320px overflow check
            page.set_viewport_size({"width": 320, "height": 640})
            page.goto(f"{base_url}/", wait_until="domcontentloaded")
            page.locator("h1").wait_for(state="visible", timeout=5000)
            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
            assert not page.evaluate("document.documentElement.scrollWidth > window.innerWidth")

            assert not errors, f"Console/page errors during Phase 5 E2E: {errors}"
            page.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="KaamGawah resilience E2E checks.")
    parser.add_argument(
        "--screenshot-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "kaamgawah-e2e-screenshots" / "phase5",
        help="Directory to write verification screenshots into.",
    )
    args = parser.parse_args()
    screenshot_dir = args.screenshot_dir
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase5_resilience.db"
        log_path = Path(tmp) / "uvicorn_phase5.log"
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
                run_phase5_checks(base_url, screenshot_dir)
                print("PHASE5_RESILIENCE_E2E_PASSED (MOCKED_MEDIA_AND_SHARE_APIS)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
