import type { SupportedLocale } from "../i18n/strings.ts";
import {
  findMatchingVoiceForLocale,
  probeVoiceCapabilities,
} from "./capabilities.ts";

/** Minimal alternative item returned by Web Speech API `SpeechRecognitionResult`. */
export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence?: number;
}

/** Minimal result item returned in `SpeechRecognitionResultList`. */
export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
  item?(index: number): SpeechRecognitionAlternativeLike;
}

/** Minimal result list returned on `SpeechRecognitionEvent`. */
export interface SpeechRecognitionResultListLike {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResultLike | undefined;
  item?(index: number): SpeechRecognitionResultLike;
}

/** Minimal `SpeechRecognitionEvent` interface independent of DOM lib gaps. */
export interface SpeechRecognitionEventLike {
  readonly resultIndex?: number;
  readonly results: SpeechRecognitionResultListLike;
}

/** Minimal `SpeechRecognitionErrorEvent` interface independent of DOM lib gaps. */
export interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
  readonly message?: string;
}

/** Minimal browser `SpeechRecognition` / `webkitSpeechRecognition` instance interface. */
export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

/** Normalized error codes emitted by the browser speech/TTS adapter. */
export type VoiceAdapterErrorCode =
  | "insecure_context"
  | "unsupported"
  | "language_not_supported"
  | "not_allowed"
  | "no_speech"
  | "audio_capture"
  | "network"
  | "aborted"
  | "voice_unavailable"
  | "unknown";

/** Transcript update emitted during an active recognition session. */
export interface SpeechRecognitionTranscriptUpdate {
  sessionId: number;
  interimTranscript: string;
  finalTranscript: string;
  transcript: string;
  isFinal: boolean;
  alternatives: string[];
}

/** Options for starting a browser Web Speech API capture session. */
export interface StartBrowserRecognitionOptions {
  locale: SupportedLocale;
  onStart?: (sessionId: number) => void;
  onResult?: (update: SpeechRecognitionTranscriptUpdate) => void;
  onError?: (
    code: VoiceAdapterErrorCode,
    message: string,
    sessionId: number,
  ) => void;
  onEnd?: (sessionId: number) => void;
}

/** Active speech recognition capture controller with session-scoped cleanup. */
export interface SpeechCaptureController {
  readonly sessionId: number;
  readonly active: boolean;
  isActive(): boolean;
  stop(): void;
  cancel(): void;
}

/** Result returned by `startBrowserRecognitionSession`. */
export type StartBrowserRecognitionResult =
  | {
      started: true;
      sessionId: number;
      controller: SpeechCaptureController;
    }
  | {
      started: false;
      reason: "insecure_context" | "unsupported" | "unknown";
      message: string;
    };

/** Options for speaking localized feedback via browser `speechSynthesis`. */
export interface SpeakLocalizedTextOptions {
  text: string;
  locale: SupportedLocale;
  muted: boolean;
  onBeforeSpeak?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (code: VoiceAdapterErrorCode, msg: string) => void;
}

/** Result returned by `speakLocalizedText`. */
export type SpeakLocalizedTextResult =
  | {
      started: true;
      stop: () => void;
    }
  | {
      started: false;
      reason:
        | "muted"
        | "unsupported"
        | "voice_unavailable_for_locale"
        | "empty_text"
        | "unknown";
    };

let nextRecognitionSessionId = 1;
let activeRecognitionController: SpeechCaptureController | null = null;
let activeSpeechSynthesisSessionId = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speechSynthesisPlaying = false;

/** Returns true whenever browser TTS is actively speaking so recognition ignores self-audio. */
export function isSpeechSynthesisActive(): boolean {
  if (speechSynthesisPlaying) {
    return true;
  }
  if (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    window.speechSynthesis
  ) {
    return Boolean(window.speechSynthesis.speaking);
  }
  return false;
}

/** Cancels any active recognition session cleanly (used before speech synthesis starts). */
export function cancelActiveRecognitionSessions(): void {
  if (activeRecognitionController) {
    const controller = activeRecognitionController;
    activeRecognitionController = null;
    controller.cancel();
  }
}

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as WindowWithSpeechRecognition;
  if (typeof win.SpeechRecognition === "function") {
    return win.SpeechRecognition;
  }
  if (typeof win.webkitSpeechRecognition === "function") {
    return win.webkitSpeechRecognition;
  }
  return null;
}

function normalizeRecognitionErrorCode(rawError?: string): VoiceAdapterErrorCode {
  switch (rawError) {
    case "not-allowed":
    case "service-not-allowed":
      return "not_allowed";
    case "no-speech":
      return "no_speech";
    case "audio-capture":
      return "audio_capture";
    case "network":
      return "network";
    case "language-not-supported":
    case "bad-grammar":
      return "language_not_supported";
    case "aborted":
      return "aborted";
    default:
      return "unknown";
  }
}

function normalizeSynthesisErrorCode(rawError?: string): VoiceAdapterErrorCode {
  switch (rawError) {
    case "canceled":
    case "interrupted":
      return "aborted";
    case "not-allowed":
      return "not_allowed";
    case "network":
      return "network";
    case "language-unavailable":
    case "voice-unavailable":
    case "synthesis-unavailable":
      return "voice_unavailable";
    default:
      return "unknown";
  }
}

function getResultItem(
  results: SpeechRecognitionResultListLike,
  index: number,
): SpeechRecognitionResultLike | undefined {
  return results[index] ?? results.item?.(index);
}

function getAlternativeItem(
  result: SpeechRecognitionResultLike,
  index: number,
): SpeechRecognitionAlternativeLike | undefined {
  return result[index] ?? result.item?.(index);
}

function extractRecognitionTranscripts(
  results: SpeechRecognitionResultListLike,
): Omit<SpeechRecognitionTranscriptUpdate, "sessionId"> {
  const finalParts: string[] = [];
  const interimParts: string[] = [];
  const alternatives: string[] = [];

  for (let i = 0; i < results.length; i += 1) {
    const result = getResultItem(results, i);
    if (!result) {
      continue;
    }

    const primary = getAlternativeItem(result, 0)?.transcript?.trim() ?? "";
    if (primary) {
      if (result.isFinal) {
        finalParts.push(primary);
      } else {
        interimParts.push(primary);
      }
    }

    if (i === results.length - 1) {
      for (let altIndex = 0; altIndex < result.length; altIndex += 1) {
        const altText = getAlternativeItem(result, altIndex)?.transcript?.trim();
        if (altText && !alternatives.includes(altText)) {
          alternatives.push(altText);
        }
      }
    }
  }

  const finalTranscript = finalParts.join(" ").trim();
  const interimTranscript = interimParts.join(" ").trim();
  const transcript = [finalTranscript, interimTranscript]
    .filter(Boolean)
    .join(" ")
    .trim();

  return {
    interimTranscript,
    finalTranscript,
    transcript,
    isFinal: finalParts.length > 0 && interimParts.length === 0,
    alternatives,
  };
}

function detachRecognitionListeners(recognition: BrowserSpeechRecognition): void {
  recognition.onstart = null;
  recognition.onresult = null;
  recognition.onerror = null;
  recognition.onend = null;
}

/**
 * Starts a push-to-talk Web Speech API recognition session guarded by a unique
 * `sessionId` and active lifecycle flag so callbacks arriving after `stop()` or
 * `cancel()` are silently ignored.
 */
export function startBrowserRecognitionSession(
  options: StartBrowserRecognitionOptions,
): StartBrowserRecognitionResult {
  if (typeof window === "undefined") {
    return {
      started: false,
      reason: "unsupported",
      message: "Speech recognition is unavailable outside a browser context.",
    };
  }

  if (!window.isSecureContext) {
    return {
      started: false,
      reason: "insecure_context",
      message:
        "Microphone capture requires a secure context (HTTPS or localhost).",
    };
  }

  const RecognitionCtor = getSpeechRecognitionConstructor();
  if (!RecognitionCtor) {
    return {
      started: false,
      reason: "unsupported",
      message: "Browser SpeechRecognition API is not available.",
    };
  }

  stopAllSpeechSynthesis();
  cancelActiveRecognitionSessions();

  const recognition = new RecognitionCtor();
  const sessionId = nextRecognitionSessionId++;
  let active = true;
  let stopRequested = false;

  const cleanup = (): void => {
    active = false;
    stopRequested = false;
    detachRecognitionListeners(recognition);
    if (activeRecognitionController?.sessionId === sessionId) {
      activeRecognitionController = null;
    }
  };

  recognition.lang = options.locale;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    if (!active) {
      return;
    }
    options.onStart?.(sessionId);
  };

  recognition.onresult = (event: SpeechRecognitionEventLike) => {
    if (!active || isSpeechSynthesisActive()) {
      return;
    }
    const extracted = extractRecognitionTranscripts(event.results);
    options.onResult?.({
      sessionId,
      ...extracted,
    });
  };

  recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
    if (!active) {
      return;
    }
    cleanup();
    const code = normalizeRecognitionErrorCode(event.error);
    const message =
      event.message?.trim() ||
      event.error?.trim() ||
      "Speech recognition failed.";
    options.onError?.(code, message, sessionId);
  };

  recognition.onend = () => {
    if (!active) {
      return;
    }
    cleanup();
    options.onEnd?.(sessionId);
  };

  const controller: SpeechCaptureController = {
    sessionId,
    get active(): boolean {
      return active;
    },
    isActive(): boolean {
      return active;
    },
    stop(): void {
      if (!active || stopRequested) {
        return;
      }
      // Keep listeners attached until recognition flushes its final onresult/onend
      // so tapping Stop does not discard the phrase the worker just finished saying.
      stopRequested = true;
      try {
        recognition.stop();
      } catch {
        cleanup();
        options.onEnd?.(sessionId);
      }
    },
    cancel(): void {
      if (!active) {
        return;
      }
      cleanup();
      try {
        recognition.abort();
      } catch {
        // Ignore browser state errors when recognition has already aborted.
      }
    },
  };

  activeRecognitionController = controller;

  try {
    recognition.start();
  } catch (error) {
    cleanup();
    const message =
      error instanceof Error
        ? error.message
        : "Unable to start speech recognition.";
    return {
      started: false,
      reason: "unknown",
      message,
    };
  }

  return {
    started: true,
    sessionId,
    controller,
  };
}

function clearActiveUtteranceHandlers(utterance: SpeechSynthesisUtterance): void {
  utterance.onstart = null;
  utterance.onend = null;
  utterance.onerror = null;
}

/**
 * Stops any active browser `speechSynthesis` utterance and invalidates pending
 * utterance callbacks.
 */
export function stopAllSpeechSynthesis(): void {
  activeSpeechSynthesisSessionId += 1;
  speechSynthesisPlaying = false;
  if (activeUtterance) {
    clearActiveUtteranceHandlers(activeUtterance);
    activeUtterance = null;
  }

  if (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    window.speechSynthesis &&
    typeof window.speechSynthesis.cancel === "function"
  ) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in restricted browser environments.
    }
  }
}

/**
 * Speaks localized text using a voice matching the requested locale's primary
 * language subtag. Never silently falls back to an unrelated language voice.
 */
export function speakLocalizedText(
  options: SpeakLocalizedTextOptions,
): SpeakLocalizedTextResult {
  if (options.muted) {
    return { started: false, reason: "muted" as const };
  }

  const capabilities = probeVoiceCapabilities(options.locale);
  if (!capabilities.ttsApiSupported) {
    return { started: false, reason: "unsupported" as const };
  }

  const matchedVoice = findMatchingVoiceForLocale(options.locale);
  if (!capabilities.ttsVoiceAvailableForLocale || !matchedVoice) {
    return { started: false, reason: "voice_unavailable_for_locale" as const };
  }

  const trimmedText = options.text.trim();
  if (!trimmedText) {
    return { started: false, reason: "empty_text" as const };
  }

  // Stop active microphone capture before speech output starts so synthesized
  // audio is never captured as a new user voice command.
  options.onBeforeSpeak?.();
  cancelActiveRecognitionSessions();

  // Invalidate prior utterance callbacks and cancel queued speech before speaking.
  stopAllSpeechSynthesis();

  const spokenSessionId = ++activeSpeechSynthesisSessionId;
  const isCurrentSession = (): boolean =>
    spokenSessionId === activeSpeechSynthesisSessionId;

  const utterance = new SpeechSynthesisUtterance(trimmedText);
  utterance.lang = options.locale;
  utterance.voice = matchedVoice;
  activeUtterance = utterance;
  speechSynthesisPlaying = true;

  const stop = (): void => {
    if (!isCurrentSession()) {
      return;
    }
    stopAllSpeechSynthesis();
  };

  utterance.onstart = () => {
    if (!isCurrentSession()) {
      return;
    }
    speechSynthesisPlaying = true;
    options.onStart?.();
  };

  utterance.onend = () => {
    if (!isCurrentSession()) {
      return;
    }
    activeSpeechSynthesisSessionId += 1;
    speechSynthesisPlaying = false;
    clearActiveUtteranceHandlers(utterance);
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    options.onEnd?.();
  };

  utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
    if (!isCurrentSession()) {
      return;
    }
    activeSpeechSynthesisSessionId += 1;
    speechSynthesisPlaying = false;
    clearActiveUtteranceHandlers(utterance);
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    const code = normalizeSynthesisErrorCode(event.error);
    const message = event.error
      ? `Speech playback error: ${event.error}`
      : "Speech playback failed.";
    options.onError?.(code, message);
  };

  try {
    window.speechSynthesis.speak(utterance);
  } catch (error) {
    if (isCurrentSession()) {
      activeSpeechSynthesisSessionId += 1;
      speechSynthesisPlaying = false;
      clearActiveUtteranceHandlers(utterance);
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      const message =
        error instanceof Error ? error.message : "Failed to speak text.";
      options.onError?.("unknown", message);
    }
    return { started: false, reason: "unknown" as const };
  }

  return {
    started: true,
    stop,
  };
}
