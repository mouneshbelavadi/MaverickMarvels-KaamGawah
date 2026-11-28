/**
 * Consent-gated browser audio blob capture for KaamGawah — Bolti Passbook.
 *
 * Captures bounded microphone audio (`MediaRecorder` + `getUserMedia`) solely
 * on explicit user action for offline pending queues, discloses actual
 * hardware constraint settings without universal noise-cancellation claims,
 * and guarantees track/timer cleanup across stop, cancel, and error paths.
 */

/** Maximum allowed recording duration per offline audio clip (60 seconds). */
export const MAX_RECORDING_MS = 60_000;

/** Maximum allowed encoded audio size per offline audio clip (5 MiB). */
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

/** Candidate MIME types probed in preference order for MediaRecorder capture. */
const CANDIDATE_RECORDER_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
] as const;

const DEFAULT_TIMESLICE_MS = 500;

/** Normalized error codes for browser audio blob capture. */
export type AudioRecorderErrorCode =
  | "insecure_context"
  | "unsupported"
  | "not_allowed"
  | "audio_capture"
  | "payload_too_large"
  | "aborted"
  | "unknown";

/** Reason a recording stopped automatically due to bounded resource limits. */
export type AudioLimitReason = "max_duration" | "max_bytes";

/**
 * Honest disclosure of requested vs. browser-reported audio processing
 * constraints. `null` indicates the browser/driver did not report the setting.
 */
export interface AudioConstraintDisclosure {
  echoCancellationRequested: boolean;
  noiseSuppressionRequested: boolean;
  echoCancellationApplied: boolean | null;
  noiseSuppressionApplied: boolean | null;
}

/** Finalized audio capture payload emitted when recording completes. */
export interface AudioCaptureResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
  byteSize: number;
  constraints: AudioConstraintDisclosure;
  limitReached: AudioLimitReason | null;
}

/** Active audio blob capture session handle. */
export interface AudioCaptureSession {
  readonly mimeType: string;
  readonly constraints: AudioConstraintDisclosure;
  stop(): Promise<AudioCaptureResult | null>;
  cancel(): void;
}

/** Options for starting a user-initiated audio blob capture session. */
export interface StartAudioBlobCaptureOptions {
  maxDurationMs?: number;
  maxBytes?: number;
  timesliceMs?: number;
  onStart?: (info: {
    mimeType: string;
    constraints: AudioConstraintDisclosure;
  }) => void;
  onProgress?: (progress: { elapsedMs: number; byteSize: number }) => void;
  onComplete?: (result: AudioCaptureResult) => void;
  onLimitReached?: (
    reason: AudioLimitReason,
    result: AudioCaptureResult | null,
  ) => void;
  onCancel?: () => void;
  onError?: (code: AudioRecorderErrorCode, message: string) => void;
}

/** Typed error thrown when audio blob capture cannot start. */
export class AudioRecorderError extends Error {
  readonly code: AudioRecorderErrorCode;

  constructor(code: AudioRecorderErrorCode, message: string) {
    super(message);
    this.name = "AudioRecorderError";
    this.code = code;
  }
}

/**
 * Probes `MediaRecorder.isTypeSupported` across standard audio containers and
 * returns the first supported MIME type, or `null` if unavailable.
 */
export function detectSupportedRecorderMimeType(): string | null {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return null;
  }

  for (const mimeType of CANDIDATE_RECORDER_MIME_TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        return mimeType;
      }
    } catch {
      // Continue probing remaining candidate MIME types.
    }
  }

  return null;
}

/**
 * Normalizes `getUserMedia` and `MediaRecorder` exceptions into stable
 * `AudioRecorderErrorCode` values.
 */
export function normalizeAudioRecorderError(error: unknown): {
  code: AudioRecorderErrorCode;
  message: string;
} {
  if (error instanceof AudioRecorderError) {
    return { code: error.code, message: error.message };
  }

  const name =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name ?? "")
      : "";
  const rawMessage =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return {
        code: "not_allowed",
        message:
          rawMessage ||
          "Microphone permission was denied or blocked by the browser.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "NotReadableError":
    case "TrackStartError":
    case "OverconstrainedError":
      return {
        code: "audio_capture",
        message:
          rawMessage ||
          "No usable microphone was found or the audio device is busy.",
      };
    case "NotSupportedError":
    case "TypeError":
      return {
        code: "unsupported",
        message:
          rawMessage ||
          "Audio recording is not supported in this browser or MIME format.",
      };
    case "AbortError":
      return {
        code: "aborted",
        message: rawMessage || "Audio recording was aborted.",
      };
    default:
      return {
        code: "unknown",
        message: rawMessage || "Audio recording failed unexpectedly.",
      };
  }
}

function readTrackConstraintDisclosure(
  stream: MediaStream,
): AudioConstraintDisclosure {
  const audioTrack = stream.getAudioTracks()[0] ?? stream.getTracks()[0] ?? null;
  const settings =
    audioTrack && typeof audioTrack.getSettings === "function"
      ? audioTrack.getSettings()
      : undefined;

  return {
    echoCancellationRequested: true,
    noiseSuppressionRequested: true,
    echoCancellationApplied:
      typeof settings?.echoCancellation === "boolean"
        ? settings.echoCancellation
        : null,
    noiseSuppressionApplied:
      typeof settings?.noiseSuppression === "boolean"
        ? settings.noiseSuppression
        : null,
  };
}

function stopMediaStreamTracks(stream: MediaStream): void {
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore individual track cleanup failures.
      }
    });
  } catch {
    // Ignore stream enumeration errors during cleanup.
  }
}

function failCaptureStartup(
  code: AudioRecorderErrorCode,
  message: string,
  onError?: (code: AudioRecorderErrorCode, message: string) => void,
): never {
  onError?.(code, message);
  throw new AudioRecorderError(code, message);
}

/**
 * Starts a bounded microphone recording session via `getUserMedia` and
 * `MediaRecorder`. Must be invoked directly from an explicit user action.
 */
export async function startAudioBlobCapture(
  options: StartAudioBlobCaptureOptions = {},
): Promise<AudioCaptureSession> {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    failCaptureStartup(
      "unsupported",
      "Audio recording requires a browser environment.",
      options.onError,
    );
  }

  if (!window.isSecureContext) {
    failCaptureStartup(
      "insecure_context",
      "Microphone capture requires HTTPS or localhost.",
      options.onError,
    );
  }

  if (
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function" ||
    typeof MediaRecorder === "undefined"
  ) {
    failCaptureStartup(
      "unsupported",
      "MediaRecorder or microphone capture is unavailable in this browser.",
      options.onError,
    );
  }

  const mimeType = detectSupportedRecorderMimeType();
  if (!mimeType) {
    failCaptureStartup(
      "unsupported",
      "No supported audio recording MIME type was found.",
      options.onError,
    );
  }

  const maxDurationMs = Math.max(
    1,
    Math.min(options.maxDurationMs ?? MAX_RECORDING_MS, MAX_RECORDING_MS),
  );
  const maxBytes = Math.max(
    1,
    Math.min(options.maxBytes ?? MAX_AUDIO_BYTES, MAX_AUDIO_BYTES),
  );
  const timesliceMs = Math.max(100, options.timesliceMs ?? DEFAULT_TIMESLICE_MS);

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (error) {
    const normalized = normalizeAudioRecorderError(error);
    failCaptureStartup(normalized.code, normalized.message, options.onError);
  }

  const constraints = readTrackConstraintDisclosure(stream);

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch (error) {
    stopMediaStreamTracks(stream);
    const normalized = normalizeAudioRecorderError(error);
    failCaptureStartup(normalized.code, normalized.message, options.onError);
  }

  const chunks: BlobPart[] = [];
  let accumulatedBytes = 0;
  let startedAtMs = Date.now();
  let stopped = false;
  let cancelled = false;
  let errored = false;
  let finalized = false;
  let limitReached: AudioLimitReason | null = null;
  let durationTimerId: ReturnType<typeof setTimeout> | null = null;
  let resolveStopPromise: ((result: AudioCaptureResult | null) => void) | null =
    null;

  const stopPromise = new Promise<AudioCaptureResult | null>((resolve) => {
    resolveStopPromise = resolve;
  });

  const clearTimers = () => {
    if (durationTimerId !== null) {
      clearTimeout(durationTimerId);
      durationTimerId = null;
    }
  };

  const resolveCompletion = (result: AudioCaptureResult | null) => {
    if (finalized) {
      return;
    }
    finalized = true;
    resolveStopPromise?.(result);
    resolveStopPromise = null;
  };

  const requestRecorderStop = () => {
    try {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    } catch {
      // Ignore stop errors when recorder has already halted.
    }
  };

  recorder.ondataavailable = (event: BlobEvent) => {
    if (cancelled || errored || finalized) {
      return;
    }
    if (!event.data || event.data.size <= 0) {
      return;
    }

    if (accumulatedBytes + event.data.size > maxBytes) {
      limitReached = "max_bytes";
      stopped = true;
      clearTimers();
      requestRecorderStop();
      stopMediaStreamTracks(stream);
      return;
    }

    chunks.push(event.data);
    accumulatedBytes += event.data.size;
    options.onProgress?.({
      elapsedMs: Math.max(0, Date.now() - startedAtMs),
      byteSize: accumulatedBytes,
    });
  };

  recorder.onerror = (event: Event) => {
    clearTimers();
    stopMediaStreamTracks(stream);
    if (cancelled || finalized) {
      resolveCompletion(null);
      return;
    }
    errored = true;
    const rawError =
      event && "error" in event ? (event as Event & { error?: unknown }).error : null;
    const normalized = normalizeAudioRecorderError(rawError);
    options.onError?.(normalized.code, normalized.message);
    resolveCompletion(null);
  };

  recorder.onstop = () => {
    clearTimers();
    stopMediaStreamTracks(stream);

    if (cancelled) {
      options.onCancel?.();
      resolveCompletion(null);
      return;
    }

    if (errored) {
      resolveCompletion(null);
      return;
    }

    const durationMs = Math.max(0, Date.now() - startedAtMs);
    const resolvedMimeType = recorder.mimeType || mimeType;
    const blob = new Blob(chunks, { type: resolvedMimeType });

    if (limitReached === "max_bytes" && (blob.size === 0 || blob.size > maxBytes)) {
      options.onLimitReached?.("max_bytes", null);
      options.onError?.(
        "payload_too_large",
        "Audio recording exceeded the 5 MiB size limit.",
      );
      resolveCompletion(null);
      return;
    }

    const result: AudioCaptureResult = {
      blob,
      mimeType: resolvedMimeType,
      durationMs,
      byteSize: blob.size,
      constraints,
      limitReached,
    };

    if (limitReached !== null) {
      options.onLimitReached?.(limitReached, result);
    }
    options.onComplete?.(result);
    resolveCompletion(result);
  };

  try {
    startedAtMs = Date.now();
    durationTimerId = setTimeout(() => {
      if (cancelled || stopped || errored || finalized) {
        return;
      }
      limitReached = "max_duration";
      stopped = true;
      requestRecorderStop();
      stopMediaStreamTracks(stream);
    }, maxDurationMs);

    recorder.start(timesliceMs);
    options.onStart?.({ mimeType, constraints });
  } catch (error) {
    clearTimers();
    stopMediaStreamTracks(stream);
    const normalized = normalizeAudioRecorderError(error);
    failCaptureStartup(normalized.code, normalized.message, options.onError);
  }

  return {
    mimeType,
    constraints,
    stop(): Promise<AudioCaptureResult | null> {
      if (cancelled || errored) {
        stopMediaStreamTracks(stream);
        return stopPromise;
      }
      if (!stopped) {
        stopped = true;
        clearTimers();
        requestRecorderStop();
        stopMediaStreamTracks(stream);
      }
      return stopPromise;
    },
    cancel(): void {
      if (cancelled) {
        stopMediaStreamTracks(stream);
        return;
      }
      cancelled = true;
      stopped = true;
      clearTimers();
      requestRecorderStop();
      stopMediaStreamTracks(stream);
      if (recorder.state === "inactive" && !finalized) {
        options.onCancel?.();
        resolveCompletion(null);
      }
    },
  };
}
