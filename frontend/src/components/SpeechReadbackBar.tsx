import { useEffect, useRef, useState } from "react";
import { getVoiceCopy } from "../i18n/voiceCopy";
import type { SupportedLocale } from "../i18n/strings";
import {
  probeVoiceCapabilities,
  subscribeVoiceListChanges,
  type VoiceRuntimeCapabilities,
} from "../voice/capabilities";
import {
  speakLocalizedText,
  stopAllSpeechSynthesis,
} from "../voice/speechAdapter";
import { InfoIcon, MicIcon } from "./Icons";

/** Props for explicit, user-triggered, no-autoplay spoken read-back controls. */
export interface SpeechReadbackBarProps {
  /** Localized text to read aloud when the user taps the Read button. */
  text: string;
  /** Active worker locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Localized trigger label (for example `"Read Summary"` or `"Read Balance"`). */
  buttonLabel: string;
  /** Controlled mute flag when synchronized with a parent voice session. */
  muted?: boolean;
  /** Optional callback when user toggles mute. */
  onMutedChange?: (nextMuted: boolean) => void;
  /** Optional hook invoked right before speaking (e.g., to pause mic recognition). */
  onBeforeSpeak?: () => void;
  /** Optional lifecycle hooks when playback starts/ends. */
  onSpeakingChange?: (speaking: boolean) => void;
  /** Optional callback fired ONLY when genuine speech playback completes cleanly. */
  onReadbackCompleted?: () => void;
}

/**
 * Reusable, zero-autoplay speech output control bar.
 *
 * Strictly checks `probeVoiceCapabilities(locale)` for a matching language voice
 * and shows an honest notice when unavailable rather than silently speaking an
 * unrelated fallback language.
 */
export function SpeechReadbackBar({
  text,
  locale,
  buttonLabel,
  muted: controlledMuted,
  onMutedChange,
  onBeforeSpeak,
  onSpeakingChange,
  onReadbackCompleted,
}: SpeechReadbackBarProps) {
  const voiceCopy = getVoiceCopy(locale);
  const [internalMuted, setInternalMuted] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [unavailableNotice, setUnavailableNotice] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<VoiceRuntimeCapabilities>(() =>
    probeVoiceCapabilities(locale),
  );
  const stopRef = useRef<(() => void) | null>(null);

  const isMuted = controlledMuted ?? internalMuted;

  useEffect(() => {
    setCapabilities(probeVoiceCapabilities(locale));
    setUnavailableNotice(null);
    return subscribeVoiceListChanges(() => {
      setCapabilities(probeVoiceCapabilities(locale));
    });
  }, [locale]);

  useEffect(() => {
    return () => {
      stopRef.current?.();
      stopAllSpeechSynthesis();
    };
  }, []);

  function updateSpeaking(next: boolean): void {
    setIsSpeaking(next);
    onSpeakingChange?.(next);
  }

  function handleSpeak(): void {
    setUnavailableNotice(null);
    const result = speakLocalizedText({
      text,
      locale,
      muted: isMuted,
      onBeforeSpeak,
      onStart: () => updateSpeaking(true),
      onEnd: () => {
        stopRef.current = null;
        updateSpeaking(false);
        onReadbackCompleted?.();
      },
      onError: () => {
        stopRef.current = null;
        updateSpeaking(false);
        setUnavailableNotice(voiceCopy.ttsVoiceMissingNote);
      },
    });

    if (!result.started) {
      updateSpeaking(false);
      if (
        result.reason === "voice_unavailable_for_locale" ||
        result.reason === "unsupported"
      ) {
        setUnavailableNotice(voiceCopy.ttsVoiceMissingNote);
      }
      return;
    }

    stopRef.current = result.stop;
    updateSpeaking(true);
  }

  function handleStop(): void {
    stopRef.current?.();
    stopRef.current = null;
    stopAllSpeechSynthesis();
    updateSpeaking(false);
  }

  function handleToggleMute(): void {
    const nextMuted = !isMuted;
    if (nextMuted) {
      handleStop();
    }
    if (onMutedChange) {
      onMutedChange(nextMuted);
    } else {
      setInternalMuted(nextMuted);
    }
  }

  const trimmed = text.trim();
  const showMissingVoiceHint =
    !isMuted &&
    (!capabilities.ttsApiSupported || !capabilities.ttsVoiceAvailableForLocale);

  return (
    <div className="kg-section" style={{ gap: "var(--kg-space-2)" }}>
      <div className="kg-tts-controls">
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          disabled={!trimmed || isMuted || showMissingVoiceHint}
          onClick={handleSpeak}
        >
          <MicIcon size={18} />
          <span>{buttonLabel}</span>
        </button>

        {isSpeaking ? (
          <button
            type="button"
            className="kg-btn kg-btn--danger"
            onClick={handleStop}
          >
            <span>{voiceCopy.stopSpeakingBtn}</span>
          </button>
        ) : null}

        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          aria-pressed={isMuted}
          onClick={handleToggleMute}
        >
          <span>
            {isMuted ? voiceCopy.unmuteAudioLabel : voiceCopy.muteAudioLabel}
          </span>
        </button>
      </div>

      {unavailableNotice || showMissingVoiceHint ? (
        <p className="kg-field-hint" role="status">
          <InfoIcon size={16} />{" "}
          <span>{unavailableNotice ?? voiceCopy.ttsVoiceMissingNote}</span>
        </p>
      ) : null}
    </div>
  );
}
