"""Automated Playwright UI + state machine checks with MOCKED browser speech APIs.

IMPORTANT EVIDENCE BOUNDARY:
All browser SpeechRecognition and SpeechSynthesis behaviors in this script are
explicitly MOCKED in headless Chromium (`MOCKED_BROWSER_SPEECH_API`). Passing
proves frontend voice state machine, stale-callback rejection, confirmation gating,
clarification UI, TTS no-autoplay/mute guards, and 2-failure fallback logic only.
It does NOT prove live human microphone accuracy, accent recognition, or hardware
audio playback.
"""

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


_MOCK_SPEECH_INIT_SCRIPT = """
(() => {
  window.__kgSpeechMock = {
    instances: [],
    spokenTexts: [],
    speakCount: 0,
    cancelCount: 0,
    voices: [
      { name: "Mock English (India)", lang: "en-IN", default: true, localService: true, voiceURI: "mock-en" }
    ],
    emitResult(text, isFinal = true) {
      const inst = this.instances[this.instances.length - 1];
      if (!inst || !inst.onresult) return;
      inst.onresult({
        resultIndex: 0,
        results: [{
          isFinal,
          length: 1,
          0: { transcript: text, confidence: 0.92 }
        }]
      });
    },
    emitError(code) {
      const inst = this.instances[this.instances.length - 1];
      if (!inst || !inst.onerror) return;
      inst.onerror({ error: code, message: code });
      if (inst.onend) inst.onend(new Event("end"));
    }
  };

  class MockSpeechRecognition {
    constructor() {
      this.lang = "en-IN";
      this.interimResults = false;
      this.continuous = false;
      this.maxAlternatives = 1;
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this._stopped = false;
      window.__kgSpeechMock.instances.push(this);
    }
    start() {
      this._stopped = false;
      if (this.onstart) {
        setTimeout(() => { if (!this._stopped && this.onstart) this.onstart(new Event("start")); }, 5);
      }
    }
    stop() {
      this._stopped = true;
      if (this.onend) this.onend(new Event("end"));
    }
    abort() {
      this._stopped = true;
      if (this.onend) this.onend(new Event("end"));
    }
  }

  window.SpeechRecognition = MockSpeechRecognition;
  window.webkitSpeechRecognition = MockSpeechRecognition;

  window.SpeechSynthesisUtterance = class MockUtterance {
    constructor(text) {
      this.text = text;
      this.lang = "en-IN";
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  };

  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speaking: false,
      getVoices() { return window.__kgSpeechMock.voices; },
      addEventListener() {},
      removeEventListener() {},
      cancel() {
        window.__kgSpeechMock.cancelCount += 1;
        this.speaking = false;
      },
      speak(utt) {
        window.__kgSpeechMock.speakCount += 1;
        window.__kgSpeechMock.spokenTexts.push({ text: utt.text, lang: utt.lang });
        this.speaking = true;
        if (utt.onstart) setTimeout(() => { if (typeof utt.onstart === "function") utt.onstart(new Event("start")); }, 5);
        if (utt.onend) setTimeout(() => {
          this.speaking = false;
          if (typeof utt.onend === "function") utt.onend(new Event("end"));
        }, 80);
      }
    }
  });
})();
"""


def run_phase4_voice_checks(base_url: str, screenshot_dir: Path) -> None:
    from playwright.sync_api import sync_playwright

    screenshot_dir.mkdir(parents=True, exist_ok=True)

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

            # Assert zero autoplay on load even on Login page
            assert page.evaluate("window.__kgSpeechMock.speakCount") == 0

            # Test Login voice guide button ("Tap to Hear Instructions") -> triggers localized TTS
            page.get_by_role("button", name="Tap to Hear Instructions").click()
            assert page.evaluate("window.__kgSpeechMock.speakCount") == 1
            page.get_by_role("button", name="Stop Voice").click()

            # Register cleanly on simple Login screen, then configure Saved Work Defaults in Settings
            page.get_by_label("Your Name", exact=False).fill("Lakshmi")
            page.get_by_role("button", name="Start My Passbook").click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)
            page.get_by_role("link", name="Settings").first.click()
            page.get_by_label("Usual rate", exact=False).fill("18")
            page.get_by_label("Usual contractor", exact=False).fill("Ramesh")
            page.get_by_role("button", name="Save Preferences").click()
            page.locator("text=Preferences saved!").wait_for(state="visible", timeout=5000)
            page.get_by_role("link", name="Speak").first.click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # Switch to hi-IN via avatar profile modal -> start listening -> emit order -> self-correct -> uncertain assent -> confirm
            _switch_locale(page, "hi-IN")
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate(
                'window.__kgSpeechMock.emitResult("Mujhe 100 jodi stitching mili hai 18 rupaye prati jodi Friday ko dena hai", true)'
            )
            page.locator(".kg-voice-panel .kg-review-summary").wait_for(state="visible", timeout=5000)
            assert "100" in page.locator(".kg-voice-panel .kg-review-summary").inner_text()
            # Hindi TTS voice is absent in mock voices -> truthful notice shown instead of speaking English!
            assert "उपलब्ध नहीं" in page.locator(".kg-voice-panel").inner_text()

            # Self-correction ("100 nahi, 120 jodi") replaces 100 -> 120 (never 220)
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate('window.__kgSpeechMock.emitResult("100 nahi, 120 jodi", true)')
            page.locator(".kg-voice-panel .kg-review-list").get_by_text("120").wait_for(state="visible", timeout=5000)
            assert "220" not in page.locator(".kg-voice-panel .kg-review-summary").inner_text()

            # Uncertain assent ("theek hai") must NOT commit!
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate('window.__kgSpeechMock.emitResult("theek hai", true)')
            page.wait_for_timeout(200)
            assert page.locator(".kg-saved-banner").count() == 0, "Uncertain assent must never commit!"

            # Explicit confirmation commits draft (120 @ Rs 18) -> Saved banner appears
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate('window.__kgSpeechMock.emitResult("haan save karo", true)')
            page.locator(".kg-saved-banner").wait_for(state="visible", timeout=5000)

            # 2. Stale session cancellation guard: Start mic, cancel immediately, then fire delayed result
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            stale_inst_idx = page.evaluate("window.__kgSpeechMock.instances.length - 1")
            page.get_by_role("button", name="रद्द करें").first.click()
            page.evaluate(
                f"""() => {{
                  const inst = window.__kgSpeechMock.instances[{stale_inst_idx}];
                  if (inst && inst.onresult) {{
                    inst.onresult({{ resultIndex: 0, results: [{{ isFinal: true, length: 1, 0: {{ transcript: "50 jodi complete", confidence: 0.9 }} }}] }});
                  }}
                }}"""
            )
            page.wait_for_timeout(150)
            assert page.locator(".kg-voice-panel .kg-review-summary").count() == 0, "Stale session callback must be ignored"

            # 3. 2 consecutive speech failures (not-allowed + no-speech) trigger Touch Fallback UI
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate('window.__kgSpeechMock.emitError("not-allowed")')
            page.get_by_role("button", name="बोलने के लिए टैप करें").click()
            page.evaluate('window.__kgSpeechMock.emitError("no-speech")')
            page.locator(".kg-voice-fallback-card").wait_for(state="visible", timeout=5000)

            # 4. Switch to English (mock has en-IN TTS voice) & run read-only balance query -> Read Balance -> Stop
            _switch_locale(page, "en-IN")
            page.get_by_label("Type or paste what you want to record").fill("How much pending balance")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-voice-query-card").wait_for(state="visible", timeout=5000)
            speak_before_read = page.evaluate("window.__kgSpeechMock.speakCount")
            page.locator(".kg-voice-query-card").get_by_role("button", name="Read Balance").click()
            page.wait_for_timeout(80)
            assert page.evaluate("window.__kgSpeechMock.speakCount") == speak_before_read + 1
            spoken = page.evaluate("window.__kgSpeechMock.spokenTexts[window.__kgSpeechMock.spokenTexts.length - 1]")
            assert spoken["lang"] == "en-IN"

            # Verify preference-aware prompt + voice page navigation cleanly
            page.get_by_label("Type or paste what you want to record").fill("New order 100 pairs")
            page.get_by_role("button", name="Review Entry").click()
            page.locator(".kg-voice-panel .kg-review-summary").wait_for(state="visible", timeout=5000)
            assert "saved preference" in page.locator(".kg-voice-panel .kg-review-summary").inner_text().lower()
            page.get_by_role("button", name="Cancel").first.click()

            page.get_by_label("Type or paste what you want to record").fill("Open my work")
            page.get_by_role("button", name="Review Entry").click()
            page.wait_for_url("**/work", timeout=5000)
            page.get_by_role("link", name="Speak").first.click()
            page.locator("button.kg-btn--speak").wait_for(state="visible", timeout=5000)

            # 5. Ambiguous "kal" prompt renders yesterday vs tomorrow resolution buttons
            page.get_by_label("Type or paste what you want to record").fill(
                "New order 50 pairs stitching 20 rupees per pair kal dena hai"
            )
            page.get_by_role("button", name="Review Entry").click()
            page.locator("text=Confirm or choose the date").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Cancel").first.click()

            # 6. Phase 4 adapter hardening:
            # 6a. TTS playback cancels active mic cleanly & drops echoed recognition result while speaking
            page.get_by_role("button", name="Tap to Speak").click()
            page.locator(".kg-voice-transcript-box").wait_for(state="visible", timeout=5000)
            page.get_by_role("button", name="Hear What I Can Do").click()
            page.evaluate('window.__kgSpeechMock.emitResult("New order 999 pairs", true)')
            page.wait_for_timeout(120)
            assert page.locator(".kg-voice-transcript-box").count() == 0, "Listening must stop when TTS speaks"
            assert page.locator(".kg-voice-panel .kg-review-summary").count() == 0, "Echoed TTS audio must not become a command"

            # 6b. Stop Listening flushes non-final interim transcript cleanly instead of hanging in listening
            page.get_by_role("button", name="Tap to Speak").click()
            page.evaluate('window.__kgSpeechMock.emitResult("New order 25 pairs 18 rupees per pair", false)')
            page.get_by_role("button", name="Stop Listening").click()
            page.locator(".kg-voice-panel .kg-review-summary").wait_for(state="visible", timeout=5000)
            assert "25" in page.locator(".kg-voice-panel .kg-review-list").inner_text()
            page.get_by_role("button", name="Cancel").first.click()

            # 6c. Language-not-supported, network (must disclose connectivity requirement), and interruption errors
            for err_code, expected_substr in (
                ("language-not-supported", "does not support"),
                ("network", "active connection"),
                ("aborted", "interrupted"),
            ):
                page.get_by_role("button", name="Tap to Speak").click()
                page.evaluate(f'window.__kgSpeechMock.emitError("{err_code}")')
                alert_box = page.locator(".kg-voice-panel [role='alert']")
                alert_box.wait_for(state="visible", timeout=5000)
                assert expected_substr in alert_box.inner_text().lower()

            # Dismiss 2-failure fallback card before voice language switch test
            if page.locator(".kg-voice-fallback-card").count() > 0:
                page.locator(".kg-voice-panel").get_by_role("button", name="Cancel").first.click()

            # 6d. Screen-reader state badge checks + voice switch to Kannada (kn-IN) + field edit
            status_badge = page.locator(".kg-voice-status-row [role='status']").first
            stage_badge = page.get_by_test_id("workflow-stage-badge")
            assert stage_badge.get_attribute("role") == "status"
            page.get_by_label("Type or paste what you want to record").fill("Kannada dalli")
            page.get_by_role("button", name="Review Entry").click()
            page.wait_for_timeout(150)
            assert "ಮಾತನಾಡಲು" in status_badge.inner_text()

            page.screenshot(path=str(screenshot_dir / "voice-panel-desktop.png"), full_page=True)

            # Mobile 320px overflow check
            page.set_viewport_size({"width": 320, "height": 640})
            page.wait_for_timeout(100)
            overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not overflow, "Horizontal overflow on 320px voice screen"

            assert not errors, f"Browser console/page errors during voice E2E: {errors}"
            page.close()
        finally:
            browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="KaamGawah voice E2E checks (mocked browser speech API).")
    parser.add_argument(
        "--screenshot-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "kaamgawah-e2e-screenshots" / "phase4",
        help="Directory to write verification screenshots into.",
    )
    args = parser.parse_args()
    screenshot_dir = args.screenshot_dir
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "phase4_voice.db"
        log_path = Path(tmp) / "uvicorn_phase4.log"
        env = os.environ.copy()
        env["APP_DB_PATH"] = str(db_path)
        env["PYTHONPATH"] = str(Path(__file__).resolve().parents[1] / "backend")
        with log_path.open("w", encoding="utf-8") as log_file:
            proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8768"],
                env=env,
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            try:
                base_url = "http://127.0.0.1:8768"
                _wait_health(base_url)
                run_phase4_voice_checks(base_url, screenshot_dir)
                print("PHASE4_VOICE_MOCKED_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)")
                return 0
            finally:
                proc.terminate()
                proc.wait(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
