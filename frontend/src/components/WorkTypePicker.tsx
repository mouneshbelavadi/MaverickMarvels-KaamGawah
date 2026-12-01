import { useEffect, useId, useRef, useState } from "react";
import {
  getPassbookCopy,
  type PrimaryWorkTileKey,
  type WorkPickerCraftOption,
} from "../i18n/passbookCopy";
import type { SupportedLocale } from "../i18n/strings";
import { getVoiceCopy } from "../i18n/voiceCopy";
import {
  probeVoiceCapabilities,
} from "../voice/capabilities";
import {
  cancelActiveRecognitionSessions,
  isSpeechSynthesisActive,
  speakLocalizedText,
  startBrowserRecognitionSession,
  stopAllSpeechSynthesis,
  type SpeechCaptureController,
  type VoiceAdapterErrorCode,
} from "../voice/speechAdapter";
import { CheckCircleIcon, InfoIcon, MicIcon, VolumeIcon } from "./Icons";
import "../styles/workPicker.css";

/** Props for the pictorial + spoken + open-field `WorkTypePicker` control. */
export interface WorkTypePickerProps {
  /** Current work type string (canonical key such as `"stitching"` or custom craft text). */
  value: string;
  /** Called whenever the worker selects a tile, quick craft chip, speaks, or edits text. */
  onChange: (nextWorkType: string) => void;
  /** Active worker UI & voice locale. */
  locale: SupportedLocale;
  /** Accessible field heading label rendered above the picker. */
  label?: string;
  /** Optional plain-language helper copy below the picker. */
  helpText?: string;
  /** Validation error text to display (for example when a custom work name is required). */
  errorText?: string;
  /** Marks the custom text input invalid for keyboard/screen-reader focus recovery. */
  invalid?: boolean;
  /** Optional prefix for deterministic DOM element IDs. */
  idPrefix?: string;
  /** Optional parent hook called right before local TTS or voice capture starts. */
  onBeforeAudioAction?: () => void;
}

const PRIMARY_TILE_ORDER: readonly PrimaryWorkTileKey[] = [
  "stitching",
  "hemming",
  "packing",
  "beading",
] as const;

function isPrimaryTileKey(raw: string): raw is PrimaryWorkTileKey {
  return (PRIMARY_TILE_ORDER as readonly string[]).includes(raw);
}

function cleanSpokenWorkTranscript(raw: string): string {
  return raw
    .trim()
    .replace(/^[.,!?;:"'“”‘’।\s]+|[.,!?;:"'“”‘’।\s]+$/g, "")
    .replace(/\s+/g, " ");
}

function matchesQuickCraft(
  normalizedValue: string,
  craft: WorkPickerCraftOption,
): boolean {
  if (!normalizedValue) {
    return false;
  }
  return (
    normalizedValue === craft.id.toLowerCase() ||
    normalizedValue === craft.fillValue.toLowerCase() ||
    normalizedValue === craft.label.toLowerCase()
  );
}

/** Needle, curved thread, and stitched seam pictogram for `stitching`. */
function StitchingIllustration() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="5"
        y="17"
        width="30"
        height="17"
        rx="4"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M9 26h22"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="3.2 2.8"
      />
      <path
        d="M27.5 6.5L18.5 18.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="28.3" cy="5.6" r="1.7" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M28.5 7.2c4.2 3.4 4.2 9.2-1.8 11.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Folded fabric corner & neat hem stitch marks pictogram for `hemming`. */
function HemmingIllustration() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M7 9h26v23H14l-7-7V9z"
        fill="currentColor"
        fillOpacity="0.09"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M7 25h7v7"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M17 14h12M17 19h12M19 27h10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2.5 2.5"
      />
    </svg>
  );
}

/** Cardboard parcel box with flaps & tape band pictogram for `packing`. */
function PackingIllustration() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 6L33 12.5v15L20 34 7 27.5v-15L20 6z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M7 12.5L20 19l13-6.5M20 19v15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 9.2l13 6.5v4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Curved strand of pearls/beads and central gem pictogram for `beading`. */
function BeadingIllustration() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6.5 13c3.5 11.5 23.5 11.5 27 0"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle
        cx="9"
        cy="17"
        r="2.8"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="14.2"
        cy="20.6"
        r="3"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <polygon
        points="20,17.5 23.8,22.2 20,27 16.2,22.2"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle
        cx="25.8"
        cy="20.6"
        r="3"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="31"
        cy="17"
        r="2.8"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** Artisan craft hand & floral/tool emblem pictogram for `Other / My Own Work`. */
function OtherCraftIllustration() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11 21V12.5a1.8 1.8 0 0 1 3.6 0V19m0-8.2a1.8 1.8 0 0 1 3.6 0V19m0-9.2a1.8 1.8 0 0 1 3.6 0V19m0-7.2a1.8 1.8 0 0 1 3.6 0v9.7c0 5.1-3.5 8.7-8.2 8.7-3.4 0-6-1.8-7.4-4.8l-2.3-4.7a1.8 1.8 0 0 1 3.1-1.8l1 1.6z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M30.5 7.5l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4 1.2-2.6z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function renderPrimaryIllustration(key: PrimaryWorkTileKey) {
  switch (key) {
    case "stitching":
      return <StitchingIllustration />;
    case "hemming":
      return <HemmingIllustration />;
    case "packing":
      return <PackingIllustration />;
    case "beading":
      return <BeadingIllustration />;
  }
}

/**
 * Accessible pictorial + spoken + open-field work type picker.
 *
 * Replaces bare text-only dropdowns and rigid presets so both non-literate
 * workers and workers across diverse Indian home-based crafts can pick a
 * picture tile, hear options read aloud, tap quick crafts, type, or speak.
 */
export function WorkTypePicker({
  value,
  onChange,
  locale,
  label,
  helpText,
  errorText,
  invalid = false,
  idPrefix,
  onBeforeAudioAction,
}: WorkTypePickerProps) {
  const autoId = useId();
  const baseId = idPrefix || autoId;
  const labelId = `${baseId}-label`;
  const customInputId = `${baseId}-custom-input`;
  const helpId = `${baseId}-help`;
  const errorId = `${baseId}-err`;

  const passbookCopy = getPassbookCopy(locale);
  const voiceCopy = getVoiceCopy(locale);
  const pickerCopy = passbookCopy.workPicker;

  const normalizedValue = value.trim().toLowerCase();
  const isPrimarySelected = isPrimaryTileKey(normalizedValue);

  const [otherDrawerOpen, setOtherDrawerOpen] = useState<boolean>(
    () => !isPrimarySelected,
  );
  const [lastCustomValue, setLastCustomValue] = useState<string>(() =>
    isPrimarySelected ? "" : value,
  );

  const [isSpeakingOptions, setIsSpeakingOptions] = useState<boolean>(false);
  const [showOptionsCaption, setShowOptionsCaption] = useState<boolean>(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const [isListeningWork, setIsListeningWork] = useState<boolean>(false);
  const [voiceWorkError, setVoiceWorkError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechCaptureController | null>(null);
  const ttsStopRef = useRef<(() => void) | null>(null);

  const isOtherActive = !isPrimarySelected || otherDrawerOpen;

  useEffect(() => {
    if (!isPrimarySelected && value.trim()) {
      setOtherDrawerOpen(true);
      setLastCustomValue(value);
    }
  }, [isPrimarySelected, value]);

  useEffect(() => {
    setTtsNotice(null);
    setVoiceWorkError(null);
    recognitionRef.current?.cancel();
    recognitionRef.current = null;
    setIsListeningWork(false);
    ttsStopRef.current?.();
    ttsStopRef.current = null;
    setIsSpeakingOptions(false);
  }, [locale]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.cancel();
      recognitionRef.current = null;
      ttsStopRef.current?.();
      ttsStopRef.current = null;
    };
  }, []);

  function stopLocalRecognition(): void {
    if (recognitionRef.current) {
      recognitionRef.current.cancel();
      recognitionRef.current = null;
    }
    setIsListeningWork(false);
  }

  function mapRecognitionError(code: VoiceAdapterErrorCode): string {
    switch (code) {
      case "insecure_context":
        return voiceCopy.micUnavailableInsecure;
      case "unsupported":
        return voiceCopy.micUnsupportedBrowser;
      case "language_not_supported":
        return voiceCopy.micLanguageUnsupported;
      case "not_allowed":
        return voiceCopy.micDeniedRecovery;
      case "audio_capture":
        return voiceCopy.micHardwareUnavailable;
      case "network":
        return voiceCopy.micNetworkError;
      case "aborted":
        return voiceCopy.micInterruptedMessage;
      case "no_speech":
        return voiceCopy.noSpeechMessage;
      default:
        return pickerCopy.voiceWorkFallbackError;
    }
  }

  function handleHearWorkOptions(): void {
    setVoiceWorkError(null);
    setTtsNotice(null);
    setShowOptionsCaption(true);

    if (isSpeakingOptions) {
      ttsStopRef.current?.();
      ttsStopRef.current = null;
      stopAllSpeechSynthesis();
      setIsSpeakingOptions(false);
      return;
    }

    stopLocalRecognition();
    cancelActiveRecognitionSessions();
    onBeforeAudioAction?.();

    const result = speakLocalizedText({
      text: pickerCopy.spokenOptionsSummary,
      locale,
      muted: false,
      onBeforeSpeak: () => {
        stopLocalRecognition();
        cancelActiveRecognitionSessions();
        onBeforeAudioAction?.();
      },
      onStart: () => setIsSpeakingOptions(true),
      onEnd: () => {
        ttsStopRef.current = null;
        setIsSpeakingOptions(false);
      },
      onError: () => {
        ttsStopRef.current = null;
        setIsSpeakingOptions(false);
        setTtsNotice(voiceCopy.ttsVoiceMissingNote);
      },
    });

    if (!result.started) {
      ttsStopRef.current = null;
      setIsSpeakingOptions(false);
      setTtsNotice(voiceCopy.ttsVoiceMissingNote);
      return;
    }

    ttsStopRef.current = result.stop;
    setIsSpeakingOptions(true);
  }

  function handleSelectPrimaryTile(tileKey: PrimaryWorkTileKey): void {
    setVoiceWorkError(null);
    setOtherDrawerOpen(false);
    onChange(tileKey);
  }

  function handleSelectOtherTile(): void {
    setVoiceWorkError(null);
    setOtherDrawerOpen(true);
    if (isPrimarySelected) {
      onChange(lastCustomValue);
    }
  }

  function handleSelectQuickCraft(craft: WorkPickerCraftOption): void {
    setVoiceWorkError(null);
    setOtherDrawerOpen(true);
    setLastCustomValue(craft.fillValue);
    onChange(craft.fillValue);
  }

  function handleCustomInputChange(nextRaw: string): void {
    setVoiceWorkError(null);
    setOtherDrawerOpen(true);
    setLastCustomValue(nextRaw);
    onChange(nextRaw);
  }

  function handleSpeakWork(): void {
    if (isListeningWork) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListeningWork(false);
      return;
    }

    ttsStopRef.current?.();
    ttsStopRef.current = null;
    stopAllSpeechSynthesis();
    setIsSpeakingOptions(false);
    setVoiceWorkError(null);
    onBeforeAudioAction?.();

    const caps = probeVoiceCapabilities(locale);
    if (!caps.isSecureContext) {
      setVoiceWorkError(voiceCopy.micUnavailableInsecure);
      return;
    }
    if (!caps.sttSupported) {
      setVoiceWorkError(voiceCopy.micUnsupportedBrowser);
      return;
    }

    const started = startBrowserRecognitionSession({
      locale,
      onStart: () => setIsListeningWork(true),
      onResult: (update) => {
        if (isSpeechSynthesisActive()) {
          return;
        }
        const cleaned = cleanSpokenWorkTranscript(update.transcript);
        if (cleaned) {
          const lower = cleaned.toLowerCase();
          if (update.isFinal && isPrimaryTileKey(lower)) {
            setOtherDrawerOpen(false);
            onChange(lower);
          } else {
            setOtherDrawerOpen(true);
            setLastCustomValue(cleaned);
            onChange(cleaned);
          }
        }
        if (update.isFinal) {
          setIsListeningWork(false);
          recognitionRef.current = null;
        }
      },
      onEnd: () => {
        setIsListeningWork(false);
        recognitionRef.current = null;
      },
      onError: (code) => {
        setIsListeningWork(false);
        recognitionRef.current = null;
        setVoiceWorkError(mapRecognitionError(code));
      },
    });

    if (started.started) {
      recognitionRef.current = started.controller;
    } else {
      setIsListeningWork(false);
      recognitionRef.current = null;
      setVoiceWorkError(mapRecognitionError(started.reason));
    }
  }

  const resolvedLabel = label ?? passbookCopy.draftReview.fields.workType.label;
  const hasError = Boolean(errorText) || invalid;
  const inputDescribedBy =
    [helpText ? helpId : "", errorText ? errorId : ""].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="kg-work-picker">
      <div className="kg-work-picker-header">
        <span id={labelId} className="kg-field-label">
          {resolvedLabel}
        </span>
        <button
          type="button"
          className={
            isSpeakingOptions
              ? "kg-work-picker-hear-btn kg-work-picker-hear-btn--speaking"
              : "kg-work-picker-hear-btn"
          }
          aria-pressed={isSpeakingOptions}
          onClick={handleHearWorkOptions}
        >
          <VolumeIcon size={18} />
          <span>
            {isSpeakingOptions
              ? pickerCopy.stopAudioBtn
              : pickerCopy.hearOptionsBtn}
          </span>
        </button>
      </div>

      {showOptionsCaption ? (
        <div className="kg-work-picker-caption" role="status">
          <p>{pickerCopy.spokenOptionsSummary}</p>
          {ttsNotice ? (
            <p className="kg-work-picker-caption-note">
              <InfoIcon size={16} />
              <span>{ttsNotice}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <div
        className="kg-work-picker-grid"
        role="group"
        aria-labelledby={labelId}
      >
        {PRIMARY_TILE_ORDER.map((tileKey) => {
          const tileCopy = pickerCopy.primaryTiles[tileKey];
          const isSelected = !isOtherActive && normalizedValue === tileKey;

          return (
            <button
              key={tileKey}
              type="button"
              aria-pressed={isSelected}
              className={
                isSelected
                  ? "kg-work-tile kg-work-tile--selected"
                  : "kg-work-tile"
              }
              onClick={() => handleSelectPrimaryTile(tileKey)}
            >
              <div className="kg-work-tile-top">
                <span className="kg-work-tile-art">
                  {renderPrimaryIllustration(tileKey)}
                </span>
                {isSelected ? (
                  <span
                    className="kg-work-tile-check"
                    aria-label={pickerCopy.selectedBadge}
                  >
                    <CheckCircleIcon size={20} />
                  </span>
                ) : null}
              </div>
              <div className="kg-work-tile-copy">
                <span className="kg-work-tile-title">{tileCopy.title}</span>
                <span className="kg-work-tile-desc">{tileCopy.description}</span>
              </div>
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={isOtherActive}
          aria-expanded={isOtherActive}
          className={
            isOtherActive
              ? "kg-work-tile kg-work-tile--other kg-work-tile--selected"
              : "kg-work-tile kg-work-tile--other"
          }
          onClick={handleSelectOtherTile}
        >
          <span className="kg-work-tile-art">
            <OtherCraftIllustration />
          </span>
          <div className="kg-work-tile--other-body">
            <div className="kg-work-tile-copy">
              <span className="kg-work-tile-title">
                {pickerCopy.otherTile.title}
              </span>
              <span className="kg-work-tile-desc">
                {pickerCopy.otherTile.description}
              </span>
            </div>
            {isOtherActive ? (
              <span
                className="kg-work-tile-check"
                aria-label={pickerCopy.selectedBadge}
              >
                <CheckCircleIcon size={20} />
              </span>
            ) : null}
          </div>
        </button>
      </div>

      {isOtherActive ? (
        <div className="kg-work-other-drawer">
          <p className="kg-work-drawer-label">{pickerCopy.quickCraftsHeading}</p>
          <div
            className="kg-work-crafts-bar"
            role="group"
            aria-label={pickerCopy.quickCraftsHeading}
          >
            {pickerCopy.quickCrafts.map((craft) => {
              const isActive = matchesQuickCraft(normalizedValue, craft);
              return (
                <button
                  key={craft.id}
                  type="button"
                  aria-pressed={isActive}
                  className={
                    isActive
                      ? "kg-work-craft-chip kg-work-craft-chip--active"
                      : "kg-work-craft-chip"
                  }
                  onClick={() => handleSelectQuickCraft(craft)}
                >
                  <span>{craft.label}</span>
                </button>
              );
            })}
          </div>

          <div className="kg-field">
            <label htmlFor={customInputId} className="kg-work-drawer-label">
              {pickerCopy.customInputLabel}
            </label>
            <div className="kg-work-input-row">
              <input
                id={customInputId}
                type="text"
                className="kg-input kg-work-custom-input"
                value={value}
                placeholder={pickerCopy.customInputPlaceholder}
                maxLength={120}
                aria-invalid={hasError ? "true" : undefined}
                aria-describedby={inputDescribedBy}
                onChange={(e) => handleCustomInputChange(e.target.value)}
              />
              <button
                type="button"
                className={
                  isListeningWork
                    ? "kg-btn kg-btn--danger kg-work-speak-btn kg-work-speak-btn--listening"
                    : "kg-btn kg-work-speak-btn"
                }
                aria-pressed={isListeningWork}
                onClick={handleSpeakWork}
              >
                {isListeningWork ? (
                  <span
                    className="kg-recording-dot kg-recording-dot--active"
                    aria-hidden="true"
                  />
                ) : (
                  <MicIcon size={18} />
                )}
                <span>
                  {isListeningWork
                    ? pickerCopy.listeningWorkBtn
                    : pickerCopy.speakWorkBtn}
                </span>
              </button>
            </div>
          </div>

          {voiceWorkError ? (
            <div className="kg-work-voice-feedback" role="status">
              <InfoIcon size={16} />
              <span>{voiceWorkError}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {helpText ? (
        <p id={helpId} className="kg-field-help">
          {helpText}
        </p>
      ) : null}

      {errorText ? (
        <p id={errorId} className="kg-field-error" role="alert">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}
