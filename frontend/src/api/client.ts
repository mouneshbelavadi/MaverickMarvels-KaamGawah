/**
 * Typed HTTP client for KaamGawah M1 foundation endpoints.
 *
 * Keeps all network, abort, offline, and non-2xx JSON error handling inside
 * resolved `ApiResult<T>` values so callers never face unhandled rejections.
 */

/** Response returned by `GET /api/health` when SQLite is readable/writable. */
export interface HealthResponse {
  status: string;
  database: string;
  schema_version: number;
  demo_mode: boolean;
  timestamp_utc: string;
}

/** MVP feature boundary flags exposed by `GET /api/capabilities`. */
export interface CapabilitiesFeatures {
  single_delivery_plus_correction: boolean;
  rework_resubmission_lifecycle: boolean;
  contractor_verified_acknowledgment: boolean;
}

/** Response returned by `GET /api/capabilities` without secret values. */
export interface CapabilitiesResponse {
  keyless_mode: boolean;
  speech_provider: string;
  upload_stt_configured: boolean;
  llm_parser_configured: boolean;
  ui_locales: string[];
  parser_locales: string[];
  supported_units: string[];
  features: CapabilitiesFeatures;
  note: string;
}

/** Inner error payload defined in `docs/architecture.md` section 2.2. */
export interface ApiErrorDetail {
  code: string;
  message: string;
  details: Record<string, unknown>;
  retryable: boolean;
  request_id: string;
}

/** Uniform JSON error envelope returned by all `/api/*` failures. */
export interface ApiErrorBody {
  error: ApiErrorDetail;
}

/** Classification of a normalized client-side or server-side API failure. */
export type ApiClientErrorKind =
  | "api"
  | "http"
  | "network"
  | "offline"
  | "aborted"
  | "parse";

/** Normalized error object returned by `fetchHealth` and `fetchCapabilities`. */
export interface ApiClientError {
  code: string;
  message: string;
  details: Record<string, unknown>;
  retryable: boolean;
  request_id: string | null;
  status: number | null;
  kind: ApiClientErrorKind;
}

/** Non-throwing result union returned by API client helpers. */
export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number | null; error: ApiClientError };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) {
    return true;
  }
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return error.name === "AbortError";
  }
  return isPlainRecord(error) && error.name === "AbortError";
}

function isNavigatorOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function makeErrorResult<T>(error: ApiClientError): ApiResult<T> {
  return {
    ok: false,
    status: error.status,
    error,
  };
}

function buildAbortedError(): ApiClientError {
  return {
    code: "ABORTED",
    message: "Request was cancelled.",
    details: {},
    retryable: false,
    request_id: null,
    status: null,
    kind: "aborted",
  };
}

function buildTransportError(error: unknown, signal?: AbortSignal): ApiClientError {
  if (isAbortError(error, signal)) {
    return buildAbortedError();
  }
  if (isNavigatorOffline()) {
    return {
      code: "OFFLINE",
      message: "Device appears offline. Check your connection and try again.",
      details: {},
      retryable: true,
      request_id: null,
      status: null,
      kind: "offline",
    };
  }
  const cause = error instanceof Error && error.message ? { cause: error.message } : {};
  return {
    code: "NETWORK_ERROR",
    message: "Could not reach the passbook server.",
    details: cause,
    retryable: true,
    request_id: null,
    status: null,
    kind: "network",
  };
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isPlainRecord(value) || !isPlainRecord(value.error)) {
    return false;
  }
  const err = value.error;
  return typeof err.code === "string" && typeof err.message === "string";
}

function normalizeHttpError(
  status: number,
  statusText: string,
  rawText: string,
  headerRequestId: string | null,
): ApiClientError {
  const defaultRetryable = status >= 500 || status === 429;
  const trimmed = rawText.trim();

  if (trimmed.length > 0) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isApiErrorBody(parsed)) {
        const err = parsed.error;
        return {
          code: err.code,
          message: err.message,
          details: isPlainRecord(err.details) ? err.details : {},
          retryable: typeof err.retryable === "boolean" ? err.retryable : defaultRetryable,
          request_id:
            typeof err.request_id === "string" && err.request_id.length > 0
              ? err.request_id
              : headerRequestId,
          status,
          kind: "api",
        };
      }
    } catch {
      // Fall through to safe non-JSON HTTP error normalization below.
    }
  }

  const suffix = statusText.trim().length > 0 ? ` (${statusText.trim()})` : "";
  return {
    code: "HTTP_ERROR",
    message: `Server returned HTTP ${status}${suffix}.`,
    details: { status },
    retryable: defaultRetryable,
    request_id: headerRequestId,
    status,
    kind: "http",
  };
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (!isPlainRecord(value)) {
    return false;
  }
  return (
    typeof value.status === "string" &&
    typeof value.database === "string" &&
    typeof value.schema_version === "number" &&
    Number.isFinite(value.schema_version) &&
    typeof value.demo_mode === "boolean" &&
    typeof value.timestamp_utc === "string"
  );
}

function isCapabilitiesResponse(value: unknown): value is CapabilitiesResponse {
  if (!isPlainRecord(value) || !isPlainRecord(value.features)) {
    return false;
  }
  const features = value.features;
  return (
    typeof value.keyless_mode === "boolean" &&
    typeof value.speech_provider === "string" &&
    typeof value.upload_stt_configured === "boolean" &&
    typeof value.llm_parser_configured === "boolean" &&
    isStringArray(value.ui_locales) &&
    isStringArray(value.parser_locales) &&
    isStringArray(value.supported_units) &&
    typeof features.single_delivery_plus_correction === "boolean" &&
    typeof features.rework_resubmission_lifecycle === "boolean" &&
    typeof features.contractor_verified_acknowledgment === "boolean" &&
    typeof value.note === "string"
  );
}

async function fetchApiJson<T>(
  path: string,
  validate: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  if (signal?.aborted) {
    return makeErrorResult(buildAbortedError());
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: signal ?? null,
    });
  } catch (error: unknown) {
    return makeErrorResult(buildTransportError(error, signal));
  }

  let rawText: string;
  try {
    rawText = await response.text();
  } catch (error: unknown) {
    return makeErrorResult(buildTransportError(error, signal));
  }

  const headerRequestId = response.headers.get("x-request-id");

  if (!response.ok) {
    return makeErrorResult(
      normalizeHttpError(response.status, response.statusText, rawText, headerRequestId),
    );
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!validate(parsed)) {
      return makeErrorResult({
        code: "INVALID_RESPONSE",
        message: "Server returned an unexpected response shape.",
        details: { status: response.status },
        retryable: true,
        request_id: headerRequestId,
        status: response.status,
        kind: "parse",
      });
    }
    return {
      ok: true,
      status: response.status,
      data: parsed,
    };
  } catch {
    return makeErrorResult({
      code: "INVALID_RESPONSE",
      message: "Server response was not valid JSON.",
      details: { status: response.status },
      retryable: true,
      request_id: headerRequestId,
      status: response.status,
      kind: "parse",
    });
  }
}

/**
 * Fetches database and server readiness from `GET /api/health`.
 *
 * Normalizes API error envelopes and offline/network failures into `ApiResult`
 * without throwing unhandled promise rejections.
 */
export function fetchHealth(signal?: AbortSignal): Promise<ApiResult<HealthResponse>> {
  return fetchApiJson("/api/health", isHealthResponse, signal);
}

/**
 * Fetches keyless runtime capability flags from `GET /api/capabilities`.
 *
 * Normalizes API error envelopes and offline/network failures into `ApiResult`
 * without throwing unhandled promise rejections.
 */
export function fetchCapabilities(
  signal?: AbortSignal,
): Promise<ApiResult<CapabilitiesResponse>> {
  return fetchApiJson("/api/capabilities", isCapabilitiesResponse, signal);
}
