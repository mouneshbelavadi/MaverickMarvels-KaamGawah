import type { SupportedLocale } from "../i18n/strings.ts";

/**
 * Runtime browser voice capability snapshot for a specific locale.
 *
 * API presence never implies that a given Indian language has an installed
 * speech recognition engine or local TTS voice pack.
 */
export interface VoiceRuntimeCapabilities {
  isSecureContext: boolean;
  sttSupported: boolean;
  ttsApiSupported: boolean;
  ttsVoiceAvailableForLocale: boolean;
  matchingVoiceName: string | null;
  availableVoicesCount: number;
}

type SpeechRecognitionConstructorWindow = Window & {
  SpeechRecognition?: unknown;
  webkitSpeechRecognition?: unknown;
};

type LegacySpeechSynthesis = SpeechSynthesis & {
  onvoiceschanged: ((this: SpeechSynthesis, ev: Event) => unknown) | null;
};

function normalizeLangTag(lang: string): string {
  return lang.trim().replace(/_/g, "-").toLowerCase();
}

function getPrimarySubtag(lang: string): string {
  const normalized = normalizeLangTag(lang);
  const dashIndex = normalized.indexOf("-");
  return dashIndex === -1 ? normalized : normalized.slice(0, dashIndex);
}

/**
 * Safely reads currently loaded browser speech synthesis voices.
 */
export function getAvailableSpeechVoices(): SpeechSynthesisVoice[] {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !window.speechSynthesis ||
    typeof window.speechSynthesis.getVoices !== "function"
  ) {
    return [];
  }

  try {
    const voices = window.speechSynthesis.getVoices();
    return Array.isArray(voices) ? voices : [];
  } catch {
    return [];
  }
}

/**
 * Finds the best matching TTS voice for the requested locale using its primary
 * language subtag (for example `hi` for `hi-IN`, `ta` for `ta-IN`, `en` for `en-IN`).
 * Returns `null` when no voice matches that language so callers never silently
 * fall back to an unrelated language voice.
 */
export function findMatchingVoiceForLocale(
  locale: SupportedLocale,
  voices: readonly SpeechSynthesisVoice[] = getAvailableSpeechVoices(),
): SpeechSynthesisVoice | null {
  const targetNormalized = normalizeLangTag(locale);
  const targetPrimary = getPrimarySubtag(locale);

  if (!targetPrimary) {
    return null;
  }

  const primaryMatches = voices.filter(
    (voice) => Boolean(voice.lang) && getPrimarySubtag(voice.lang) === targetPrimary,
  );

  if (primaryMatches.length === 0) {
    return null;
  }

  const exactLocaleMatch = primaryMatches.find(
    (voice) => normalizeLangTag(voice.lang) === targetNormalized,
  );

  return exactLocaleMatch ?? primaryMatches[0];
}

/**
 * Probes browser secure-context, SpeechRecognition, and speechSynthesis
 * capabilities for `locale`. Safe to call in SSR/non-browser environments.
 */
export function probeVoiceCapabilities(
  locale: SupportedLocale,
): VoiceRuntimeCapabilities {
  if (typeof window === "undefined") {
    return {
      isSecureContext: false,
      sttSupported: false,
      ttsApiSupported: false,
      ttsVoiceAvailableForLocale: false,
      matchingVoiceName: null,
      availableVoicesCount: 0,
    };
  }

  const win = window as SpeechRecognitionConstructorWindow;
  const sttSupported =
    typeof win.SpeechRecognition === "function" ||
    typeof win.webkitSpeechRecognition === "function";

  const ttsApiSupported =
    "speechSynthesis" in window &&
    Boolean(window.speechSynthesis) &&
    typeof window.speechSynthesis.getVoices === "function" &&
    typeof SpeechSynthesisUtterance !== "undefined";

  const voices = ttsApiSupported ? getAvailableSpeechVoices() : [];
  const matchedVoice = ttsApiSupported
    ? findMatchingVoiceForLocale(locale, voices)
    : null;

  return {
    isSecureContext: Boolean(window.isSecureContext),
    sttSupported,
    ttsApiSupported,
    ttsVoiceAvailableForLocale: matchedVoice !== null,
    matchingVoiceName: matchedVoice ? matchedVoice.name : null,
    availableVoicesCount: voices.length,
  };
}

/**
 * Subscribes to asynchronous `voiceschanged` updates on `window.speechSynthesis`
 * and returns a cleanup function. Handles legacy engines lacking `addEventListener`.
 */
export function subscribeVoiceListChanges(listener: () => void): () => void {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !window.speechSynthesis
  ) {
    return () => {};
  }

  const synth = window.speechSynthesis as LegacySpeechSynthesis;

  if (typeof synth.addEventListener === "function") {
    synth.addEventListener("voiceschanged", listener);
    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", listener);
      }
    };
  }

  if ("onvoiceschanged" in synth) {
    const previousHandler = synth.onvoiceschanged;
    const wrappedHandler = function (this: SpeechSynthesis, event: Event): void {
      if (typeof previousHandler === "function") {
        previousHandler.call(this, event);
      }
      listener();
    };
    synth.onvoiceschanged = wrappedHandler;

    return () => {
      if (synth.onvoiceschanged === wrappedHandler) {
        synth.onvoiceschanged = previousHandler ?? null;
      }
    };
  }

  return () => {};
}
