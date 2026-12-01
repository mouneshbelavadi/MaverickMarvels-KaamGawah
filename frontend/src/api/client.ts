/**
 * Typed HTTP client for KaamGawah — Bolti Passbook API endpoints.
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

/** Normalized error object returned by API client helpers. */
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

// ---------------------------------------------------------------------------
// Ledger, Reconciliation, Receipt & Voice Parse DTOs (schemas_ledger.py)
// ---------------------------------------------------------------------------

/** Synchronized work order lifecycle status. */
export type OrderStatus = "active" | "completed" | "closed";

/** Server-computed hourly rate availability status. */
export type HourlyStatus = "computed" | "working_hours_not_recorded";

/** Operation payload for creating a new piece-rate work order. */
export interface OrderCreatedOp {
  kind: "order_created";
  contractor_alias?: string | null;
  work_type: string;
  unit: string;
  quantity: number;
  unit_rate_paise: number;
  delivery_due_date_ist?: string | null;
  payment_due_date_ist?: string | null;
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for incremental or cumulative piecework progress. */
export interface ProgressAddedOp {
  kind: "progress_added";
  mode?: "delta" | "cumulative_snapshot";
  quantity: number;
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for single-delivery piece classification with conservation. */
export interface DeliveryClassifiedOp {
  kind: "delivery_classified";
  delivered_qty: number;
  accepted_qty: number;
  rework_qty?: number;
  rejected_qty?: number;
  unaccounted_qty?: number | null;
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for cash/advance/partial/final payment received. */
export interface PaymentReceivedOp {
  kind: "payment_received";
  amount_paise: number;
  payment_kind?: "advance" | "partial" | "final";
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for explicit cash refunded back to a contractor. */
export interface PaymentRefundedOp {
  kind: "payment_refunded";
  amount_paise: number;
  payment_kind?: "refund";
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for worker-borne material or work expenses. */
export interface ExpenseRecordedOp {
  kind: "expense_recorded";
  amount_paise: number;
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for optional worker-logged working duration in minutes. */
export interface WorkTimeRecordedOp {
  kind: "work_time_recorded";
  duration_minutes: number;
  occurred_at_utc?: string | null;
  note?: string | null;
}

/** Operation payload for neutral worker-noted contractor pay discrepancies. */
export interface DiscrepancyNotedOp {
  kind: "discrepancy_noted";
  amount_paise?: number | null;
  note: string;
  occurred_at_utc?: string | null;
}

/** Discriminated union of all supported confirmed ledger operations. */
export type ConfirmedOperation =
  | OrderCreatedOp
  | ProgressAddedOp
  | DeliveryClassifiedOp
  | PaymentReceivedOp
  | PaymentRefundedOp
  | ExpenseRecordedOp
  | WorkTimeRecordedOp
  | DiscrepancyNotedOp;

/** Neutral recorded-fact passbook alert (`F10`) without accusatory framing. */
export interface DiscrepancyFlag {
  code:
    | "OVERDUE_BALANCE"
    | "UNACCOUNTED_PIECES"
    | "REWORK_PENDING"
    | "DISCREPANCY_NOTED";
  severity: "info" | "caution";
  message: string;
  amount_paise: number | null;
  quantity: number | null;
  agreed_due_date_ist: string | null;
}

/** Non-blocking review warning such as same-day equal payment alert (`F13`). */
export interface WarningDTO {
  code: string;
  message: string;
  matching_event_ids: string[];
}

/** Synchronized work order header and optimistic concurrency version. */
export interface OrderHeader {
  id: string;
  workspace_id: string;
  contractor_id: string | null;
  contractor_alias: string | null;
  work_type: string;
  unit: string;
  assigned_qty: number;
  agreed_rate_paise: number;
  delivery_due_date_ist: string | null;
  payment_due_date_ist: string | null;
  status: OrderStatus;
  is_demo_seed: boolean;
  version: number;
  created_at_utc: string;
  updated_at_utc: string;
}

/** Deterministic server-calculated quantity and integer-paise summary per order. */
export interface OrderReconciliationSummary {
  assigned_qty: number;
  agreed_rate_paise: number;
  expected_gross_paise: number;
  completed_qty: number;
  remaining_to_complete_qty: number;
  delivered_qty: number;
  accepted_qty: number;
  rework_qty: number;
  rejected_qty: number;
  unaccounted_qty: number;
  accepted_gross_paise: number;
  gross_received_paise: number;
  total_refunded_paise: number;
  net_received_paise: number;
  outstanding_paise: number;
  advance_or_credit_paise: number;
  rework_potential_paise: number;
  unaccounted_potential_paise: number;
  expenses_paise: number;
  net_earned_paise: number;
  net_cash_paise: number;
  recorded_minutes: number;
  effective_hourly_paise: number | null;
  hourly_status: HourlyStatus;
  is_overdue: boolean;
  has_delivery_classified: boolean;
  discrepancy_count: number;
}

/** Serialized authoritative `work_events` ledger record. */
export interface WorkEventDTO {
  id: string;
  workspace_id: string;
  order_id: string;
  bundle_id: string | null;
  event_kind:
    | "order_created"
    | "order_amended"
    | "progress_added"
    | "delivery_classified"
    | "payment_received"
    | "payment_refunded"
    | "expense_recorded"
    | "work_time_recorded"
    | "discrepancy_noted";
  status: "effective" | "superseded";
  supersedes_event_id: string | null;
  superseded_by_event_id: string | null;
  quantity: number | null;
  delivered_qty: number | null;
  accepted_qty: number | null;
  rework_qty: number | null;
  rejected_qty: number | null;
  unaccounted_qty: number | null;
  amount_paise: number | null;
  unit_rate_paise: number | null;
  payment_kind: "advance" | "partial" | "final" | "refund" | null;
  duration_minutes: number | null;
  source: "worker_reported" | "contractor_acknowledged";
  note: string | null;
  raw_transcript: string | null;
  occurred_at_utc: string;
  occurred_date_ist: string;
  created_at_utc: string;
}

/** Order header paired with its computed summary and neutral discrepancy flags. */
export interface OrderWithSummary {
  order: OrderHeader;
  summary: OrderReconciliationSummary;
  flags: DiscrepancyFlag[];
}

/** Response payload for `GET /api/orders`. */
export interface OrdersListResponse {
  workspace_id: string;
  workspace_version: number;
  today_ist: string;
  orders: OrderWithSummary[];
}

/** Response payload for `GET /api/orders/{id}`. */
export interface OrderDetailResponse {
  order: OrderHeader;
  summary: OrderReconciliationSummary;
  flags: DiscrepancyFlag[];
  events: WorkEventDTO[];
}

/** Transactional confirmation request for `POST /api/events/confirm`. */
export interface ConfirmEventsRequest {
  idempotency_key: string;
  workspace_id?: string;
  order_id?: string | null;
  expected_order_version?: number | null;
  operations: ConfirmedOperation[];
  confirmed_by_user: true;
  save_transcript?: boolean;
  raw_transcript?: string | null;
}

/** Response payload for `POST /api/events/confirm`. */
export interface ConfirmEventsResponse {
  order: OrderHeader;
  created_events: WorkEventDTO[];
  summary: OrderReconciliationSummary;
  warnings: WarningDTO[];
  replayed: boolean;
}

/** Superseding event correction request for `POST /api/events/{id}/correct`. */
export interface CorrectEventRequest {
  idempotency_key: string;
  workspace_id?: string;
  expected_order_version: number;
  replacement_operation: ConfirmedOperation;
  reason_note?: string | null;
  confirmed_by_user: true;
}

/** Response payload for `POST /api/events/{id}/correct`. */
export interface CorrectEventResponse {
  superseded_event_id: string;
  new_event: WorkEventDTO;
  order: OrderHeader;
  summary: OrderReconciliationSummary;
  warnings: WarningDTO[];
  replayed: boolean;
}

/** Resolved IST calendar window for `GET /api/summary`. */
export interface PeriodWindow {
  period: "all" | "today" | "this_month" | "custom";
  from_date_ist: string | null;
  to_date_ist: string | null;
}

/** Event-date flow metrics within the selected IST period. */
export interface PeriodSummary {
  accepted_gross_paise: number;
  received_paise: number;
  refunded_paise: number;
  net_received_paise: number;
  expenses_paise: number;
  net_earned_paise: number;
  net_cash_paise: number;
  recorded_minutes: number;
  effective_hourly_paise: number | null;
  hourly_status: HourlyStatus;
}

/** Cumulative per-order receivables and advance credits as of `today_ist`. */
export interface AsOfStanding {
  total_outstanding_paise: number;
  total_advance_or_credit_paise: number;
  active_orders_count: number;
  overdue_orders_count: number;
}

/** Response payload for `GET /api/summary`. */
export interface WorkspaceSummaryResponse {
  workspace_id: string;
  today_ist: string;
  period_window: PeriodWindow;
  period_summary: PeriodSummary;
  as_of_standing: AsOfStanding;
}

/** Agreed order terms block inside `ReceiptResponse`. */
export interface ReceiptTerms {
  contractor_alias: string | null;
  work_type: string;
  unit: string;
  assigned_qty: number;
  agreed_rate_paise: number;
  expected_gross_paise: number;
  delivery_due_date_ist: string | null;
  payment_due_date_ist: string | null;
}

/** Physical piece quantities block inside `ReceiptResponse`. */
export interface ReceiptQuantities {
  completed_qty: number;
  delivered_qty: number;
  accepted_qty: number;
  rework_qty: number;
  rejected_qty: number;
  unaccounted_qty: number;
}

/** Contractor-shareable financial reconciliation block inside `ReceiptResponse`. */
export interface ReceiptFinances {
  accepted_gross_paise: number;
  net_received_paise: number;
  outstanding_paise: number;
  advance_or_credit_paise: number;
  rework_potential_paise: number;
  unaccounted_potential_paise: number;
}

/** Privacy-preserving personal expenses disclosure inside `ReceiptResponse`. */
export interface ReceiptOptionalExpenses {
  excluded_by_default: boolean;
  included: boolean;
  expenses_paise: number | null;
}

/** Read-only shareable receipt preview for `GET /api/orders/{id}/receipt`. */
export interface ReceiptResponse {
  order_id: string;
  workspace_id: string;
  locale: string;
  receipt_version: number;
  generated_at_utc: string;
  record_source: "worker_reported";
  terms: ReceiptTerms;
  quantities: ReceiptQuantities;
  finances_for_contractor_share: ReceiptFinances;
  optional_personal_expenses_excluded_by_default: ReceiptOptionalExpenses;
  rendered_text: string;
  share_disclaimer: string;
}

/** Explicit synthetic demo workspace reset request for `POST /api/demo/reset`. */
export interface DemoResetRequest {
  workspace_id?: string;
  seed_mode: "empty" | "canonical_demo";
}

/** Response payload for `POST /api/demo/reset`. */
export interface DemoResetResponse {
  workspace_id: string;
  workspace_version: number;
  seed_mode: "empty" | "canonical_demo";
  seeded_order_id: string | null;
}

/** Response payload for `DELETE /api/orders/{id}`. */
export interface DeleteOrderResponse {
  deleted_order_id: string;
  deleted_events_count: number;
  workspace_version: number;
}

/** Response payload for `DELETE /api/events/{id}`. */
export interface DeleteEventResponse {
  deleted_event_id: string;
  restored_event_id: string | null;
  order: OrderHeader;
  summary: OrderReconciliationSummary;
}

/** Candidate active order returned when voice input needs disambiguation (`F14`). */
export interface CandidateOrderDTO {
  order_id: string;
  work_type: string;
  contractor_alias: string | null;
  unit: string | null;
  assigned_qty: number | null;
  agreed_rate_paise: number | null;
  version: number | null;
}

/** Localized display and optional TTS-friendly spoken text. */
export interface LocalizedTextDTO {
  locale: string;
  text: string;
  speech_text: string | null;
}

/** Non-mutating balance or period summary answer derived from server ledger. */
export interface QueryAnswerDTO {
  query_kind: "query_balance" | "query_summary";
  order_id: string | null;
  localized_text: LocalizedTextDTO;
  order_summary: OrderReconciliationSummary | null;
  workspace_summary: WorkspaceSummaryResponse | null;
  flags: DiscrepancyFlag[];
}

/** Response returned by `POST /api/voice/transcribe` when configured. */
export interface VoiceTranscribeResponse {
  transcript: string;
  detected_locale: string;
  provider: string;
  raw_confidence: number | null;
}

/** Non-mutating parse request payload for `POST /api/voice/parse`. */
export interface VoiceParseRequest {
  transcript: string;
  locale?: string;
  workspace_id?: string;
  active_order_id?: string | null;
  current_draft?: Record<string, unknown> | null;
  conversation_context?: Record<string, unknown> | null;
}

/** Structured choice option returned during single-question clarification. */
export interface ClarificationOptionDTO {
  id: string;
  label: string;
  reply_text: string;
}

/** Server-derived facts assembled deterministically for visual & spoken read-back. */
export interface ReadBackFactsDTO {
  order_id: string | null;
  contractor_alias: string | null;
  work_type: string | null;
  unit: string | null;
  rate_paise: number | null;
  rate_display: string;
  batch_label: string;
  action_summary: string;
  conditional_order_value_paise: number | null;
  accepted_gross_paise: number | null;
  resulting_outstanding_paise: number | null;
  resulting_advance_or_credit_paise: number | null;
  resulting_net_earned_paise: number | null;
  resulting_net_cash_paise: number | null;
  resulting_balance_display: string;
  read_back_text: string;
  read_back_speech_text: string;
  draft_signature: string | null;
}

/** Explicit clarification/read-back stage reported by `/api/voice/parse`. */
export type ServerWorkflowStage =
  | "captured"
  | "needs_clarification"
  | "ready_for_read_back"
  | "awaiting_confirmation"
  | "confirmed"
  | "validation_failed"
  | "unsupported"
  | "cancelled";

/** Non-mutating structured draft/query response for `POST /api/voice/parse`. */
export interface VoiceParseResponse {
  intent:
    | "create_order"
    | "update_progress"
    | "record_delivery"
    | "record_payment"
    | "record_refund"
    | "record_expense"
    | "record_work_time"
    | "note_discrepancy"
    | "bundle"
    | "query_balance"
    | "query_summary"
    | "clarify"
    | "correct_draft"
    | "confirm"
    | "cancel"
    | "navigate"
    | "unsupported";
  locale: string;
  workflow_stage?: ServerWorkflowStage | null;
  resolved_order_id: string | null;
  expected_order_version: number | null;
  candidate_orders: CandidateOrderDTO[];
  operations: Array<ConfirmedOperation | Record<string, unknown>>;
  projected_summary: OrderReconciliationSummary | Record<string, unknown> | null;
  query_answer: QueryAnswerDTO | null;
  missing_fields: string[];
  uncertain_fields: string[];
  clarification_prompt: LocalizedTextDTO | null;
  clarification_context?: Record<string, unknown> | null;
  clarification_options?: ClarificationOptionDTO[];
  read_back_facts?: ReadBackFactsDTO | null;
  draft_signature?: string | null;
  warnings: WarningDTO[];
  requires_confirmation: boolean;
  navigation_target?: "speak" | "work" | "earnings" | "settings" | "login" | null;
  target_locale?: string | null;
  preference_applied?: boolean;
  suggested_quick_replies?: string[];
  source: "worker_reported";
}

/** Saved worker profile and preferences (`GET /api/auth/session`). */
export interface WorkerProfileDTO {
  id: string;
  workspace_id: string;
  name: string;
  phone: string | null;
  has_pin: boolean;
  preferred_locale: string;
  default_work_type: string | null;
  default_unit: string | null;
  default_rate_paise: number | null;
  default_contractor: string | null;
  is_active: boolean;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  active_profile: WorkerProfileDTO | null;
  saved_profiles: WorkerProfileDTO[];
}

export interface AuthRegisterRequest {
  workspace_id?: string;
  name: string;
  phone?: string | null;
  pin?: string | null;
  preferred_locale: string;
  default_work_type?: string | null;
  default_unit?: string | null;
  default_rate_paise?: number | null;
  default_contractor?: string | null;
}

export interface AuthLoginRequest {
  workspace_id?: string;
  profile_id?: string | null;
  name?: string | null;
  phone?: string | null;
  pin?: string | null;
}

export interface AuthPreferencesUpdateRequest {
  workspace_id?: string;
  name?: string | null;
  phone?: string | null;
  preferred_locale?: string | null;
  default_work_type?: string | null;
  default_unit?: string | null;
  default_rate_paise?: number | null;
  default_contractor?: string | null;
}

// ---------------------------------------------------------------------------
// Internal Transport, Validation & Error Normalization Helpers
// ---------------------------------------------------------------------------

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
        const details = isPlainRecord(err.details) ? err.details : {};
        let resolvedMessage = err.message;
        if (err.code === "VALIDATION_ERROR" && Array.isArray(details.field_errors)) {
          const firstFieldErr = details.field_errors.find(
            (item): item is Record<string, unknown> =>
              isPlainRecord(item) && typeof item.message === "string" && item.message.trim().length > 0,
          );
          if (firstFieldErr) {
            resolvedMessage = String(firstFieldErr.message).replace(/^Value error,\s*/i, "");
          }
        }
        return {
          code: err.code,
          message: resolvedMessage,
          details,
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

const API_BASE_URL: string = (
  (typeof import.meta !== "undefined" &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL) ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

/** Resolve `/api/...` paths cleanly for both single-origin Docker and split Vercel/Render hosting. */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  if (!API_BASE_URL) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

interface RequestApiJsonOptions<T> {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  validate?: (value: unknown) => value is T;
  signal?: AbortSignal;
}

async function requestApiJson<T>(
  path: string,
  options: RequestApiJsonOptions<T> = {},
): Promise<ApiResult<T>> {
  const { method = "GET", body, validate, signal } = options;

  if (signal?.aborted) {
    return makeErrorResult(buildAbortedError());
  }

  if (isNavigatorOffline()) {
    return makeErrorResult({
      code: "OFFLINE",
      message: "Device appears offline. Check your connection and try again.",
      details: {},
      retryable: true,
      request_id: null,
      status: null,
      kind: "offline",
    });
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  const init: RequestInit = {
    method,
    headers,
    cache: "no-store",
    signal: signal ?? null,
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(resolveApiUrl(path), init);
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
    const isValid = validate ? validate(parsed) : isPlainRecord(parsed);
    if (!isValid) {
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
      data: parsed as T,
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

function buildQueryPath(
  basePath: string,
  params: Record<string, string | number | boolean | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs.length > 0 ? `${basePath}?${qs}` : basePath;
}

// ---------------------------------------------------------------------------
// Public API Client Functions
// ---------------------------------------------------------------------------

/**
 * Fetches database and server readiness from `GET /api/health`.
 */
export function fetchHealth(signal?: AbortSignal): Promise<ApiResult<HealthResponse>> {
  return requestApiJson("/api/health", {
    validate: isHealthResponse,
    signal,
  });
}

/**
 * Fetches keyless runtime capability flags from `GET /api/capabilities`.
 */
export function fetchCapabilities(
  signal?: AbortSignal,
): Promise<ApiResult<CapabilitiesResponse>> {
  return requestApiJson("/api/capabilities", {
    validate: isCapabilitiesResponse,
    signal,
  });
}

/**
 * Lists workspace work orders with server-computed reconciliation summaries (`GET /api/orders`).
 */
export function fetchOrders(opts?: {
  workspaceId?: string;
  status?: "active" | "completed" | "closed" | "all";
  signal?: AbortSignal;
}): Promise<ApiResult<OrdersListResponse>> {
  const path = buildQueryPath("/api/orders", {
    workspace_id: opts?.workspaceId,
    status: opts?.status,
  });
  return requestApiJson<OrdersListResponse>(path, { signal: opts?.signal });
}

/**
 * Fetches full header, reconciliation summary, flags, and event log (`GET /api/orders/{id}`).
 */
export function fetchOrderDetail(
  orderId: string,
  opts?: { workspaceId?: string; signal?: AbortSignal },
): Promise<ApiResult<OrderDetailResponse>> {
  const path = buildQueryPath(`/api/orders/${encodeURIComponent(orderId)}`, {
    workspace_id: opts?.workspaceId,
  });
  return requestApiJson<OrderDetailResponse>(path, { signal: opts?.signal });
}

/**
 * Fetches a read-only shareable receipt preview (`GET /api/orders/{id}/receipt`).
 */
export function fetchOrderReceipt(
  orderId: string,
  opts?: {
    workspaceId?: string;
    locale?: string;
    includeExpenses?: boolean;
    signal?: AbortSignal;
  },
): Promise<ApiResult<ReceiptResponse>> {
  const path = buildQueryPath(`/api/orders/${encodeURIComponent(orderId)}/receipt`, {
    workspace_id: opts?.workspaceId,
    locale: opts?.locale,
    include_expenses: opts?.includeExpenses,
    format: "json",
  });
  return requestApiJson<ReceiptResponse>(path, { signal: opts?.signal });
}

/**
 * Fetches IST period cash-flow metrics and cumulative standing (`GET /api/summary`).
 */
export function fetchWorkspaceSummary(opts?: {
  workspaceId?: string;
  period?: "all" | "today" | "this_month" | "custom";
  fromDateIst?: string;
  toDateIst?: string;
  signal?: AbortSignal;
}): Promise<ApiResult<WorkspaceSummaryResponse>> {
  const path = buildQueryPath("/api/summary", {
    workspace_id: opts?.workspaceId,
    period: opts?.period,
    from_date_ist: opts?.fromDateIst,
    to_date_ist: opts?.toDateIst,
  });
  return requestApiJson<WorkspaceSummaryResponse>(path, { signal: opts?.signal });
}

/**
 * Atomically confirms a user-reviewed single operation or bundle (`POST /api/events/confirm`).
 */
export function confirmEvents(
  payload: ConfirmEventsRequest,
  signal?: AbortSignal,
): Promise<ApiResult<ConfirmEventsResponse>> {
  return requestApiJson<ConfirmEventsResponse>("/api/events/confirm", {
    method: "POST",
    body: payload,
    signal,
  });
}

/**
 * Supersedes an effective ledger event with a replacement record (`POST /api/events/{id}/correct`).
 */
export function correctEvent(
  eventId: string,
  payload: CorrectEventRequest,
  signal?: AbortSignal,
): Promise<ApiResult<CorrectEventResponse>> {
  return requestApiJson<CorrectEventResponse>(
    `/api/events/${encodeURIComponent(eventId)}/correct`,
    {
      method: "POST",
      body: payload,
      signal,
    },
  );
}

/**
 * Hard-deletes a leaf ledger event and restores any superseded predecessor (`DELETE /api/events/{id}`).
 */
export function deleteEvent(
  eventId: string,
  expectedOrderVersion: number,
  workspaceId?: string,
  signal?: AbortSignal,
): Promise<ApiResult<DeleteEventResponse>> {
  const path = buildQueryPath(`/api/events/${encodeURIComponent(eventId)}`, {
    expected_order_version: expectedOrderVersion,
    workspace_id: workspaceId,
  });
  return requestApiJson<DeleteEventResponse>(path, {
    method: "DELETE",
    signal,
  });
}

/**
 * Hard-deletes an order and all its ledger events and idempotency records (`DELETE /api/orders/{id}`).
 */
export function deleteOrder(
  orderId: string,
  expectedOrderVersion?: number | null,
  workspaceId?: string,
  signal?: AbortSignal,
): Promise<ApiResult<DeleteOrderResponse>> {
  const path = buildQueryPath(`/api/orders/${encodeURIComponent(orderId)}`, {
    expected_order_version:
      expectedOrderVersion !== undefined && expectedOrderVersion !== null
        ? expectedOrderVersion
        : undefined,
    workspace_id: workspaceId,
  });
  return requestApiJson<DeleteOrderResponse>(path, {
    method: "DELETE",
    signal,
  });
}

/**
 * Explicitly clears or re-seeds a synthetic demo workspace (`POST /api/demo/reset`).
 */
export function resetDemoWorkspace(
  seedMode: "empty" | "canonical_demo",
  workspaceId?: string,
  signal?: AbortSignal,
): Promise<ApiResult<DemoResetResponse>> {
  const payload: DemoResetRequest = {
    seed_mode: seedMode,
    ...(workspaceId !== undefined ? { workspace_id: workspaceId } : {}),
  };
  return requestApiJson<DemoResetResponse>("/api/demo/reset", {
    method: "POST",
    body: payload,
    signal,
  });
}

/**
 * Parses a transcript into a non-mutating draft bundle or read-only query (`POST /api/voice/parse`).
 */
export function parseVoiceDraft(
  payload: VoiceParseRequest,
  signal?: AbortSignal,
): Promise<ApiResult<VoiceParseResponse>> {
  return requestApiJson<VoiceParseResponse>("/api/voice/parse", {
    method: "POST",
    body: payload,
    signal,
  });
}

export function fetchAuthSession(
  workspaceId?: string,
  signal?: AbortSignal,
): Promise<ApiResult<AuthSessionResponse>> {
  const path = buildQueryPath("/api/auth/session", { workspace_id: workspaceId });
  return requestApiJson<AuthSessionResponse>(path, { signal });
}

export function registerWorkerProfile(
  payload: AuthRegisterRequest,
  signal?: AbortSignal,
): Promise<ApiResult<AuthSessionResponse>> {
  return requestApiJson<AuthSessionResponse>("/api/auth/register", {
    method: "POST",
    body: payload,
    signal,
  });
}

export function loginWorkerProfile(
  payload: AuthLoginRequest,
  signal?: AbortSignal,
): Promise<ApiResult<AuthSessionResponse>> {
  return requestApiJson<AuthSessionResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
    signal,
  });
}

export function updateActivePreferences(
  payload: AuthPreferencesUpdateRequest,
  signal?: AbortSignal,
): Promise<ApiResult<AuthSessionResponse>> {
  return requestApiJson<AuthSessionResponse>("/api/auth/preferences", {
    method: "PATCH",
    body: payload,
    signal,
  });
}

export function logoutWorkerProfile(
  workspaceId?: string,
  signal?: AbortSignal,
): Promise<ApiResult<AuthSessionResponse>> {
  const path = buildQueryPath("/api/auth/logout", { workspace_id: workspaceId });
  return requestApiJson<AuthSessionResponse>(path, {
    method: "POST",
    signal,
  });
}

/**
 * Returns `true` when browser reports active network connectivity.
 */
export function hasNetworkConnection(): boolean {
  return !isNavigatorOffline();
}

/**
 * Uploads recorded audio to optional `POST /api/voice/transcribe` with timeout protection.
 *
 * Returns `503 PROVIDER_UNAVAILABLE` (`"Voice provider key not set"`) cleanly when keyless.
 */
export async function transcribeVoiceAudio(options: {
  audioBlob: Blob;
  filename?: string;
  locale: string;
  orderId?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<ApiResult<VoiceTranscribeResponse>> {
  const { audioBlob, filename = "voice-note.webm", locale, orderId, signal, timeoutMs = 15_000 } = options;

  if (signal?.aborted) {
    return makeErrorResult(buildAbortedError());
  }
  if (isNavigatorOffline()) {
    return makeErrorResult({
      code: "OFFLINE",
      message: "Device appears offline. Audio remains in your local pending queue.",
      details: {},
      retryable: true,
      request_id: null,
      status: null,
      kind: "offline",
    });
  }

  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort();
  signal?.addEventListener("abort", onCallerAbort);
  const timerId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const formData = new FormData();
  formData.append("audio", audioBlob, filename);
  formData.append("locale", locale);
  if (orderId) {
    formData.append("order_id", orderId);
  }

  let response: Response;
  try {
    response = await fetch(resolveApiUrl("/api/voice/transcribe"), {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error: unknown) {
    window.clearTimeout(timerId);
    signal?.removeEventListener("abort", onCallerAbort);
    if (timedOut) {
      return makeErrorResult({
        code: "TIMEOUT",
        message: "Voice upload timed out. Your recording stays safely queued.",
        details: { timeout_ms: timeoutMs },
        retryable: true,
        request_id: null,
        status: null,
        kind: "network",
      });
    }
    return makeErrorResult(buildTransportError(error, signal));
  }

  window.clearTimeout(timerId);
  signal?.removeEventListener("abort", onCallerAbort);

  let rawText = "";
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
    const parsed = JSON.parse(rawText) as VoiceTranscribeResponse;
    return { ok: true, status: response.status, data: parsed };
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
 * Generates a unique client idempotency key (`<= 128` chars) for safe mutation retries.
 */
export function createClientIdempotencyKey(prefix = "op"): string {
  const safePrefix = prefix.trim().replace(/[^A-Za-z0-9_-]/g, "") || "op";
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${safePrefix}_${crypto.randomUUID()}`.slice(0, 128);
  }
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}_${Date.now().toString(36)}_${randomSuffix}`.slice(0, 128);
}

/**
 * Extracts normalized `{ field: { subcode, message } }` map from `VALIDATION_ERROR` responses.
 */
export function extractFieldErrors(
  error: ApiClientError,
): Record<string, { subcode: string; message: string }> {
  const fieldErrorsRaw = error.details.field_errors;
  if (!Array.isArray(fieldErrorsRaw)) {
    return {};
  }

  const mapped: Record<string, { subcode: string; message: string }> = {};
  for (const item of fieldErrorsRaw) {
    if (!isPlainRecord(item)) {
      continue;
    }
    if (typeof item.field !== "string" || typeof item.message !== "string") {
      continue;
    }
    mapped[item.field] = {
      subcode: typeof item.subcode === "string" ? item.subcode : "VALIDATION_ERROR",
      message: item.message,
    };
  }
  return mapped;
}
