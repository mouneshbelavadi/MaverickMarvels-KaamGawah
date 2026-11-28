/**
 * Pure formatting and strict input-parsing helpers for KaamGawah — Bolti Passbook.
 *
 * Financial totals and reconciliation math are strictly server-authoritative;
 * this module contains ZERO balance, earnings, or hourly-rate calculations.
 */

const MAX_PAISE = 100_000_000;
const RUPEE_DECIMAL_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const INTEGER_STRING_RE = /^[+-]?\d+$/;
const IST_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type ParseRupeesResult =
  | { ok: true; paise: number }
  | { ok: false; reason: "empty" | "invalid_format" | "invalid_scale" | "out_of_range" };

export type ParsePositiveIntResult =
  | { ok: true; value: number }
  | { ok: false; reason: "empty" | "invalid" | "out_of_range" };

/**
 * Formats integer paise into Indian-grouped INR display text without float math.
 *
 * Examples:
 * - `144000` -> `"₹1,440"`
 * - `-4000` -> `"-₹40"`
 * - `1850` -> `"₹18.50"`
 */
export function formatInrFromPaise(paise: number): string {
  if (!Number.isFinite(paise)) {
    return "₹0";
  }

  const truncated = Math.trunc(paise);
  const isNegative = truncated < 0;
  const absPaise = Math.abs(truncated);
  const rupees = Math.floor(absPaise / 100);
  const rem = absPaise % 100;

  const rupeesDigits = String(rupees);
  const groupedRupees =
    rupeesDigits.length <= 3
      ? rupeesDigits
      : `${rupeesDigits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${rupeesDigits.slice(-3)}`;

  const decimalSuffix = rem === 0 ? "" : `.${String(rem).padStart(2, "0")}`;
  return `${isNegative ? "-" : ""}₹${groupedRupees}${decimalSuffix}`;
}

/**
 * Parses a decimal rupee input string into exact integer paise without float precision loss.
 *
 * Rejects `NaN`, `Infinity`, exponent notation, more than 2 fractional digits,
 * values `<= 0`, and values exceeding `100_000_000` paise (`₹10,00,000`).
 */
export function parseRupeesInputToPaise(raw: string): ParseRupeesResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: "empty" };
  }

  if (!RUPEE_DECIMAL_RE.test(trimmed)) {
    return { ok: false, reason: "invalid_format" };
  }

  const isNegative = trimmed.startsWith("-");
  const unsigned =
    trimmed.startsWith("+") || isNegative ? trimmed.slice(1) : trimmed;
  const [wholeRaw = "0", fracRaw] = unsigned.split(".");

  if (fracRaw !== undefined && fracRaw.length > 2) {
    return { ok: false, reason: "invalid_scale" };
  }

  if (isNegative) {
    return { ok: false, reason: "out_of_range" };
  }

  const cleanWhole = wholeRaw.replace(/^0+/, "") || "0";
  // Max allowed is ₹10,00,000.00 (7 integer digits). Anything longer exceeds MAX_PAISE.
  if (cleanWhole.length > 7) {
    return { ok: false, reason: "out_of_range" };
  }

  const fracPadded = (fracRaw ?? "").padEnd(2, "0");
  const paise = Number(cleanWhole) * 100 + Number(fracPadded);

  if (!Number.isSafeInteger(paise) || paise <= 0 || paise > MAX_PAISE) {
    return { ok: false, reason: "out_of_range" };
  }

  return { ok: true, paise };
}

/**
 * Parses an integer string and validates inclusive `[min, max]` bounds.
 *
 * Defaults to `min = 1` and `max = Number.MAX_SAFE_INTEGER`.
 */
export function parsePositiveIntInput(
  raw: string,
  opts?: { min?: number; max?: number },
): ParsePositiveIntResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: "empty" };
  }

  if (!INTEGER_STRING_RE.test(trimmed)) {
    return { ok: false, reason: "invalid" };
  }

  const min = opts?.min ?? 1;
  const max = opts?.max ?? Number.MAX_SAFE_INTEGER;
  const parsedRaw = Number(trimmed);
  const value = parsedRaw === 0 ? 0 : parsedRaw;

  if (!Number.isSafeInteger(value) || value < min || value > max) {
    return { ok: false, reason: "out_of_range" };
  }

  return { ok: true, value };
}

/**
 * Formats an IST `YYYY-MM-DD` calendar date without local-browser timezone shifts.
 *
 * Returns `notSetText` when the input is `null`, `undefined`, or blank.
 */
export function formatIstDateLabel(
  isoDate: string | null | undefined,
  notSetText: string,
): string {
  if (typeof isoDate !== "string") {
    return notSetText;
  }

  const trimmed = isoDate.trim();
  if (trimmed.length === 0) {
    return notSetText;
  }

  const match = IST_DATE_RE.exec(trimmed);
  if (!match) {
    return trimmed;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  // Anchor at 06:30 UTC (= 12:00 IST) so Asia/Kolkata calendar day never shifts across boundaries.
  const anchored = new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
  if (
    Number.isNaN(anchored.getTime()) ||
    anchored.getUTCFullYear() !== year ||
    anchored.getUTCMonth() !== month - 1 ||
    anchored.getUTCDate() !== day
  ) {
    return trimmed;
  }

  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(anchored);
  } catch {
    return `${day} ${SHORT_MONTH_NAMES[month - 1] ?? String(month)} ${year}`;
  }
}

/**
 * Formats a UTC ISO-8601 timestamp into a compact `Asia/Kolkata` date/time string.
 */
export function formatIsoTimestampCompact(utcIso: string): string {
  const trimmed = utcIso.trim();
  if (trimmed.length === 0) {
    return "";
  }

  const timestampMs = Date.parse(trimmed);
  if (Number.isNaN(timestampMs)) {
    return trimmed;
  }

  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(timestampMs));
  } catch {
    // Fallback IST (+05:30) formatting when Intl timezone data is unavailable.
    const istDate = new Date(timestampMs + 330 * 60_000);
    const day = istDate.getUTCDate();
    const monthLabel = SHORT_MONTH_NAMES[istDate.getUTCMonth()] ?? "";
    const hours24 = istDate.getUTCHours();
    const period = hours24 >= 12 ? "pm" : "am";
    const hours12 = hours24 % 12 || 12;
    const minutes = String(istDate.getUTCMinutes()).padStart(2, "0");
    return `${day} ${monthLabel}, ${hours12}:${minutes} ${period}`;
  }
}
