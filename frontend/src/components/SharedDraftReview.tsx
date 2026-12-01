import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  confirmEvents,
  correctEvent,
  createClientIdempotencyKey,
  extractFieldErrors,
  type ApiClientError,
  type ConfirmedOperation,
  type DeliveryClassifiedOp,
  type DiscrepancyNotedOp,
  type ExpenseRecordedOp,
  type OrderCreatedOp,
  type OrderHeader,
  type OrderReconciliationSummary,
  type OrderWithSummary,
  type PaymentReceivedOp,
  type PaymentRefundedOp,
  type ProgressAddedOp,
  type WarningDTO,
  type WorkEventDTO,
  type WorkTimeRecordedOp,
} from "../api/client";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
  type PassbookCopy,
  type UnitKey,
  type ValidationSubcodeKey,
} from "../i18n/passbookCopy";
import { getVoiceCopy } from "../i18n/voiceCopy";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import type { SupportedLocale } from "../i18n/strings";

const REVIEW_SECTION_LABELS: Record<
  SupportedLocale,
  { youSaid: string; whatWeUnderstood: string }
> = {
  "en-IN": { youSaid: "You said", whatWeUnderstood: "What we understood" },
  "hi-IN": { youSaid: "आपने कहा", whatWeUnderstood: "हमने यह समझा" },
  "ta-IN": { youSaid: "நீங்கள் சொன்னது", whatWeUnderstood: "நாம் புரிந்துகொண்டது" },
  "te-IN": { youSaid: "మీరు చెప్పినది", whatWeUnderstood: "మేము అర్థం చేసుకున్నది" },
  "kn-IN": { youSaid: "ನೀವು ಹೇಳಿದ್ದು", whatWeUnderstood: "ನಾವು ಅರ್ಥಮಾಡಿಕೊಂಡದ್ದು" },
  "ml-IN": { youSaid: "നിങ്ങൾ പറഞ്ഞത്", whatWeUnderstood: "നാം മനസ്സിലാക്കിയത്" },
};
import {
  formatInrFromPaise,
  formatIstDateLabel,
  parsePositiveIntInput,
  parseRupeesInputToPaise,
} from "../utils/format";
import { useModalFocus } from "../utils/useModalFocus";
import { cancelActiveRecognitionSessions } from "../voice/speechAdapter";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  PassbookIcon,
  ShieldIcon,
} from "./Icons";
import { SpeechReadbackBar } from "./SpeechReadbackBar";
import { StatusBanner } from "./StatusBanner";
import { WorkTypePicker } from "./WorkTypePicker";

const WISPR_MODAL_TITLE_STYLE: CSSProperties = {
  fontFamily:
    "var(--font-display, 'Instrument Serif', 'Inter', 'Noto Sans', Georgia, serif)",
  fontWeight: 400,
  fontSize: "clamp(1.625rem, 1.45rem + 0.6vw, 1.875rem)",
  lineHeight: 1.18,
  letterSpacing: "-0.01em",
  color: "var(--text-primary, #1A1A1A)",
  margin: 0,
};

const WISPR_CARD_WELL_STYLE: CSSProperties = {
  backgroundColor: "var(--card, #F5F4F0)",
  border: "1px solid var(--border, #E3E0D9)",
  borderRadius: "var(--radius-card, 12px)",
  padding: "0.875rem 1rem",
  boxShadow: "none",
  gap: "0.5rem",
};

const WISPR_QUOTE_WELL_STYLE: CSSProperties = {
  backgroundColor: "var(--card, #F5F4F0)",
  border: "1px solid var(--border, #E3E0D9)",
  borderRadius: "var(--radius-card, 12px)",
  padding: "0.875rem 1rem",
};

const WISPR_REVIEW_CARD_STYLE: CSSProperties = {
  backgroundColor: "var(--card, #F5F4F0)",
  border: "1px solid var(--border, #E3E0D9)",
  borderRadius: "var(--radius-card, 12px)",
  padding: "1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.875rem",
};

const WISPR_REVIEW_TABLE_STYLE: CSSProperties = {
  backgroundColor: "var(--surface, #FFFFFF)",
  border: "1px solid var(--border, #E3E0D9)",
  borderRadius: "var(--radius-input, 8px)",
  padding: "0.125rem 0.875rem",
};

const WISPR_SECTION_EYEBROW_STYLE: CSSProperties = {
  display: "block",
  fontSize: "0.75rem",
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "var(--text-secondary, #55534E)",
  marginBottom: "0.2rem",
};

const WISPR_WORKER_PILL_STYLE: CSSProperties = {
  backgroundColor: "var(--surface, #FFFFFF)",
  border: "1px solid var(--border, #E3E0D9)",
  color: "var(--voice-primary, #034F46)",
  fontWeight: 600,
};

const WISPR_SUMMARY_KEY_STYLE: CSSProperties = {
  color: "var(--text-secondary, #55534E)",
  fontSize: "0.875rem",
  fontWeight: 500,
  flex: "1 1 8.5rem",
  minWidth: 0,
};

const WISPR_SUMMARY_VALUE_STYLE: CSSProperties = {
  color: "var(--text-primary, #1A1A1A)",
  fontSize: "0.9375rem",
  fontWeight: 600,
  textAlign: "end",
  marginInlineStart: "auto",
  fontVariantNumeric: "tabular-nums",
};

const WISPR_SUMMARY_MUTED_VALUE_STYLE: CSSProperties = {
  color: "var(--text-muted, #706E68)",
  fontSize: "0.875rem",
  fontWeight: 500,
  textAlign: "end",
  marginInlineStart: "auto",
};

const WISPR_SUMMARY_MONEY_STYLE: CSSProperties = {
  color: "var(--text-primary, #1A1A1A)",
  fontSize: "1rem",
  fontWeight: 700,
  textAlign: "end",
  marginInlineStart: "auto",
  fontVariantNumeric: "tabular-nums",
};

const WISPR_SUMMARY_ROW_PAD_STYLE: CSSProperties = {
  paddingTop: "0.55rem",
  paddingBottom: "0.55rem",
};

const WISPR_OP_BODY_COL_STYLE: CSSProperties = {
  flex: "1 1 8.5rem",
  minWidth: 0,
};

const WISPR_OP_TITLE_STYLE: CSSProperties = {
  color: "var(--text-primary, #1A1A1A)",
  fontSize: "0.9375rem",
  fontWeight: 600,
};

const WISPR_OP_NOTE_STYLE: CSSProperties = {
  color: "var(--text-secondary, #55534E)",
  fontSize: "0.8125rem",
  marginTop: "0.15rem",
};

const WISPR_CONTEXT_VALUE_STYLE: CSSProperties = {
  fontWeight: 600,
  fontSize: "0.9375rem",
  color: "var(--text-primary, #1A1A1A)",
  margin: 0,
};

function getStepPillStyle(step: ReviewStep): CSSProperties {
  if (step === "review") {
    return {
      display: "inline-flex",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: "0.375rem",
      padding: "0.25rem 0.75rem",
      borderRadius: "var(--radius-pill, 999px)",
      fontSize: "0.8125rem",
      fontWeight: 600,
      lineHeight: 1.3,
      backgroundColor: "var(--teal-pale, #CEEDEA)",
      border: "1px solid var(--teal-light, #68BDB0)",
      color: "var(--voice-primary, #034F46)",
    };
  }
  return {
    display: "inline-flex",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: "0.375rem",
    padding: "0.25rem 0.75rem",
    borderRadius: "var(--radius-pill, 999px)",
    fontSize: "0.8125rem",
    fontWeight: 600,
    lineHeight: 1.3,
    backgroundColor: "var(--lavender-soft, #FAF1FF)",
    border: "1px solid var(--lavender, #F4E1FF)",
    color: "var(--text-primary, #1A1A1A)",
  };
}

function getWisprInputStyle(
  hasError = false,
  isNumeric = false,
): CSSProperties {
  return {
    backgroundColor: hasError
      ? "var(--danger-bg, #FEECEB)"
      : "var(--surface, #FFFFFF)",
    border: hasError
      ? "1.5px solid var(--kg-danger-border, #D9655C)"
      : "1px solid var(--border, #E3E0D9)",
    borderRadius: "var(--radius-input, 8px)",
    color: "var(--text-primary, #1A1A1A)",
    ...(isNumeric ? { fontVariantNumeric: "tabular-nums" } : {}),
  };
}

type WisprButtonVariant = "primary" | "confirm" | "secondary" | "subtle";

function getWisprButtonStyle(
  variant: WisprButtonVariant,
  disabled = false,
): CSSProperties {
  const base: CSSProperties = {
    borderRadius: "var(--radius-button, 8px)",
    minHeight: "var(--button-height, 44px)",
    fontWeight: 600,
    boxShadow: "none",
  };

  if (disabled) {
    return {
      ...base,
      backgroundColor: "var(--card, #F5F4F0)",
      color: "var(--text-muted, #706E68)",
      border: "1px solid var(--border, #E3E0D9)",
      cursor: "not-allowed",
    };
  }

  switch (variant) {
    case "confirm":
      return {
        ...base,
        backgroundColor: "var(--voice-primary, #034F46)",
        color: "var(--primary-text, #FFFFFF)",
        border: "1px solid var(--voice-primary, #034F46)",
        boxShadow: "0 2px 8px rgba(3, 79, 70, 0.22)",
      };
    case "primary":
      return {
        ...base,
        backgroundColor: "var(--primary, #1A1A1A)",
        color: "var(--primary-text, #FFFFFF)",
        border: "1px solid var(--primary, #1A1A1A)",
      };
    case "subtle":
      return {
        ...base,
        backgroundColor: "var(--secondary, #EEEBE3)",
        color: "var(--text-primary, #1A1A1A)",
        border: "1px solid var(--border, #E3E0D9)",
      };
    case "secondary":
      return {
        ...base,
        backgroundColor: "var(--surface, #FFFFFF)",
        color: "var(--text-primary, #1A1A1A)",
        border: "1px solid var(--border, #E3E0D9)",
      };
  }
}

/** Supported workflow presets handled by `SharedDraftReview`. */
export type DraftFlowPreset =
  | "create_order"
  | "progress_expense_bundle"
  | "progress_added"
  | "delivery_classified"
  | "payment_received"
  | "payment_refunded"
  | "expense_recorded"
  | "work_time_recorded"
  | "discrepancy_noted";

/** Input session descriptor configuring `SharedDraftReview`. */
export interface DraftSessionInput {
  preset: DraftFlowPreset;
  targetOrder?: OrderWithSummary | null;
  correctTargetEvent?: WorkEventDTO | null;
  prefillOperations?: ConfirmedOperation[];
  rawTranscript?: string | null;
  saveTranscript?: boolean;
  startInReview?: boolean;
}

/** Props for the reusable two-step `SharedDraftReview` confirmation modal. */
export interface SharedDraftReviewProps {
  locale: SupportedLocale;
  orders: readonly OrderWithSummary[];
  activeOrder: OrderWithSummary | null;
  session: DraftSessionInput;
  onSaved: (result: {
    order: OrderHeader;
    summary: OrderReconciliationSummary;
    warnings: WarningDTO[];
    message: string;
  }) => void;
  onRefreshWorkspace: () => Promise<void>;
  onCancel: () => void;
}

type ReviewStep = "edit" | "review";

interface DraftFormValues {
  selectedOrderId: string;
  workType: string;
  unit: UnitKey;
  contractorAlias: string;
  quantity: string;
  unitRateRupees: string;
  deliveryDueDateIst: string;
  paymentDueDateIst: string;
  progressMode: "delta" | "cumulative_snapshot";
  includeExpense: boolean;
  expenseAmountRupees: string;
  expenseNote: string;
  deliveredQty: string;
  acceptedQty: string;
  reworkQty: string;
  rejectedQty: string;
  unaccountedQty: string;
  paymentKind: "advance" | "partial" | "final";
  amountRupees: string;
  durationMinutes: string;
  note: string;
}

type FieldErrorKey =
  | "selectedOrderId"
  | "workType"
  | "unit"
  | "quantity"
  | "unitRate"
  | "deliveryDueDate"
  | "paymentDueDate"
  | "expenseAmount"
  | "deliveredQty"
  | "acceptedQty"
  | "reworkQty"
  | "rejectedQty"
  | "unaccountedQty"
  | "conservation"
  | "amount"
  | "durationMinutes"
  | "note";

type FieldErrorsMap = Partial<Record<FieldErrorKey, string>>;

interface StaleVersionState {
  message: string;
  serverVersion: number | null;
}

const CANONICAL_UNITS: readonly UnitKey[] = [
  "pair",
  "piece",
  "dozen",
  "bundle",
] as const;

const PAYMENT_RECEIVED_KINDS: readonly ("partial" | "advance" | "final")[] = [
  "partial",
  "advance",
  "final",
] as const;

const VALIDATION_SUBCODE_KEYS: ReadonlySet<string> = new Set<ValidationSubcodeKey>([
  "QUANTITY_CONSERVATION_ERROR",
  "REFUND_EXCEEDS_RECEIVED",
  "PROGRESS_EXCEEDS_ASSIGNED",
  "DECREASED_CUMULATIVE_PROGRESS",
  "INVALID_DECIMAL_SCALE",
  "OUT_OF_RANGE",
]);

const MAX_QTY = 1_000_000;
const MAX_UNIT_RATE_PAISE = 10_000_000;
const MAX_DURATION_MINUTES = 100_000;
const IST_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isCanonicalUnit(value: string): value is UnitKey {
  return (CANONICAL_UNITS as readonly string[]).includes(value);
}

function formatPaiseForInput(paise: number): string {
  const safe = Math.trunc(Math.abs(paise));
  const whole = Math.floor(safe / 100);
  const rem = safe % 100;
  return rem === 0 ? String(whole) : `${whole}.${String(rem).padStart(2, "0")}`;
}

function isValidIstDateString(raw: string): boolean {
  const match = IST_DATE_RE.exec(raw);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(dt.getTime()) &&
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function resolveEffectivePreset(session: DraftSessionInput): DraftFlowPreset {
  const target = session.correctTargetEvent;
  if (!target) {
    return session.preset;
  }
  switch (target.event_kind) {
    case "order_created":
    case "order_amended":
      return "create_order";
    case "progress_added":
      return "progress_added";
    case "delivery_classified":
      return "delivery_classified";
    case "payment_received":
      return "payment_received";
    case "payment_refunded":
      return "payment_refunded";
    case "expense_recorded":
      return "expense_recorded";
    case "work_time_recorded":
      return "work_time_recorded";
    case "discrepancy_noted":
      return "discrepancy_noted";
  }
}

function resolveInitialOrder(
  session: DraftSessionInput,
  orders: readonly OrderWithSummary[],
  activeOrder: OrderWithSummary | null,
): OrderWithSummary | null {
  if (session.correctTargetEvent) {
    const matched = orders.find(
      (item) => item.order.id === session.correctTargetEvent?.order_id,
    );
    if (matched) {
      return matched;
    }
  }
  if (session.targetOrder) {
    const matched = orders.find(
      (item) => item.order.id === session.targetOrder?.order.id,
    );
    return matched ?? session.targetOrder;
  }
  if (activeOrder) {
    return activeOrder;
  }
  return orders[0] ?? null;
}

function buildInitialFormValues(
  session: DraftSessionInput,
  effectivePreset: DraftFlowPreset,
  initialOrder: OrderWithSummary | null,
): DraftFormValues {
  const prefill = session.prefillOperations ?? [];
  const targetEvent = session.correctTargetEvent ?? null;

  const orderCreatedOp = prefill.find(
    (op): op is OrderCreatedOp => op.kind === "order_created",
  );
  const progressOp = prefill.find(
    (op): op is ProgressAddedOp => op.kind === "progress_added",
  );
  const expenseOp = prefill.find(
    (op): op is ExpenseRecordedOp => op.kind === "expense_recorded",
  );
  const deliveryOp = prefill.find(
    (op): op is DeliveryClassifiedOp => op.kind === "delivery_classified",
  );
  const paymentOp = prefill.find(
    (op): op is PaymentReceivedOp => op.kind === "payment_received",
  );
  const refundOp = prefill.find(
    (op): op is PaymentRefundedOp => op.kind === "payment_refunded",
  );
  const workTimeOp = prefill.find(
    (op): op is WorkTimeRecordedOp => op.kind === "work_time_recorded",
  );
  const discrepancyOp = prefill.find(
    (op): op is DiscrepancyNotedOp => op.kind === "discrepancy_noted",
  );

  // Order creation / correction defaults
  const rawWorkType =
    orderCreatedOp?.work_type ??
    (targetEvent?.event_kind === "order_created"
      ? initialOrder?.order.work_type
      : undefined) ??
    "stitching";
  const workType = rawWorkType.trim() || "stitching";

  const rawUnit =
    orderCreatedOp?.unit ??
    (targetEvent?.event_kind === "order_created"
      ? initialOrder?.order.unit
      : undefined) ??
    "pair";
  const normalizedUnit = rawUnit.trim().toLowerCase();
  const unit: UnitKey = isCanonicalUnit(normalizedUnit) ? normalizedUnit : "pair";

  const contractorAlias =
    orderCreatedOp?.contractor_alias ??
    (targetEvent?.event_kind === "order_created"
      ? initialOrder?.order.contractor_alias
      : undefined) ??
    "";

  const deliveryDueDateIst =
    orderCreatedOp?.delivery_due_date_ist ??
    (targetEvent?.event_kind === "order_created"
      ? initialOrder?.order.delivery_due_date_ist
      : undefined) ??
    "";

  const paymentDueDateIst =
    orderCreatedOp?.payment_due_date_ist ??
    (targetEvent?.event_kind === "order_created"
      ? initialOrder?.order.payment_due_date_ist
      : undefined) ??
    "";

  // Quantity defaults across create_order and progress presets
  let quantity = "";
  if (effectivePreset === "create_order") {
    const qtyVal =
      orderCreatedOp?.quantity ??
      (targetEvent?.event_kind === "order_created"
        ? targetEvent.quantity ?? initialOrder?.order.assigned_qty
        : null);
    if (typeof qtyVal === "number" && qtyVal > 0) {
      quantity = String(qtyVal);
    }
  } else if (
    effectivePreset === "progress_expense_bundle" ||
    effectivePreset === "progress_added"
  ) {
    const qtyVal =
      progressOp?.quantity ??
      (targetEvent?.event_kind === "progress_added" ? targetEvent.quantity : null);
    if (typeof qtyVal === "number" && qtyVal > 0) {
      quantity = String(qtyVal);
    }
  }

  const ratePaise =
    orderCreatedOp?.unit_rate_paise ??
    (targetEvent?.event_kind === "order_created"
      ? targetEvent.unit_rate_paise ?? initialOrder?.order.agreed_rate_paise
      : null);
  const unitRateRupees =
    typeof ratePaise === "number" && ratePaise > 0
      ? formatPaiseForInput(ratePaise)
      : "";

  // Delivery defaults
  const deliveredVal =
    deliveryOp?.delivered_qty ??
    (targetEvent?.event_kind === "delivery_classified"
      ? targetEvent.delivered_qty
      : null);
  const acceptedVal =
    deliveryOp?.accepted_qty ??
    (targetEvent?.event_kind === "delivery_classified"
      ? targetEvent.accepted_qty
      : null);
  const reworkVal =
    deliveryOp?.rework_qty ??
    (targetEvent?.event_kind === "delivery_classified"
      ? targetEvent.rework_qty
      : null);
  const rejectedVal =
    deliveryOp?.rejected_qty ??
    (targetEvent?.event_kind === "delivery_classified"
      ? targetEvent.rejected_qty
      : null);
  let unaccountedVal: number | null =
    deliveryOp?.unaccounted_qty ??
    (targetEvent?.event_kind === "delivery_classified"
      ? targetEvent.unaccounted_qty
      : null);
  if (
    unaccountedVal === null &&
    typeof deliveredVal === "number" &&
    typeof acceptedVal === "number"
  ) {
    const rem =
      deliveredVal - acceptedVal - (reworkVal ?? 0) - (rejectedVal ?? 0);
    if (rem >= 0) {
      unaccountedVal = rem;
    }
  }

  // Payment / Expense / Discrepancy rupee amount defaults
  let amountPaise: number | null = null;
  if (effectivePreset === "payment_received") {
    amountPaise =
      paymentOp?.amount_paise ??
      (targetEvent?.event_kind === "payment_received"
        ? targetEvent.amount_paise
        : null);
  } else if (effectivePreset === "payment_refunded") {
    amountPaise =
      refundOp?.amount_paise ??
      (targetEvent?.event_kind === "payment_refunded"
        ? targetEvent.amount_paise
        : null);
  } else if (effectivePreset === "expense_recorded") {
    amountPaise =
      expenseOp?.amount_paise ??
      (targetEvent?.event_kind === "expense_recorded"
        ? targetEvent.amount_paise
        : null);
  } else if (effectivePreset === "discrepancy_noted") {
    amountPaise =
      discrepancyOp?.amount_paise ??
      (targetEvent?.event_kind === "discrepancy_noted"
        ? targetEvent.amount_paise
        : null);
  }

  const rawPaymentKind =
    paymentOp?.payment_kind ??
    (targetEvent?.event_kind === "payment_received" &&
      targetEvent.payment_kind &&
      targetEvent.payment_kind !== "refund"
      ? targetEvent.payment_kind
      : undefined) ??
    "partial";

  const durationVal =
    workTimeOp?.duration_minutes ??
    (targetEvent?.event_kind === "work_time_recorded"
      ? targetEvent.duration_minutes
      : null);

  const primaryNote =
    (effectivePreset === "create_order"
      ? orderCreatedOp?.note
      : effectivePreset === "progress_expense_bundle" ||
        effectivePreset === "progress_added"
        ? progressOp?.note
        : effectivePreset === "delivery_classified"
          ? deliveryOp?.note
          : effectivePreset === "payment_received"
            ? paymentOp?.note
            : effectivePreset === "payment_refunded"
              ? refundOp?.note
              : effectivePreset === "expense_recorded"
                ? expenseOp?.note
                : effectivePreset === "work_time_recorded"
                  ? workTimeOp?.note
                  : discrepancyOp?.note) ??
    targetEvent?.note ??
    "";

  const includeExpense =
    effectivePreset === "progress_expense_bundle" &&
    !targetEvent &&
    expenseOp !== undefined;

  return {
    selectedOrderId: initialOrder?.order.id ?? "",
    workType,
    unit,
    contractorAlias,
    quantity,
    unitRateRupees,
    deliveryDueDateIst,
    paymentDueDateIst,
    progressMode: progressOp?.mode ?? "delta",
    includeExpense,
    expenseAmountRupees:
      expenseOp && expenseOp.amount_paise > 0
        ? formatPaiseForInput(expenseOp.amount_paise)
        : "",
    expenseNote: expenseOp?.note ?? "",
    deliveredQty:
      typeof deliveredVal === "number" && deliveredVal > 0
        ? String(deliveredVal)
        : "",
    acceptedQty:
      typeof acceptedVal === "number" && acceptedVal >= 0
        ? String(acceptedVal)
        : "",
    reworkQty:
      typeof reworkVal === "number" && reworkVal >= 0
        ? String(reworkVal)
        : "0",
    rejectedQty:
      typeof rejectedVal === "number" && rejectedVal >= 0
        ? String(rejectedVal)
        : "0",
    unaccountedQty:
      typeof unaccountedVal === "number" && unaccountedVal >= 0
        ? String(unaccountedVal)
        : "0",
    paymentKind: rawPaymentKind,
    amountRupees:
      typeof amountPaise === "number" && amountPaise > 0
        ? formatPaiseForInput(amountPaise)
        : "",
    durationMinutes:
      typeof durationVal === "number" && durationVal > 0
        ? String(durationVal)
        : "",
    note: primaryNote,
  };
}

function getRupeeParseErrorMessage(
  reason: "empty" | "invalid_format" | "invalid_scale" | "out_of_range",
  copy: PassbookCopy,
): string {
  switch (reason) {
    case "empty":
      return copy.common.requiredField;
    case "invalid_scale":
      return copy.draftReview.validationSubcodes.INVALID_DECIMAL_SCALE;
    case "out_of_range":
      return copy.draftReview.validationSubcodes.OUT_OF_RANGE;
    case "invalid_format":
      return copy.draftReview.genericValidationError;
  }
}

function getIntParseErrorMessage(
  reason: "empty" | "invalid" | "out_of_range",
  copy: PassbookCopy,
): string {
  switch (reason) {
    case "empty":
      return copy.common.requiredField;
    case "out_of_range":
      return copy.draftReview.validationSubcodes.OUT_OF_RANGE;
    case "invalid":
      return copy.draftReview.genericValidationError;
  }
}

function buildAndValidateOperations(
  values: DraftFormValues,
  effectivePreset: DraftFlowPreset,
  isCorrection: boolean,
  copy: PassbookCopy,
):
  | { ok: true; operations: ConfirmedOperation[] }
  | { ok: false; fieldErrors: FieldErrorsMap } {
  const fieldErrors: FieldErrorsMap = {};
  const trimmedNote = values.note.trim();

  if (effectivePreset !== "create_order" && !values.selectedOrderId) {
    fieldErrors.selectedOrderId = copy.common.requiredField;
  }

  switch (effectivePreset) {
    case "create_order": {
      const workType = values.workType.trim();
      if (!workType) {
        fieldErrors.workType = copy.common.requiredField;
      }

      const qtyRes = parsePositiveIntInput(values.quantity, {
        min: 1,
        max: MAX_QTY,
      });
      if (!qtyRes.ok) {
        fieldErrors.quantity = getIntParseErrorMessage(qtyRes.reason, copy);
      }

      const rateRes = parseRupeesInputToPaise(values.unitRateRupees);
      if (!rateRes.ok) {
        fieldErrors.unitRate = getRupeeParseErrorMessage(rateRes.reason, copy);
      } else if (rateRes.paise > MAX_UNIT_RATE_PAISE) {
        fieldErrors.unitRate = copy.draftReview.validationSubcodes.OUT_OF_RANGE;
      }

      const deliveryDue = values.deliveryDueDateIst.trim();
      if (deliveryDue && !isValidIstDateString(deliveryDue)) {
        fieldErrors.deliveryDueDate = copy.draftReview.genericValidationError;
      }

      const paymentDue = values.paymentDueDateIst.trim();
      if (paymentDue && !isValidIstDateString(paymentDue)) {
        fieldErrors.paymentDueDate = copy.draftReview.genericValidationError;
      }

      if (Object.keys(fieldErrors).length > 0 || !qtyRes.ok || !rateRes.ok) {
        return { ok: false, fieldErrors };
      }

      const op: OrderCreatedOp = {
        kind: "order_created",
        work_type: workType,
        unit: values.unit,
        quantity: qtyRes.value,
        unit_rate_paise: rateRes.paise,
        contractor_alias: values.contractorAlias.trim() || null,
        delivery_due_date_ist: deliveryDue || null,
        payment_due_date_ist: paymentDue || null,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "progress_added":
    case "progress_expense_bundle": {
      const qtyRes = parsePositiveIntInput(values.quantity, {
        min: 1,
        max: MAX_QTY,
      });
      if (!qtyRes.ok) {
        fieldErrors.quantity = getIntParseErrorMessage(qtyRes.reason, copy);
      }

      const includeExpense =
        effectivePreset === "progress_expense_bundle" &&
        !isCorrection &&
        values.includeExpense;

      let expensePaise: number | null = null;
      if (includeExpense) {
        const expRes = parseRupeesInputToPaise(values.expenseAmountRupees);
        if (!expRes.ok) {
          fieldErrors.expenseAmount = getRupeeParseErrorMessage(
            expRes.reason,
            copy,
          );
        } else {
          expensePaise = expRes.paise;
        }
      }

      if (Object.keys(fieldErrors).length > 0 || !qtyRes.ok) {
        return { ok: false, fieldErrors };
      }

      const progressOp: ProgressAddedOp = {
        kind: "progress_added",
        mode: isCorrection ? "delta" : values.progressMode,
        quantity: qtyRes.value,
        note: trimmedNote || null,
      };

      const operations: ConfirmedOperation[] = [progressOp];
      if (includeExpense && expensePaise !== null) {
        const expOp: ExpenseRecordedOp = {
          kind: "expense_recorded",
          amount_paise: expensePaise,
          note: values.expenseNote.trim() || null,
        };
        operations.push(expOp);
      }

      return { ok: true, operations };
    }

    case "delivery_classified": {
      const deliveredRes = parsePositiveIntInput(values.deliveredQty, {
        min: 1,
        max: MAX_QTY,
      });
      if (!deliveredRes.ok) {
        fieldErrors.deliveredQty = getIntParseErrorMessage(
          deliveredRes.reason,
          copy,
        );
      }

      const acceptedRes = parsePositiveIntInput(values.acceptedQty, {
        min: 0,
        max: MAX_QTY,
      });
      if (!acceptedRes.ok) {
        fieldErrors.acceptedQty = getIntParseErrorMessage(
          acceptedRes.reason,
          copy,
        );
      }

      const reworkRes = parsePositiveIntInput(values.reworkQty, {
        min: 0,
        max: MAX_QTY,
      });
      if (!reworkRes.ok) {
        fieldErrors.reworkQty = getIntParseErrorMessage(reworkRes.reason, copy);
      }

      const rejectedRes = parsePositiveIntInput(values.rejectedQty, {
        min: 0,
        max: MAX_QTY,
      });
      if (!rejectedRes.ok) {
        fieldErrors.rejectedQty = getIntParseErrorMessage(
          rejectedRes.reason,
          copy,
        );
      }

      const unaccountedRes = parsePositiveIntInput(values.unaccountedQty, {
        min: 0,
        max: MAX_QTY,
      });
      if (!unaccountedRes.ok) {
        fieldErrors.unaccountedQty = getIntParseErrorMessage(
          unaccountedRes.reason,
          copy,
        );
      }

      if (
        !deliveredRes.ok ||
        !acceptedRes.ok ||
        !reworkRes.ok ||
        !rejectedRes.ok ||
        !unaccountedRes.ok
      ) {
        return { ok: false, fieldErrors };
      }

      // Pure piece-count physical conservation equality check (not financial math).
      const classifiedSum =
        acceptedRes.value +
        reworkRes.value +
        rejectedRes.value +
        unaccountedRes.value;
      if (classifiedSum !== deliveredRes.value) {
        fieldErrors.conservation =
          copy.draftReview.validationSubcodes.QUANTITY_CONSERVATION_ERROR;
        fieldErrors.unaccountedQty =
          copy.draftReview.validationSubcodes.QUANTITY_CONSERVATION_ERROR;
      }

      if (Object.keys(fieldErrors).length > 0) {
        return { ok: false, fieldErrors };
      }

      const op: DeliveryClassifiedOp = {
        kind: "delivery_classified",
        delivered_qty: deliveredRes.value,
        accepted_qty: acceptedRes.value,
        rework_qty: reworkRes.value,
        rejected_qty: rejectedRes.value,
        unaccounted_qty: unaccountedRes.value,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "payment_received": {
      const amountRes = parseRupeesInputToPaise(values.amountRupees);
      if (!amountRes.ok) {
        fieldErrors.amount = getRupeeParseErrorMessage(amountRes.reason, copy);
      }
      if (Object.keys(fieldErrors).length > 0 || !amountRes.ok) {
        return { ok: false, fieldErrors };
      }
      const op: PaymentReceivedOp = {
        kind: "payment_received",
        payment_kind: values.paymentKind,
        amount_paise: amountRes.paise,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "payment_refunded": {
      const amountRes = parseRupeesInputToPaise(values.amountRupees);
      if (!amountRes.ok) {
        fieldErrors.amount = getRupeeParseErrorMessage(amountRes.reason, copy);
      }
      if (Object.keys(fieldErrors).length > 0 || !amountRes.ok) {
        return { ok: false, fieldErrors };
      }
      const op: PaymentRefundedOp = {
        kind: "payment_refunded",
        payment_kind: "refund",
        amount_paise: amountRes.paise,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "expense_recorded": {
      const amountRes = parseRupeesInputToPaise(values.amountRupees);
      if (!amountRes.ok) {
        fieldErrors.amount = getRupeeParseErrorMessage(amountRes.reason, copy);
      }
      if (Object.keys(fieldErrors).length > 0 || !amountRes.ok) {
        return { ok: false, fieldErrors };
      }
      const op: ExpenseRecordedOp = {
        kind: "expense_recorded",
        amount_paise: amountRes.paise,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "work_time_recorded": {
      const durRes = parsePositiveIntInput(values.durationMinutes, {
        min: 1,
        max: MAX_DURATION_MINUTES,
      });
      if (!durRes.ok) {
        fieldErrors.durationMinutes = getIntParseErrorMessage(
          durRes.reason,
          copy,
        );
      }
      if (Object.keys(fieldErrors).length > 0 || !durRes.ok) {
        return { ok: false, fieldErrors };
      }
      const op: WorkTimeRecordedOp = {
        kind: "work_time_recorded",
        duration_minutes: durRes.value,
        note: trimmedNote || null,
      };
      return { ok: true, operations: [op] };
    }

    case "discrepancy_noted": {
      let amountPaise: number | null = null;
      if (values.amountRupees.trim().length > 0) {
        const amountRes = parseRupeesInputToPaise(values.amountRupees);
        if (!amountRes.ok) {
          fieldErrors.amount = getRupeeParseErrorMessage(
            amountRes.reason,
            copy,
          );
        } else {
          amountPaise = amountRes.paise;
        }
      }
      if (!trimmedNote) {
        fieldErrors.note = copy.common.requiredField;
      }
      if (Object.keys(fieldErrors).length > 0) {
        return { ok: false, fieldErrors };
      }
      const op: DiscrepancyNotedOp = {
        kind: "discrepancy_noted",
        amount_paise: amountPaise,
        note: trimmedNote,
      };
      return { ok: true, operations: [op] };
    }
  }
}

function mapServerValidationErrors(
  error: ApiClientError,
  effectivePreset: DraftFlowPreset,
  copy: PassbookCopy,
): { fieldErrors: FieldErrorsMap; bannerMessage: string | null } {
  const extracted = extractFieldErrors(error);
  const fieldErrors: FieldErrorsMap = {};
  const unmappedMessages: string[] = [];

  for (const [rawField, info] of Object.entries(extracted)) {
    const localized = VALIDATION_SUBCODE_KEYS.has(info.subcode)
      ? copy.draftReview.validationSubcodes[info.subcode as ValidationSubcodeKey]
      : info.message || copy.draftReview.genericValidationError;

    const leaf = rawField.split(".").pop() ?? rawField;
    if (leaf === "work_type") {
      fieldErrors.workType = localized;
    } else if (leaf === "unit") {
      fieldErrors.unit = localized;
    } else if (leaf === "quantity") {
      fieldErrors.quantity = localized;
    } else if (leaf === "unit_rate_paise") {
      fieldErrors.unitRate = localized;
    } else if (leaf === "delivery_due_date_ist") {
      fieldErrors.deliveryDueDate = localized;
    } else if (leaf === "payment_due_date_ist") {
      fieldErrors.paymentDueDate = localized;
    } else if (leaf === "delivered_qty") {
      fieldErrors.deliveredQty = localized;
    } else if (leaf === "accepted_qty") {
      fieldErrors.acceptedQty = localized;
    } else if (leaf === "rework_qty") {
      fieldErrors.reworkQty = localized;
    } else if (leaf === "rejected_qty") {
      fieldErrors.rejectedQty = localized;
    } else if (leaf === "unaccounted_qty") {
      fieldErrors.unaccountedQty = localized;
    } else if (leaf === "duration_minutes") {
      fieldErrors.durationMinutes = localized;
    } else if (leaf === "note") {
      fieldErrors.note = localized;
    } else if (leaf === "amount_paise") {
      if (
        effectivePreset === "progress_expense_bundle" &&
        rawField.includes("operations.1")
      ) {
        fieldErrors.expenseAmount = localized;
      } else {
        fieldErrors.amount = localized;
      }
    } else if (info.subcode === "QUANTITY_CONSERVATION_ERROR") {
      fieldErrors.conservation = localized;
      fieldErrors.unaccountedQty = localized;
    } else {
      unmappedMessages.push(localized);
    }
  }

  return {
    fieldErrors,
    bannerMessage:
      unmappedMessages[0] ??
      (Object.keys(fieldErrors).length === 0 ? error.message : null),
  };
}

/**
 * Reusable two-step (`edit` -> `review`) draft review & confirmation modal
 * shared across all 9 KaamGawah ledger presets and superseding event corrections.
 *
 * Enforces ADR-003 (zero UI balance arithmetic) and ADR-006 (idempotency-key
 * preservation across transient retries, rotation only on active edit/correct,
 * and deliberate user refresh on `409 STALE_VERSION`).
 */
export function SharedDraftReview({
  locale,
  orders,
  activeOrder,
  session,
  onSaved,
  onRefreshWorkspace,
  onCancel,
}: SharedDraftReviewProps) {
  const idPrefix = useId();
  const titleId = `${idPrefix}-title`;
  const copy = getPassbookCopy(locale);

  const isCorrection = Boolean(session.correctTargetEvent);
  const effectivePreset = resolveEffectivePreset(session);
  const initialOrder = resolveInitialOrder(session, orders, activeOrder);

  const [formValues, setFormValues] = useState<DraftFormValues>(() =>
    buildInitialFormValues(session, effectivePreset, initialOrder),
  );

  const [initialSetup] = useState<{
    step: ReviewStep;
    operations: ConfirmedOperation[] | null;
    expectedOrderVersion: number | null;
  }>(() => {
    const initialVals = buildInitialFormValues(
      session,
      effectivePreset,
      initialOrder,
    );
    const shouldStartReview = Boolean(
      session.startInReview &&
      session.prefillOperations &&
      session.prefillOperations.length > 0,
    );
    const validation = shouldStartReview
      ? buildAndValidateOperations(
        initialVals,
        effectivePreset,
        isCorrection,
        copy,
      )
      : null;

    if (shouldStartReview && validation?.ok) {
      return {
        step: "review",
        operations: validation.operations,
        expectedOrderVersion:
          effectivePreset === "create_order" && !isCorrection
            ? null
            : (initialOrder?.order.version ?? null),
      };
    }

    return {
      step: "edit",
      operations: null,
      expectedOrderVersion:
        effectivePreset === "create_order" && !isCorrection
          ? null
          : (initialOrder?.order.version ?? null),
    };
  });

  const [step, setStep] = useState<ReviewStep>(initialSetup.step);
  const [reviewedOperations, setReviewedOperations] = useState<
    ConfirmedOperation[] | null
  >(initialSetup.operations);
  const [expectedOrderVersion, setExpectedOrderVersion] = useState<
    number | null
  >(initialSetup.expectedOrderVersion);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createClientIdempotencyKey("kg"),
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrorsMap>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [staleVersionError, setStaleVersionError] =
    useState<StaleVersionState | null>(null);
  const [supersededError, setSupersededError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRefreshingBatch, setIsRefreshingBatch] = useState<boolean>(false);
  const [awaitingRefreshSync, setAwaitingRefreshSync] =
    useState<boolean>(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inFlightAbortRef = useRef<AbortController | null>(null);
  const previousStepRef = useRef<"edit" | "review">(step);

  const selectedOrder =
    orders.find((item) => item.order.id === formValues.selectedOrderId) ??
    (session.targetOrder?.order.id === formValues.selectedOrderId
      ? session.targetOrder
      : null) ??
    (activeOrder?.order.id === formValues.selectedOrderId ? activeOrder : null);

  useModalFocus({
    isOpen: true,
    containerRef: dialogRef,
    onClose: onCancel,
    canDismiss: !isSaving && !isRefreshingBatch,
  });

  useEffect(() => {
    return () => {
      inFlightAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (previousStepRef.current !== step) {
      previousStepRef.current = step;
      dialogRef.current?.focus({ preventScroll: true });
    }
  }, [step]);

  // Detect background batch changes while reviewing so stale facts trigger fresh review
  useEffect(() => {
    if (
      step !== "review" ||
      awaitingRefreshSync ||
      isSaving ||
      staleVersionError ||
      expectedOrderVersion === null ||
      effectivePreset === "create_order"
    ) {
      return;
    }
    const latestOrder = orders.find((item) => item.order.id === formValues.selectedOrderId);
    if (latestOrder && latestOrder.order.version !== expectedOrderVersion) {
      setStaleVersionError({
        message: copy.draftReview.staleVersionBody,
        serverVersion: latestOrder.order.version,
      });
    }
  }, [
    step,
    awaitingRefreshSync,
    isSaving,
    staleVersionError,
    expectedOrderVersion,
    effectivePreset,
    orders,
    formValues.selectedOrderId,
    copy.draftReview.staleVersionBody,
  ]);

  // Update expectedOrderVersion ONLY after the user deliberately clicked Refresh.
  useEffect(() => {
    if (!awaitingRefreshSync) {
      return;
    }
    const latestOrder =
      orders.find((item) => item.order.id === formValues.selectedOrderId) ??
      (activeOrder?.order.id === formValues.selectedOrderId
        ? activeOrder
        : null);
    const nextVersion =
      latestOrder?.order.version ??
      staleVersionError?.serverVersion ??
      expectedOrderVersion;
    setExpectedOrderVersion(nextVersion);
    setIdempotencyKey(createClientIdempotencyKey("kg"));
    setStaleVersionError(null);
    setSupersededError(null);
    setSubmitError(null);
    setAwaitingRefreshSync(false);
  }, [
    awaitingRefreshSync,
    orders,
    activeOrder,
    formValues.selectedOrderId,
    staleVersionError,
    expectedOrderVersion,
  ]);

  function markDraftEdited(): void {
    setIdempotencyKey(createClientIdempotencyKey("kg"));
    setSubmitError(null);
    setStaleVersionError(null);
    setSupersededError(null);
  }

  function updateField<K extends keyof DraftFormValues>(
    key: K,
    value: DraftFormValues[K],
  ): void {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (Object.keys(prev).length === 0) {
        return prev;
      }
      return {};
    });
    markDraftEdited();
  }

  function handleSelectOrderChange(nextOrderId: string): void {
    const nextOrder = orders.find((item) => item.order.id === nextOrderId);
    setFormValues((prev) => ({ ...prev, selectedOrderId: nextOrderId }));
    setExpectedOrderVersion(nextOrder?.order.version ?? null);
    setFieldErrors({});
    markDraftEdited();
  }

  function handleContinueToReview(event: FormEvent): void {
    event.preventDefault();
    const validation = buildAndValidateOperations(
      formValues,
      effectivePreset,
      isCorrection,
      copy,
    );
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setSubmitError(copy.draftReview.genericValidationError);
      window.requestAnimationFrame(() => {
        const firstInvalid = dialogRef.current?.querySelector<HTMLElement>(
          '[aria-invalid="true"]',
        );
        firstInvalid?.focus();
      });
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setReviewedOperations(validation.operations);
    setStep("review");
  }

  function handleBackToEdit(): void {
    if (isSaving || isRefreshingBatch) {
      return;
    }
    setIdempotencyKey(createClientIdempotencyKey("kg"));
    setSubmitError(null);
    setStaleVersionError(null);
    setSupersededError(null);
    setStep("edit");
  }

  async function handleRefreshBatch(): Promise<void> {
    if (isRefreshingBatch || isSaving) {
      return;
    }
    setIsRefreshingBatch(true);
    try {
      await onRefreshWorkspace();
      setAwaitingRefreshSync(true);
    } catch {
      setSubmitError(copy.draftReview.failedSaveRetainedNote);
    } finally {
      setIsRefreshingBatch(false);
    }
  }

  async function handleConfirmAndSave(): Promise<void> {
    if (isSaving || isRefreshingBatch || staleVersionError) {
      return;
    }

    const validation = buildAndValidateOperations(
      formValues,
      effectivePreset,
      isCorrection,
      copy,
    );
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setSubmitError(copy.draftReview.genericValidationError);
      setStep("edit");
      return;
    }

    const opsToSubmit = validation.operations;
    setReviewedOperations(opsToSubmit);
    setIsSaving(true);
    setSubmitError(null);

    inFlightAbortRef.current?.abort();
    const controller = new AbortController();
    inFlightAbortRef.current = controller;

    if (session.correctTargetEvent) {
      const replacementOp = opsToSubmit[0];
      const versionToUse =
        expectedOrderVersion ?? selectedOrder?.order.version ?? 1;

      const result = await correctEvent(
        session.correctTargetEvent.id,
        {
          idempotency_key: idempotencyKey,
          expected_order_version: versionToUse,
          replacement_operation: replacementOp,
          confirmed_by_user: true,
        },
        controller.signal,
      );

      if (controller.signal.aborted) {
        return;
      }

      setIsSaving(false);
      if (result.ok) {
        const label = copy.eventKinds[result.data.new_event.event_kind];
        onSaved({
          order: result.data.order,
          summary: result.data.summary,
          warnings: result.data.warnings,
          message: `${copy.draftReview.savedOnServerPrefix}: ${label}`,
        });
        return;
      }

      handleApiFailure(result.error);
      return;
    }

    const isCreate = effectivePreset === "create_order";
    const result = await confirmEvents(
      {
        idempotency_key: idempotencyKey,
        ...(isCreate
          ? {}
          : {
            order_id: formValues.selectedOrderId,
            expected_order_version:
              expectedOrderVersion ?? selectedOrder?.order.version ?? null,
          }),
        operations: opsToSubmit,
        confirmed_by_user: true,
        save_transcript: Boolean(
          session.saveTranscript && session.rawTranscript,
        ),
        raw_transcript: session.rawTranscript ?? null,
      },
      controller.signal,
    );

    if (controller.signal.aborted) {
      return;
    }

    setIsSaving(false);
    if (result.ok) {
      const workLabel = formatWorkTypeLabel(
        result.data.order.work_type,
        locale,
      );
      onSaved({
        order: result.data.order,
        summary: result.data.summary,
        warnings: result.data.warnings,
        message: `${copy.draftReview.savedOnServerPrefix}: ${workLabel}`,
      });
      return;
    }

    handleApiFailure(result.error);
  }

  function handleApiFailure(error: ApiClientError): void {
    if (error.kind === "aborted") {
      return;
    }

    if (error.code === "STALE_VERSION") {
      const serverVer =
        typeof error.details.current_version === "number"
          ? error.details.current_version
          : null;
      setStaleVersionError({
        message: error.message,
        serverVersion: serverVer,
      });
      return;
    }

    if (error.code === "ALREADY_SUPERSEDED") {
      setSupersededError(error.message);
      return;
    }

    if (error.code === "VALIDATION_ERROR") {
      const mapped = mapServerValidationErrors(error, effectivePreset, copy);
      if (Object.keys(mapped.fieldErrors).length > 0) {
        setFieldErrors(mapped.fieldErrors);
        setSubmitError(
          mapped.bannerMessage ?? copy.draftReview.genericValidationError,
        );
        setStep("edit");
        return;
      }
      setSubmitError(mapped.bannerMessage ?? error.message);
      return;
    }

    // Transient network/offline/500/409 conflict: preserve idempotencyKey & all draft values!
    setSubmitError(
      error.message
        ? `${error.message} ${copy.draftReview.failedSaveRetainedNote}`
        : copy.draftReview.failedSaveRetainedNote,
    );
  }

  const modeTitle = isCorrection
    ? copy.draftReview.modeTitles.correct
    : effectivePreset === "create_order"
      ? copy.draftReview.modeTitles.create
      : copy.draftReview.modeTitles.update;

  // Non-negative physical piece remainder for delivery classification helper
  const deliveryRemainderHint = (() => {
    if (effectivePreset !== "delivery_classified") {
      return null;
    }
    const del = parsePositiveIntInput(formValues.deliveredQty, {
      min: 1,
      max: MAX_QTY,
    });
    const acc = parsePositiveIntInput(formValues.acceptedQty, {
      min: 0,
      max: MAX_QTY,
    });
    const rew = parsePositiveIntInput(formValues.reworkQty, {
      min: 0,
      max: MAX_QTY,
    });
    const rej = parsePositiveIntInput(formValues.rejectedQty, {
      min: 0,
      max: MAX_QTY,
    });
    if (!del.ok || !acc.ok || !rew.ok || !rej.ok) {
      return null;
    }
    const rem = del.value - (acc.value + rew.value + rej.value);
    return rem >= 0 ? rem : null;
  })();

  function renderFieldHelpAndError(
    fieldKey: FieldErrorKey,
  ): { helpId: string; errorId: string; describedBy: string; errorText?: string } {
    const helpId = `${idPrefix}-${fieldKey}-help`;
    const errorId = `${idPrefix}-${fieldKey}-err`;
    const errorText = fieldErrors[fieldKey];
    return {
      helpId,
      errorId,
      describedBy: errorText ? `${helpId} ${errorId}` : helpId,
      errorText,
    };
  }

  function renderBatchSelector() {
    if (effectivePreset === "create_order") {
      return null;
    }

    if (orders.length === 0) {
      return (
        <StatusBanner
          tone="warning"
          locale={locale}
          role="alert"
          title={copy.workPassbook.emptyHeading}
          body={copy.workPassbook.emptyDescription}
        />
      );
    }

    if (isCorrection || orders.length === 1) {
      const target = selectedOrder ?? orders[0];
      const workLabel = formatWorkTypeLabel(target.order.work_type, locale);
      const unitLabel = formatUnitLabel(target.order.unit, locale);
      const alias = target.order.contractor_alias || copy.common.notSet;
      return (
        <div
          className="kg-card"
          style={{
            ...WISPR_CARD_WELL_STYLE,
            gap: "0.25rem",
          }}
        >
          <span
            className="kg-field-label"
            style={WISPR_SECTION_EYEBROW_STYLE}
          >
            {copy.draftReview.fields.batchOrder.label}
          </span>
          <p
            style={{
              fontWeight: 600,
              color: "var(--text-primary, #1A1A1A)",
              margin: 0,
            }}
          >
            {workLabel} — {alias} (
            <span className="kg-num">{target.order.assigned_qty}</span>{" "}
            {unitLabel})
          </p>
        </div>
      );
    }

    const selectId = `${idPrefix}-target-order`;
    const { helpId, errorId, describedBy, errorText } =
      renderFieldHelpAndError("selectedOrderId");

    return (
      <div className="kg-field">
        <label htmlFor={selectId} className="kg-field-label">
          {copy.draftReview.fields.batchOrder.label}
        </label>
        <select
          id={selectId}
          className="kg-select"
          style={getWisprInputStyle(Boolean(errorText))}
          value={formValues.selectedOrderId}
          aria-invalid={errorText ? "true" : undefined}
          aria-describedby={describedBy}
          onChange={(e) => handleSelectOrderChange(e.target.value)}
        >
          {orders.map(({ order }) => {
            const wLabel = formatWorkTypeLabel(order.work_type, locale);
            const uLabel = formatUnitLabel(order.unit, locale);
            const alias = order.contractor_alias || copy.common.notSet;
            return (
              <option key={order.id} value={order.id}>
                {wLabel} — {alias} ({order.assigned_qty} {uLabel})
              </option>
            );
          })}
        </select>
        <p id={helpId} className="kg-field-help">
          {copy.draftReview.fields.batchOrder.help}
        </p>
        {errorText ? (
          <p id={errorId} className="kg-field-error" role="alert">
            {errorText}
          </p>
        ) : null}
      </div>
    );
  }

  function renderNoteField(required = false) {
    const fieldCopy = required
      ? copy.draftReview.fields.discrepancyNote
      : copy.draftReview.fields.note;
    const inputId = `${idPrefix}-note`;
    const { helpId, errorId, describedBy, errorText } =
      renderFieldHelpAndError("note");

    return (
      <div className="kg-field">
        <label htmlFor={inputId} className="kg-field-label">
          {fieldCopy.label}
        </label>
        <input
          id={inputId}
          type="text"
          className="kg-input"
          style={getWisprInputStyle(Boolean(errorText))}
          value={formValues.note}
          placeholder={fieldCopy.placeholder}
          maxLength={500}
          aria-required={required ? "true" : undefined}
          aria-invalid={errorText ? "true" : undefined}
          aria-describedby={describedBy}
          onChange={(e) => updateField("note", e.target.value)}
        />
        <p id={helpId} className="kg-field-help">
          {fieldCopy.help}
        </p>
        {errorText ? (
          <p id={errorId} className="kg-field-error" role="alert">
            {errorText}
          </p>
        ) : null}
      </div>
    );
  }

  function renderEditFormBody() {
    switch (effectivePreset) {
      case "create_order": {
        const workTypeId = `${idPrefix}-work-type`;
        const unitId = `${idPrefix}-unit`;
        const aliasId = `${idPrefix}-contractor-alias`;
        const qtyId = `${idPrefix}-assigned-qty`;
        const rateId = `${idPrefix}-unit-rate`;
        const delDueId = `${idPrefix}-delivery-due`;
        const payDueId = `${idPrefix}-payment-due`;

        const wtMeta = renderFieldHelpAndError("workType");
        const unitMeta = renderFieldHelpAndError("unit");
        const qtyMeta = renderFieldHelpAndError("quantity");
        const rateMeta = renderFieldHelpAndError("unitRate");
        const delDueMeta = renderFieldHelpAndError("deliveryDueDate");
        const payDueMeta = renderFieldHelpAndError("paymentDueDate");

        return (
          <div className="kg-modal-body">
            <WorkTypePicker
              value={formValues.workType}
              onChange={(nextWorkType) => updateField("workType", nextWorkType)}
              locale={locale}
              label={copy.draftReview.fields.workType.label}
              helpText={copy.draftReview.fields.workType.help}
              errorText={wtMeta.errorText}
              invalid={Boolean(wtMeta.errorText)}
              idPrefix={workTypeId}
            />

            <div className="kg-field">
              <label htmlFor={unitId} className="kg-field-label">
                {copy.draftReview.fields.unit.label}
              </label>
              <select
                id={unitId}
                className="kg-select"
                style={getWisprInputStyle(Boolean(unitMeta.errorText))}
                value={formValues.unit}
                aria-invalid={unitMeta.errorText ? "true" : undefined}
                aria-describedby={unitMeta.describedBy}
                onChange={(e) =>
                  updateField("unit", e.target.value as UnitKey)
                }
              >
                {CANONICAL_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {copy.units[u]}
                  </option>
                ))}
              </select>
              <p id={unitMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.unit.help}
              </p>
              {unitMeta.errorText ? (
                <p id={unitMeta.errorId} className="kg-field-error" role="alert">
                  {unitMeta.errorText}
                </p>
              ) : null}
            </div>

            <div className="kg-form-grid">
              <div className="kg-field">
                <label htmlFor={qtyId} className="kg-field-label">
                  {copy.draftReview.fields.assignedQty.label}
                </label>
                <input
                  id={qtyId}
                  type="text"
                  inputMode="numeric"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(Boolean(qtyMeta.errorText), true)}
                  value={formValues.quantity}
                  placeholder={copy.draftReview.fields.assignedQty.placeholder}
                  aria-invalid={qtyMeta.errorText ? "true" : undefined}
                  aria-describedby={qtyMeta.describedBy}
                  onChange={(e) => updateField("quantity", e.target.value)}
                />
                <p id={qtyMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.assignedQty.help}
                </p>
                {qtyMeta.errorText ? (
                  <p id={qtyMeta.errorId} className="kg-field-error" role="alert">
                    {qtyMeta.errorText}
                  </p>
                ) : null}
              </div>

              <div className="kg-field">
                <label htmlFor={rateId} className="kg-field-label">
                  {copy.draftReview.fields.unitRateRupees.label}
                </label>
                <input
                  id={rateId}
                  type="text"
                  inputMode="decimal"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(Boolean(rateMeta.errorText), true)}
                  value={formValues.unitRateRupees}
                  placeholder={
                    copy.draftReview.fields.unitRateRupees.placeholder
                  }
                  aria-invalid={rateMeta.errorText ? "true" : undefined}
                  aria-describedby={rateMeta.describedBy}
                  onChange={(e) =>
                    updateField("unitRateRupees", e.target.value)
                  }
                />
                <p id={rateMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.unitRateRupees.help}
                </p>
                {rateMeta.errorText ? (
                  <p id={rateMeta.errorId} className="kg-field-error" role="alert">
                    {rateMeta.errorText}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="kg-field-help">{copy.draftReview.rateVsTotalNote}</p>

            <div className="kg-field">
              <label htmlFor={aliasId} className="kg-field-label">
                {copy.draftReview.fields.contractorAlias.label}
              </label>
              <input
                id={aliasId}
                type="text"
                className="kg-input"
                style={getWisprInputStyle(false)}
                value={formValues.contractorAlias}
                placeholder={
                  copy.draftReview.fields.contractorAlias.placeholder
                }
                maxLength={120}
                aria-describedby={`${idPrefix}-alias-help`}
                onChange={(e) => updateField("contractorAlias", e.target.value)}
              />
              <p id={`${idPrefix}-alias-help`} className="kg-field-help">
                {copy.draftReview.fields.contractorAlias.help}
              </p>
            </div>

            <div className="kg-form-grid">
              <div className="kg-field">
                <label htmlFor={delDueId} className="kg-field-label">
                  {copy.draftReview.fields.deliveryDueDateIst.label}
                </label>
                <input
                  id={delDueId}
                  type="date"
                  className="kg-input"
                  style={getWisprInputStyle(Boolean(delDueMeta.errorText), true)}
                  value={formValues.deliveryDueDateIst}
                  aria-invalid={delDueMeta.errorText ? "true" : undefined}
                  aria-describedby={delDueMeta.describedBy}
                  onChange={(e) =>
                    updateField("deliveryDueDateIst", e.target.value)
                  }
                />
                <p id={delDueMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.deliveryDueDateIst.help}
                </p>
                {delDueMeta.errorText ? (
                  <p
                    id={delDueMeta.errorId}
                    className="kg-field-error"
                    role="alert"
                  >
                    {delDueMeta.errorText}
                  </p>
                ) : null}
              </div>

              <div className="kg-field">
                <label htmlFor={payDueId} className="kg-field-label">
                  {copy.draftReview.fields.paymentDueDateIst.label}
                </label>
                <input
                  id={payDueId}
                  type="date"
                  className="kg-input"
                  style={getWisprInputStyle(Boolean(payDueMeta.errorText), true)}
                  value={formValues.paymentDueDateIst}
                  aria-invalid={payDueMeta.errorText ? "true" : undefined}
                  aria-describedby={payDueMeta.describedBy}
                  onChange={(e) =>
                    updateField("paymentDueDateIst", e.target.value)
                  }
                />
                <p id={payDueMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.paymentDueDateIst.help}
                </p>
                {payDueMeta.errorText ? (
                  <p
                    id={payDueMeta.errorId}
                    className="kg-field-error"
                    role="alert"
                  >
                    {payDueMeta.errorText}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="kg-field-help">
              {copy.draftReview.optionalDueDateNote}
            </p>

            {renderNoteField(false)}
          </div>
        );
      }

      case "progress_added":
      case "progress_expense_bundle": {
        const modeId = `${idPrefix}-progress-mode`;
        const qtyId = `${idPrefix}-progress-qty`;
        const expCheckId = `${idPrefix}-include-expense`;
        const expAmtId = `${idPrefix}-expense-amt`;
        const expNoteId = `${idPrefix}-expense-note`;

        const qtyMeta = renderFieldHelpAndError("quantity");
        const expAmtMeta = renderFieldHelpAndError("expenseAmount");
        const showExpenseSection =
          effectivePreset === "progress_expense_bundle" && !isCorrection;

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            {!isCorrection ? (
              <div className="kg-field">
                <label htmlFor={modeId} className="kg-field-label">
                  {copy.draftReview.fields.progressMode.label}
                </label>
                <select
                  id={modeId}
                  className="kg-select"
                  style={getWisprInputStyle(false)}
                  value={formValues.progressMode}
                  aria-describedby={`${idPrefix}-progress-mode-help`}
                  onChange={(e) =>
                    updateField(
                      "progressMode",
                      e.target.value as "delta" | "cumulative_snapshot",
                    )
                  }
                >
                  <option value="delta">
                    {copy.draftReview.fields.progressMode.deltaOption}
                  </option>
                  <option value="cumulative_snapshot">
                    {copy.draftReview.fields.progressMode.cumulativeOption}
                  </option>
                </select>
                <p id={`${idPrefix}-progress-mode-help`} className="kg-field-help">
                  {copy.draftReview.deltaVsCumulativeNote}
                </p>
              </div>
            ) : null}

            <div className="kg-field">
              <label htmlFor={qtyId} className="kg-field-label">
                {copy.draftReview.fields.progressQty.label}
              </label>
              <input
                id={qtyId}
                type="text"
                inputMode="numeric"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(qtyMeta.errorText), true)}
                value={formValues.quantity}
                placeholder={copy.draftReview.fields.progressQty.placeholder}
                aria-invalid={qtyMeta.errorText ? "true" : undefined}
                aria-describedby={qtyMeta.describedBy}
                onChange={(e) => updateField("quantity", e.target.value)}
              />
              <p id={qtyMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.progressQty.help}
              </p>
              {qtyMeta.errorText ? (
                <p id={qtyMeta.errorId} className="kg-field-error" role="alert">
                  {qtyMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(false)}

            {showExpenseSection ? (
              <div className="kg-card" style={WISPR_CARD_WELL_STYLE}>
                <label
                  htmlFor={expCheckId}
                  className="kg-checkbox-row"
                  style={{
                    backgroundColor: "var(--surface, #FFFFFF)",
                    border: "1px solid var(--border, #E3E0D9)",
                    borderRadius: "var(--radius-input, 8px)",
                    color: "var(--text-primary, #1A1A1A)",
                  }}
                >
                  <input
                    id={expCheckId}
                    type="checkbox"
                    checked={formValues.includeExpense}
                    style={{ accentColor: "var(--voice-primary, #034F46)" }}
                    onChange={(e) =>
                      updateField("includeExpense", e.target.checked)
                    }
                  />
                  <span>{copy.draftReview.fields.includeExpenseToggle}</span>
                </label>
                <p className="kg-field-help">
                  {copy.draftReview.optionalExpenseBundleNote}
                </p>

                {formValues.includeExpense ? (
                  <div className="kg-form-grid">
                    <div className="kg-field">
                      <label htmlFor={expAmtId} className="kg-field-label">
                        {copy.draftReview.fields.expenseAmountRupees.label}
                      </label>
                      <input
                        id={expAmtId}
                        type="text"
                        inputMode="decimal"
                        className="kg-input kg-num"
                        style={getWisprInputStyle(
                          Boolean(expAmtMeta.errorText),
                          true,
                        )}
                        value={formValues.expenseAmountRupees}
                        placeholder={
                          copy.draftReview.fields.expenseAmountRupees
                            .placeholder
                        }
                        aria-invalid={expAmtMeta.errorText ? "true" : undefined}
                        aria-describedby={expAmtMeta.describedBy}
                        onChange={(e) =>
                          updateField("expenseAmountRupees", e.target.value)
                        }
                      />
                      <p id={expAmtMeta.helpId} className="kg-field-help">
                        {copy.draftReview.fields.expenseAmountRupees.help}
                      </p>
                      {expAmtMeta.errorText ? (
                        <p
                          id={expAmtMeta.errorId}
                          className="kg-field-error"
                          role="alert"
                        >
                          {expAmtMeta.errorText}
                        </p>
                      ) : null}
                    </div>

                    <div className="kg-field">
                      <label htmlFor={expNoteId} className="kg-field-label">
                        {copy.draftReview.fields.expenseNote.label}
                      </label>
                      <input
                        id={expNoteId}
                        type="text"
                        className="kg-input"
                        style={getWisprInputStyle(false)}
                        value={formValues.expenseNote}
                        placeholder={
                          copy.draftReview.fields.expenseNote.placeholder
                        }
                        maxLength={240}
                        aria-describedby={`${idPrefix}-exp-note-help`}
                        onChange={(e) =>
                          updateField("expenseNote", e.target.value)
                        }
                      />
                      <p
                        id={`${idPrefix}-exp-note-help`}
                        className="kg-field-help"
                      >
                        {copy.draftReview.fields.expenseNote.help}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      }

      case "delivery_classified": {
        const delId = `${idPrefix}-delivered-qty`;
        const accId = `${idPrefix}-accepted-qty`;
        const rewId = `${idPrefix}-rework-qty`;
        const rejId = `${idPrefix}-rejected-qty`;
        const unaId = `${idPrefix}-unaccounted-qty`;

        const delMeta = renderFieldHelpAndError("deliveredQty");
        const accMeta = renderFieldHelpAndError("acceptedQty");
        const rewMeta = renderFieldHelpAndError("reworkQty");
        const rejMeta = renderFieldHelpAndError("rejectedQty");
        const unaMeta = renderFieldHelpAndError("unaccountedQty");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <StatusBanner
              tone={fieldErrors.conservation ? "warning" : "info"}
              locale={locale}
              role={fieldErrors.conservation ? "alert" : "status"}
              title={copy.draftReview.conservationReminder}
              body={fieldErrors.conservation}
            />

            <div className="kg-field">
              <label htmlFor={delId} className="kg-field-label">
                {copy.draftReview.fields.deliveredQty.label}
              </label>
              <input
                id={delId}
                type="text"
                inputMode="numeric"
                className="kg-input kg-num"
                style={getWisprInputStyle(
                  Boolean(delMeta.errorText || fieldErrors.conservation),
                  true,
                )}
                value={formValues.deliveredQty}
                placeholder={copy.draftReview.fields.deliveredQty.placeholder}
                aria-invalid={
                  delMeta.errorText || fieldErrors.conservation
                    ? "true"
                    : undefined
                }
                aria-describedby={delMeta.describedBy}
                onChange={(e) => updateField("deliveredQty", e.target.value)}
              />
              <p id={delMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.deliveredQty.help}
              </p>
              {delMeta.errorText ? (
                <p id={delMeta.errorId} className="kg-field-error" role="alert">
                  {delMeta.errorText}
                </p>
              ) : null}
            </div>

            <div className="kg-form-grid">
              <div className="kg-field">
                <label htmlFor={accId} className="kg-field-label">
                  {copy.draftReview.fields.acceptedQty.label}
                </label>
                <input
                  id={accId}
                  type="text"
                  inputMode="numeric"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(
                    Boolean(accMeta.errorText || fieldErrors.conservation),
                    true,
                  )}
                  value={formValues.acceptedQty}
                  placeholder={copy.draftReview.fields.acceptedQty.placeholder}
                  aria-invalid={
                    accMeta.errorText || fieldErrors.conservation
                      ? "true"
                      : undefined
                  }
                  aria-describedby={accMeta.describedBy}
                  onChange={(e) => updateField("acceptedQty", e.target.value)}
                />
                <p id={accMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.acceptedQty.help}
                </p>
                {accMeta.errorText ? (
                  <p id={accMeta.errorId} className="kg-field-error" role="alert">
                    {accMeta.errorText}
                  </p>
                ) : null}
              </div>

              <div className="kg-field">
                <label htmlFor={rewId} className="kg-field-label">
                  {copy.draftReview.fields.reworkQty.label}
                </label>
                <input
                  id={rewId}
                  type="text"
                  inputMode="numeric"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(
                    Boolean(rewMeta.errorText || fieldErrors.conservation),
                    true,
                  )}
                  value={formValues.reworkQty}
                  placeholder={copy.draftReview.fields.reworkQty.placeholder}
                  aria-invalid={
                    rewMeta.errorText || fieldErrors.conservation
                      ? "true"
                      : undefined
                  }
                  aria-describedby={rewMeta.describedBy}
                  onChange={(e) => updateField("reworkQty", e.target.value)}
                />
                <p id={rewMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.reworkQty.help}
                </p>
                {rewMeta.errorText ? (
                  <p id={rewMeta.errorId} className="kg-field-error" role="alert">
                    {rewMeta.errorText}
                  </p>
                ) : null}
              </div>

              <div className="kg-field">
                <label htmlFor={rejId} className="kg-field-label">
                  {copy.draftReview.fields.rejectedQty.label}
                </label>
                <input
                  id={rejId}
                  type="text"
                  inputMode="numeric"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(
                    Boolean(rejMeta.errorText || fieldErrors.conservation),
                    true,
                  )}
                  value={formValues.rejectedQty}
                  placeholder={copy.draftReview.fields.rejectedQty.placeholder}
                  aria-invalid={
                    rejMeta.errorText || fieldErrors.conservation
                      ? "true"
                      : undefined
                  }
                  aria-describedby={rejMeta.describedBy}
                  onChange={(e) => updateField("rejectedQty", e.target.value)}
                />
                <p id={rejMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.rejectedQty.help}
                </p>
                {rejMeta.errorText ? (
                  <p id={rejMeta.errorId} className="kg-field-error" role="alert">
                    {rejMeta.errorText}
                  </p>
                ) : null}
              </div>

              <div className="kg-field">
                <label htmlFor={unaId} className="kg-field-label">
                  {copy.draftReview.fields.unaccountedQty.label}
                </label>
                <input
                  id={unaId}
                  type="text"
                  inputMode="numeric"
                  className="kg-input kg-num"
                  style={getWisprInputStyle(Boolean(unaMeta.errorText), true)}
                  value={formValues.unaccountedQty}
                  aria-invalid={unaMeta.errorText ? "true" : undefined}
                  aria-describedby={unaMeta.describedBy}
                  onChange={(e) => updateField("unaccountedQty", e.target.value)}
                />
                <p id={unaMeta.helpId} className="kg-field-help">
                  {copy.draftReview.fields.unaccountedQty.help}
                </p>
                {unaMeta.errorText ? (
                  <p id={unaMeta.errorId} className="kg-field-error" role="alert">
                    {unaMeta.errorText}
                  </p>
                ) : null}
              </div>
            </div>

            {deliveryRemainderHint !== null &&
              String(deliveryRemainderHint) !== formValues.unaccountedQty.trim() ? (
              <div className="kg-action-group">
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  style={getWisprButtonStyle("subtle")}
                  onClick={() =>
                    updateField("unaccountedQty", String(deliveryRemainderHint))
                  }
                >
                  {copy.workPassbook.buckets.unaccounted.title}:{" "}
                  {deliveryRemainderHint}
                </button>
              </div>
            ) : null}

            {renderNoteField(false)}
          </div>
        );
      }

      case "payment_received": {
        const kindId = `${idPrefix}-payment-kind`;
        const amtId = `${idPrefix}-payment-amount`;
        const amtMeta = renderFieldHelpAndError("amount");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <div className="kg-field">
              <label htmlFor={kindId} className="kg-field-label">
                {copy.draftReview.fields.paymentKind.label}
              </label>
              <select
                id={kindId}
                className="kg-select"
                style={getWisprInputStyle(false)}
                value={formValues.paymentKind}
                aria-describedby={`${idPrefix}-payment-kind-help`}
                onChange={(e) =>
                  updateField(
                    "paymentKind",
                    e.target.value as "advance" | "partial" | "final",
                  )
                }
              >
                {PAYMENT_RECEIVED_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {copy.paymentKinds[kind]}
                  </option>
                ))}
              </select>
              <p id={`${idPrefix}-payment-kind-help`} className="kg-field-help">
                {copy.draftReview.fields.paymentKind.help}
              </p>
            </div>

            <div className="kg-field">
              <label htmlFor={amtId} className="kg-field-label">
                {copy.draftReview.fields.paymentAmountRupees.label}
              </label>
              <input
                id={amtId}
                type="text"
                inputMode="decimal"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(amtMeta.errorText), true)}
                value={formValues.amountRupees}
                placeholder={
                  copy.draftReview.fields.paymentAmountRupees.placeholder
                }
                aria-invalid={amtMeta.errorText ? "true" : undefined}
                aria-describedby={amtMeta.describedBy}
                onChange={(e) => updateField("amountRupees", e.target.value)}
              />
              <p id={amtMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.paymentAmountRupees.help}
              </p>
              {amtMeta.errorText ? (
                <p id={amtMeta.errorId} className="kg-field-error" role="alert">
                  {amtMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(false)}
          </div>
        );
      }

      case "payment_refunded": {
        const amtId = `${idPrefix}-refund-amount`;
        const amtMeta = renderFieldHelpAndError("amount");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <div>
              <span
                className="kg-pill kg-pill--caution"
                style={{
                  backgroundColor: "var(--warning-bg, #FFF1DD)",
                  color: "var(--warning, #925400)",
                  border: "1px dashed var(--kg-caution-border, #D98A2B)",
                }}
              >
                {copy.paymentKinds.refund}
              </span>
            </div>

            <div className="kg-field">
              <label htmlFor={amtId} className="kg-field-label">
                {copy.draftReview.fields.paymentAmountRupees.label}
              </label>
              <input
                id={amtId}
                type="text"
                inputMode="decimal"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(amtMeta.errorText), true)}
                value={formValues.amountRupees}
                placeholder={
                  copy.draftReview.fields.paymentAmountRupees.placeholder
                }
                aria-invalid={amtMeta.errorText ? "true" : undefined}
                aria-describedby={amtMeta.describedBy}
                onChange={(e) => updateField("amountRupees", e.target.value)}
              />
              <p id={amtMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.paymentAmountRupees.help}
              </p>
              {amtMeta.errorText ? (
                <p id={amtMeta.errorId} className="kg-field-error" role="alert">
                  {amtMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(false)}
          </div>
        );
      }

      case "expense_recorded": {
        const amtId = `${idPrefix}-expense-only-amount`;
        const amtMeta = renderFieldHelpAndError("amount");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <div className="kg-field">
              <label htmlFor={amtId} className="kg-field-label">
                {copy.draftReview.fields.expenseAmountRupees.label}
              </label>
              <input
                id={amtId}
                type="text"
                inputMode="decimal"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(amtMeta.errorText), true)}
                value={formValues.amountRupees}
                placeholder={
                  copy.draftReview.fields.expenseAmountRupees.placeholder
                }
                aria-invalid={amtMeta.errorText ? "true" : undefined}
                aria-describedby={amtMeta.describedBy}
                onChange={(e) => updateField("amountRupees", e.target.value)}
              />
              <p id={amtMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.expenseAmountRupees.help}
              </p>
              {amtMeta.errorText ? (
                <p id={amtMeta.errorId} className="kg-field-error" role="alert">
                  {amtMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(false)}
          </div>
        );
      }

      case "work_time_recorded": {
        const durId = `${idPrefix}-work-duration`;
        const durMeta = renderFieldHelpAndError("durationMinutes");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <div className="kg-field">
              <label htmlFor={durId} className="kg-field-label">
                {copy.draftReview.fields.workDurationMinutes.label}
              </label>
              <input
                id={durId}
                type="text"
                inputMode="numeric"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(durMeta.errorText), true)}
                value={formValues.durationMinutes}
                placeholder={
                  copy.draftReview.fields.workDurationMinutes.placeholder
                }
                aria-invalid={durMeta.errorText ? "true" : undefined}
                aria-describedby={durMeta.describedBy}
                onChange={(e) => updateField("durationMinutes", e.target.value)}
              />
              <p id={durMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.workDurationMinutes.help}
              </p>
              {durMeta.errorText ? (
                <p id={durMeta.errorId} className="kg-field-error" role="alert">
                  {durMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(false)}
          </div>
        );
      }

      case "discrepancy_noted": {
        const amtId = `${idPrefix}-discrepancy-amount`;
        const amtMeta = renderFieldHelpAndError("amount");

        return (
          <div className="kg-modal-body">
            {renderBatchSelector()}

            <div className="kg-field">
              <label htmlFor={amtId} className="kg-field-label">
                {copy.draftReview.fields.discrepancyAmountRupees.label}
              </label>
              <input
                id={amtId}
                type="text"
                inputMode="decimal"
                className="kg-input kg-num"
                style={getWisprInputStyle(Boolean(amtMeta.errorText), true)}
                value={formValues.amountRupees}
                placeholder={
                  copy.draftReview.fields.discrepancyAmountRupees.placeholder
                }
                aria-invalid={amtMeta.errorText ? "true" : undefined}
                aria-describedby={amtMeta.describedBy}
                onChange={(e) => updateField("amountRupees", e.target.value)}
              />
              <p id={amtMeta.helpId} className="kg-field-help">
                {copy.draftReview.fields.discrepancyAmountRupees.help}
              </p>
              {amtMeta.errorText ? (
                <p id={amtMeta.errorId} className="kg-field-error" role="alert">
                  {amtMeta.errorText}
                </p>
              ) : null}
            </div>

            {renderNoteField(true)}
          </div>
        );
      }
    }
  }

  function renderOperationSummaryItems(
    op: ConfirmedOperation,
    index: number,
  ) {
    const unitSuffix = selectedOrder
      ? ` ${formatUnitLabel(selectedOrder.order.unit, locale)}`
      : "";

    switch (op.kind) {
      case "order_created": {
        const unitLabel = formatUnitLabel(op.unit, locale);
        const deliveryDateLabel = formatIstDateLabel(
          op.delivery_due_date_ist,
          copy.common.notSet,
        );
        const paymentDateLabel = formatIstDateLabel(
          op.payment_due_date_ist,
          copy.common.notSet,
        );
        return (
          <li
            key={`op-${index}`}
            style={{
              display: "block",
              padding: 0,
              borderBottom: 0,
            }}
          >
            <ul className="kg-review-list">
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.workType.label}
                </span>
                <strong style={WISPR_SUMMARY_VALUE_STYLE}>
                  {formatWorkTypeLabel(op.work_type, locale)}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.assignedQty.label}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.quantity} {unitLabel}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.unitRateRupees.label}
                </span>
                <strong className="kg-money" style={WISPR_SUMMARY_MONEY_STYLE}>
                  {formatInrFromPaise(op.unit_rate_paise)} / {unitLabel}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.contractorAlias.label}
                </span>
                <span
                  style={
                    op.contractor_alias
                      ? WISPR_SUMMARY_VALUE_STYLE
                      : WISPR_SUMMARY_MUTED_VALUE_STYLE
                  }
                >
                  {op.contractor_alias || copy.common.notSet}
                </span>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.deliveryDueDateIst.label}
                </span>
                <span
                  className="kg-num"
                  style={
                    op.delivery_due_date_ist
                      ? WISPR_SUMMARY_VALUE_STYLE
                      : WISPR_SUMMARY_MUTED_VALUE_STYLE
                  }
                >
                  {deliveryDateLabel}
                </span>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.paymentDueDateIst.label}
                </span>
                <span
                  className="kg-num"
                  style={
                    op.payment_due_date_ist
                      ? WISPR_SUMMARY_VALUE_STYLE
                      : WISPR_SUMMARY_MUTED_VALUE_STYLE
                  }
                >
                  {paymentDateLabel}
                </span>
              </li>
              {op.note ? (
                <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                  <span style={WISPR_SUMMARY_KEY_STYLE}>
                    {copy.draftReview.fields.note.label}
                  </span>
                  <span style={WISPR_SUMMARY_VALUE_STYLE}>{op.note}</span>
                </li>
              ) : null}
            </ul>
          </li>
        );
      }

      case "progress_added": {
        const modeLabel =
          op.mode === "cumulative_snapshot"
            ? copy.draftReview.fields.progressMode.cumulativeOption
            : copy.draftReview.fields.progressMode.deltaOption;
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.progress_added}
              </strong>
              <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                {modeLabel}
              </span>
              {op.note ? (
                <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                  {op.note}
                </span>
              ) : null}
            </div>
            <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
              {op.quantity}
              {unitSuffix}
            </strong>
          </li>
        );
      }

      case "delivery_classified":
        return (
          <li
            key={`op-${index}`}
            style={{
              display: "block",
              padding: 0,
              borderBottom: 0,
            }}
          >
            <ul className="kg-review-list">
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.draftReview.fields.deliveredQty.label}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.delivered_qty}
                  {unitSuffix}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.workPassbook.buckets.accepted.title}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.accepted_qty}
                  {unitSuffix}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.workPassbook.buckets.rework.title}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.rework_qty ?? 0}
                  {unitSuffix}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.workPassbook.buckets.rejected.title}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.rejected_qty ?? 0}
                  {unitSuffix}
                </strong>
              </li>
              <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                <span style={WISPR_SUMMARY_KEY_STYLE}>
                  {copy.workPassbook.buckets.unaccounted.title}
                </span>
                <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
                  {op.unaccounted_qty ?? 0}
                  {unitSuffix}
                </strong>
              </li>
              {op.note ? (
                <li style={WISPR_SUMMARY_ROW_PAD_STYLE}>
                  <span style={WISPR_SUMMARY_KEY_STYLE}>
                    {copy.draftReview.fields.note.label}
                  </span>
                  <span style={WISPR_SUMMARY_VALUE_STYLE}>{op.note}</span>
                </li>
              ) : null}
            </ul>
          </li>
        );

      case "payment_received":
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.payment_received}
              </strong>
              <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                {copy.paymentKinds[op.payment_kind ?? "partial"]}
              </span>
              {op.note ? (
                <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                  {op.note}
                </span>
              ) : null}
            </div>
            <strong className="kg-money" style={WISPR_SUMMARY_MONEY_STYLE}>
              {formatInrFromPaise(op.amount_paise)}
            </strong>
          </li>
        );

      case "payment_refunded":
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.payment_refunded}
              </strong>
              <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                {copy.paymentKinds.refund}
              </span>
              {op.note ? (
                <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                  {op.note}
                </span>
              ) : null}
            </div>
            <strong className="kg-money" style={WISPR_SUMMARY_MONEY_STYLE}>
              {formatInrFromPaise(op.amount_paise)}
            </strong>
          </li>
        );

      case "expense_recorded":
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.expense_recorded}
              </strong>
              {op.note ? (
                <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                  {op.note}
                </span>
              ) : null}
            </div>
            <strong className="kg-money" style={WISPR_SUMMARY_MONEY_STYLE}>
              {formatInrFromPaise(op.amount_paise)}
            </strong>
          </li>
        );

      case "work_time_recorded":
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.work_time_recorded}
              </strong>
              {op.note ? (
                <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                  {op.note}
                </span>
              ) : null}
            </div>
            <strong className="kg-num" style={WISPR_SUMMARY_VALUE_STYLE}>
              {op.duration_minutes}{" "}
              {getResilienceCopy(locale).labels.minutesUnit}
            </strong>
          </li>
        );

      case "discrepancy_noted":
        return (
          <li key={`op-${index}`} style={WISPR_SUMMARY_ROW_PAD_STYLE}>
            <div style={WISPR_OP_BODY_COL_STYLE}>
              <strong style={WISPR_OP_TITLE_STYLE}>
                {copy.eventKinds.discrepancy_noted}
              </strong>
              <span className="kg-summary-row-note" style={WISPR_OP_NOTE_STYLE}>
                {op.note}
              </span>
            </div>
            <strong
              className="kg-money"
              style={
                op.amount_paise != null
                  ? WISPR_SUMMARY_MONEY_STYLE
                  : WISPR_SUMMARY_MUTED_VALUE_STYLE
              }
            >
              {op.amount_paise != null
                ? formatInrFromPaise(op.amount_paise)
                : copy.common.notSet}
            </strong>
          </li>
        );
    }
  }

  function buildReviewSpeechSummary(ops: ConfirmedOperation[]): string {
    const firstOrderOp = ops.find((op): op is OrderCreatedOp => op.kind === "order_created");
    const person =
      (firstOrderOp?.contractor_alias ?? selectedOrder?.order.contractor_alias)?.trim() || "";
    const batch = firstOrderOp
      ? formatWorkTypeLabel(firstOrderOp.work_type, locale)
      : selectedOrder
        ? formatWorkTypeLabel(selectedOrder.order.work_type, locale)
        : copy.common.notSet;
    const parts = ops.map((op) => {
      switch (op.kind) {
        case "order_created":
          return `${copy.eventKinds.order_created}: ${op.quantity} ${formatUnitLabel(op.unit, locale)}, ${formatInrFromPaise(op.unit_rate_paise)}`;
        case "progress_added":
          return `${copy.eventKinds.progress_added}: ${op.quantity}`;
        case "delivery_classified":
          return `${copy.eventKinds.delivery_classified}: ${op.delivered_qty}, ${copy.workPassbook.buckets.accepted.title} ${op.accepted_qty}, ${copy.workPassbook.buckets.rework.title} ${op.rework_qty ?? 0}, ${copy.workPassbook.buckets.rejected.title} ${op.rejected_qty ?? 0}, ${copy.workPassbook.buckets.unaccounted.title} ${op.unaccounted_qty ?? 0}`;
        case "payment_received":
          return `${copy.eventKinds.payment_received}: ${formatInrFromPaise(op.amount_paise)}`;
        case "payment_refunded":
          return `${copy.eventKinds.payment_refunded}: ${formatInrFromPaise(op.amount_paise)}`;
        case "expense_recorded":
          return `${copy.eventKinds.expense_recorded}: ${formatInrFromPaise(op.amount_paise)}`;
        case "work_time_recorded":
          return `${copy.eventKinds.work_time_recorded}: ${op.duration_minutes}`;
        case "discrepancy_noted":
          return `${copy.eventKinds.discrepancy_noted}: ${op.amount_paise ? formatInrFromPaise(op.amount_paise) : ""} ${op.note}`;
      }
    });
    return `${person ? `${batch} (${person})` : batch}. ${parts.join(". ")}`;
  }

  function renderReviewBody() {
    const ops = reviewedOperations ?? [];
    const voiceCopy = getVoiceCopy(locale);
    const reviewLabels = REVIEW_SECTION_LABELS[locale];
    const firstOrderOp = ops.find((op): op is OrderCreatedOp => op.kind === "order_created");
    const reviewPerson =
      (firstOrderOp?.contractor_alias ?? selectedOrder?.order.contractor_alias)?.trim() || "";
    const reviewRate = firstOrderOp
      ? `${formatInrFromPaise(firstOrderOp.unit_rate_paise)}/${formatUnitLabel(firstOrderOp.unit, locale)}`
      : selectedOrder
        ? `${formatInrFromPaise(selectedOrder.order.agreed_rate_paise)}/${formatUnitLabel(selectedOrder.order.unit, locale)}`
        : copy.common.notSet;
    const reviewCurrentBalance = selectedOrder
      ? selectedOrder.summary.advance_or_credit_paise > 0
        ? `${copy.earnings.zone1Confirmed.advanceCredit}: ${formatInrFromPaise(selectedOrder.summary.advance_or_credit_paise)}`
        : `${copy.earnings.zone1Confirmed.outstanding}: ${formatInrFromPaise(selectedOrder.summary.outstanding_paise)}`
      : firstOrderOp
        ? `${copy.earnings.zone3Conditional.orderPotentialValue}: ${formatInrFromPaise(firstOrderOp.quantity * firstOrderOp.unit_rate_paise)}`
        : copy.common.notSet;
    return (
      <div className="kg-modal-body">
        <div className="kg-card" style={WISPR_CARD_WELL_STYLE}>
          <div className="kg-form-grid">
            <div style={{ minWidth: 0 }}>
              <span
                className="kg-field-label"
                style={WISPR_SECTION_EYEBROW_STYLE}
              >
                {copy.draftReview.fields.batchOrder.label}
              </span>
              <p style={WISPR_CONTEXT_VALUE_STYLE}>
                {firstOrderOp
                  ? `${formatWorkTypeLabel(firstOrderOp.work_type, locale)}`
                  : selectedOrder
                    ? `${formatWorkTypeLabel(selectedOrder.order.work_type, locale)}`
                    : copy.common.notSet}
                {reviewPerson ? ` — ${reviewPerson}` : ""}
              </p>
            </div>
            <div style={{ minWidth: 0 }}>
              <span
                className="kg-field-label"
                style={WISPR_SECTION_EYEBROW_STYLE}
              >
                {copy.draftReview.fields.unitRateRupees.label}
              </span>
              <p className="kg-num" style={WISPR_CONTEXT_VALUE_STYLE}>
                {reviewRate}
              </p>
            </div>
            <div style={{ minWidth: 0 }}>
              <span
                className="kg-field-label"
                style={WISPR_SECTION_EYEBROW_STYLE}
              >
                {copy.earnings.zone1Confirmed.outstanding}
              </span>
              <p className="kg-num" style={WISPR_CONTEXT_VALUE_STYLE}>
                {reviewCurrentBalance}
              </p>
            </div>
          </div>
        </div>

        {session.rawTranscript ? (
          <div className="kg-transcript" style={WISPR_QUOTE_WELL_STYLE}>
            <p
              className="kg-field-label"
              style={WISPR_SECTION_EYEBROW_STYLE}
            >
              {reviewLabels.youSaid}
            </p>
            <p
              className="kg-field-help"
              style={{
                color: "var(--text-primary, #1A1A1A)",
                fontSize: "0.9375rem",
                lineHeight: 1.5,
                fontWeight: 500,
                margin: 0,
              }}
            >
              {session.rawTranscript}
            </p>
          </div>
        ) : null}

        <div className="kg-review-summary" style={WISPR_REVIEW_CARD_STYLE}>
          <div className="kg-section-header">
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  fontFamily:
                    "var(--font-primary, 'Inter', 'Noto Sans', sans-serif)",
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: "var(--text-primary, #1A1A1A)",
                  margin: 0,
                }}
              >
                {reviewLabels.whatWeUnderstood}
              </h3>
              <p
                className="kg-field-hint"
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--text-secondary, #55534E)",
                  marginTop: "0.125rem",
                }}
              >
                {copy.draftReview.bundleSummaryHeading}
              </p>
            </div>
            <span
              className="kg-pill kg-pill--worker"
              style={WISPR_WORKER_PILL_STYLE}
            >
              <ShieldIcon size={16} />
              <span>{copy.common.workerReportedBadge}</span>
            </span>
          </div>

          <div style={WISPR_REVIEW_TABLE_STYLE}>
            <ul className="kg-review-list">
              {ops.map((op, index) => renderOperationSummaryItems(op, index))}
            </ul>
          </div>

          <SpeechReadbackBar
            text={buildReviewSpeechSummary(ops)}
            locale={locale}
            buttonLabel={voiceCopy.readSummaryBtn}
            onBeforeSpeak={cancelActiveRecognitionSessions}
          />
        </div>
      </div>
    );
  }

  const canProceedNonCreate =
    effectivePreset === "create_order" || orders.length > 0;
  const isRefreshDisabled = isRefreshingBatch || isSaving;
  const isSubmitDisabled = !canProceedNonCreate || isSaving;
  const isConfirmDisabled =
    isSaving ||
    isRefreshingBatch ||
    Boolean(staleVersionError) ||
    Boolean(supersededError);

  return (
    <div
      className="kg-modal-backdrop"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSaving &&
          !isRefreshingBatch
        ) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="kg-modal-dialog"
        style={{
          backgroundColor: "var(--surface, #FFFFFF)",
          color: "var(--text-primary, #1A1A1A)",
          borderColor: "var(--border, #E3E0D9)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="kg-modal-header">
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--kg-space-2)",
              minWidth: 0,
              flex: "1 1 12rem",
            }}
          >
            <span className="kg-step-pill" style={getStepPillStyle(step)}>
              <PassbookIcon size={16} />
              <span>
                {step === "edit"
                  ? copy.draftReview.step1Label
                  : copy.draftReview.step2Label}
              </span>
            </span>
            <h2 id={titleId} style={WISPR_MODAL_TITLE_STYLE}>
              {modeTitle}
            </h2>
          </div>

          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            style={getWisprButtonStyle("secondary", isSaving)}
            disabled={isSaving}
            onClick={onCancel}
            aria-label={copy.draftReview.cancelAction}
          >
            {copy.draftReview.cancelAction}
          </button>
        </div>

        {staleVersionError ? (
          <StatusBanner
            tone="caution"
            locale={locale}
            role="alert"
            title={copy.draftReview.staleVersionTitle}
            body={copy.draftReview.staleVersionBody}
            actions={
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                style={getWisprButtonStyle("secondary", isRefreshDisabled)}
                disabled={isRefreshDisabled}
                onClick={() => void handleRefreshBatch()}
              >
                {isRefreshingBatch
                  ? copy.common.loading
                  : copy.draftReview.refreshOrderAction}
              </button>
            }
          />
        ) : null}

        {supersededError ? (
          <StatusBanner
            tone="warning"
            locale={locale}
            role="alert"
            title={supersededError}
            actions={
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                style={getWisprButtonStyle("secondary", isRefreshDisabled)}
                disabled={isRefreshDisabled}
                onClick={() => void handleRefreshBatch()}
              >
                {copy.common.refresh}
              </button>
            }
          />
        ) : null}

        {submitError ? (
          <StatusBanner
            tone="warning"
            locale={locale}
            role="alert"
            title={submitError}
          />
        ) : null}

        {step === "edit" ? (
          <form onSubmit={handleContinueToReview} noValidate>
            {renderEditFormBody()}

            <div className="kg-modal-footer" style={{ marginTop: "var(--kg-space-4)" }}>
              <button
                type="submit"
                className="kg-btn kg-btn--primary"
                style={getWisprButtonStyle("primary", isSubmitDisabled)}
                disabled={isSubmitDisabled}
              >
                <CheckCircleIcon size={20} />
                <span>{copy.draftReview.step2Label}</span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                style={getWisprButtonStyle("secondary", isSaving)}
                disabled={isSaving}
                onClick={onCancel}
              >
                {copy.draftReview.cancelAction}
              </button>
            </div>
          </form>
        ) : (
          <>
            {renderReviewBody()}

            <div className="kg-modal-footer">
              <button
                type="button"
                className="kg-btn kg-btn--primary"
                style={getWisprButtonStyle("confirm", isConfirmDisabled)}
                disabled={isConfirmDisabled}
                onClick={() => void handleConfirmAndSave()}
              >
                <CheckCircleIcon size={20} />
                <span>
                  {isSaving
                    ? copy.common.saving
                    : copy.draftReview.confirmAction}
                </span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                style={getWisprButtonStyle(
                  "secondary",
                  isSaving || isRefreshingBatch,
                )}
                disabled={isSaving || isRefreshingBatch}
                onClick={handleBackToEdit}
              >
                <AlertTriangleIcon size={20} />
                <span>{copy.common.editCorrect}</span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                style={getWisprButtonStyle("secondary", isSaving)}
                disabled={isSaving}
                onClick={onCancel}
              >
                {copy.draftReview.cancelAction}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
