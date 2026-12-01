import { useEffect, useRef, useState, type CSSProperties } from "react";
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
import { InfoIcon, VolumeIcon } from "./Icons";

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

const CONTROL_BAR_STYLE: CSSProperties = {
  backgroundColor: "var(--sidebar)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-card)",
  padding: "var(--kg-space-2)",
  gap: "var(--kg-space-2)",
};

const PILL_BASE_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  borderRadius: "var(--radius-pill)",
  fontFamily: "var(--font-primary)",
  fontSize: "var(--kg-text-sm)",
  fontWeight: 600,
};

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
  const isReadDisabled = !trimmed || isMuted || showMissingVoiceHint;

  const readButtonStyle: CSSProperties = isReadDisabled
    ? {
        ...PILL_BASE_STYLE,
        backgroundColor: "var(--surface)",
        color: "var(--text-muted)",
        borderColor: "var(--border)",
        cursor: "not-allowed",
      }
    : isSpeaking
      ? {
          ...PILL_BASE_STYLE,
          backgroundColor: "var(--teal-pale)",
          color: "var(--voice-primary)",
          borderColor: "var(--voice-primary)",
        }
      : {
          ...PILL_BASE_STYLE,
          backgroundColor: "var(--secondary)",
          color: "var(--text-primary)",
          borderColor: "var(--border)",
        };

  const muteButtonStyle: CSSProperties = isMuted
    ? {
        ...PILL_BASE_STYLE,
        backgroundColor: "var(--primary)",
        color: "var(--primary-text)",
        borderColor: "var(--primary)",
      }
    : {
        ...PILL_BASE_STYLE,
        backgroundColor: "var(--secondary)",
        color: "var(--text-primary)",
        borderColor: "var(--border)",
      };

  return (
    <div className="kg-section" style={{ gap: "var(--kg-space-2)" }}>
      <div className="kg-tts-controls" style={CONTROL_BAR_STYLE}>
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          style={readButtonStyle}
          disabled={isReadDisabled}
          onClick={handleSpeak}
        >
          <VolumeIcon size={18} />
          <span>{buttonLabel}</span>
        </button>

        {isSpeaking ? (
          <button
            type="button"
            className="kg-btn kg-btn--danger"
            style={{
              ...PILL_BASE_STYLE,
              backgroundColor: "var(--danger-bg)",
              color: "var(--danger)",
              borderColor: "var(--kg-danger-border)",
            }}
            onClick={handleStop}
          >
            <span>{voiceCopy.stopSpeakingBtn}</span>
          </button>
        ) : null}

        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          style={muteButtonStyle}
          aria-pressed={isMuted}
          onClick={handleToggleMute}
        >
          <span>
            {isMuted ? voiceCopy.unmuteAudioLabel : voiceCopy.muteAudioLabel}
          </span>
        </button>
      </div>

      {unavailableNotice || showMissingVoiceHint ? (
        <p
          className="kg-field-hint"
          role="status"
          style={{
            color: "var(--text-secondary)",
            fontFamily: "var(--font-primary)",
          }}
        >
          <InfoIcon size={16} />{" "}
          <span>{unavailableNotice ?? voiceCopy.ttsVoiceMissingNote}</span>
        </p>
      ) : null}
    </div>
  );
}
