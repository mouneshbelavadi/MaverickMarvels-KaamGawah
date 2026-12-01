import { useEffect, useId, useState, type FormEvent } from "react";
import type {
  ApiClientError,
  ApiResult,
  OrderWithSummary,
  WorkspaceSummaryResponse,
} from "../api/client";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import {
  CheckCircleIcon,
  InfoIcon,
  PassbookIcon,
  RupeeWalletIcon,
} from "../components/Icons";
import { SpeechReadbackBar } from "../components/SpeechReadbackBar";
import { StatusBanner } from "../components/StatusBanner";
import { getVoiceCopy } from "../i18n/voiceCopy";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
  type PeriodFilterKey,
} from "../i18n/passbookCopy";
import { getStrings, type AppStrings, type SupportedLocale } from "../i18n/strings";
import { formatInrFromPaise, formatIstDateLabel } from "../utils/format";

/** Props for the live Phase 3 `/earnings` Earnings & Expenses screen. */
export interface EarningsScreenProps {
  /** Active UI display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Latest `GET /api/summary` result, or `null` before the first fetch completes. */
  summaryResult: ApiResult<WorkspaceSummaryResponse> | null;
  /** True while `GET /api/summary` is currently loading. */
  isLoadingSummary: boolean;
  /** Active IST period selector value (`all`, `today`, `this_month`, or `custom`). */
  period: PeriodFilterKey;
  /** Current custom IST start date (`YYYY-MM-DD`) when `period === "custom"`. */
  fromDateIst: string;
  /** Current custom IST end date (`YYYY-MM-DD`) when `period === "custom"`. */
  toDateIst: string;
  /** Requests a period change and reloads `GET /api/summary` from the server. */
  onPeriodChange: (
    period: PeriodFilterKey,
    fromDateIst?: string,
    toDateIst?: string,
  ) => void;
  /** Re-fetches `GET /api/summary` for the currently active period. */
  onRefreshSummary: () => void;
  /** Server-computed order list used only to display per-order conditional potentials verbatim. */
  orders: readonly OrderWithSummary[];
}

interface EarningsLocalCopy {
  periodGroupLabel: string;
  customMissingDatesError: string;
  customInvalidRangeError: string;
  activeWindowLabel: string;
  todayIstLabel: string;
  refundNotePrefix: string;
  grossReceivedLabel: string;
  refundedLabel: string;
  advanceCreditNote: string;
  activeOrdersLabel: string;
  overdueOrdersLabel: string;
  hourlyNote: string;
  minutesSuffix: string;
  notConfirmedTag: string;
  noBatchesConditionalNote: string;
  batchStatusLabels: Record<"active" | "completed" | "closed", string>;
  summaryLoadErrorTitle: string;
  summaryUnavailableNote: string;
  backToSpeakLabel: string;
  standingAllTimeLabel: string;
}

const EARNINGS_LOCAL_COPY: Record<SupportedLocale, EarningsLocalCopy> = {
  "en-IN": {
    periodGroupLabel: "IST date period filter",
    customMissingDatesError: "Select both From (IST) and To (IST) dates.",
    customInvalidRangeError: "From date (IST) cannot be after To date (IST).",
    activeWindowLabel: "Showing IST window",
    todayIstLabel: "Passbook date (IST)",
    refundNotePrefix: "Includes refunds adjustment:",
    grossReceivedLabel: "gross received",
    refundedLabel: "refunded",
    advanceCreditNote:
      "Overpayment / unapplied contractor advance tracked separately from Total Outstanding.",
    activeOrdersLabel: "Active batches",
    overdueOrdersLabel: "Overdue batches",
    hourlyNote: "Calculated on server only when comparable work hours are logged.",
    minutesSuffix: "min",
    notConfirmedTag: "Not confirmed income",
    noBatchesConditionalNote:
      "No batches recorded yet. Expected batch value, rework potential, and unaccounted potential appear here per batch once created.",
    batchStatusLabels: {
      active: "Active",
      completed: "Completed",
      closed: "Closed",
    },
    summaryLoadErrorTitle: "Could not load earnings summary",
    summaryUnavailableNote:
      "Summary totals are unavailable until the server responds cleanly.",
    backToSpeakLabel: "Back to Speak home",
    standingAllTimeLabel: "All-time standing (outside date filter)",
  },
  "hi-IN": {
    periodGroupLabel: "IST तारीख अवधि चुनें",
    customMissingDatesError: "कृपया 'से (IST)' और 'तक (IST)' दोनों तारीखें चुनें।",
    customInvalidRangeError: "'से (IST)' तारीख 'तक (IST)' तारीख के बाद नहीं हो सकती।",
    activeWindowLabel: "चयनित IST अवधि",
    todayIstLabel: "पासबुक तारीख (IST)",
    refundNotePrefix: "वापसी (रिफ़ंड) समायोजन सहित:",
    grossReceivedLabel: "कुल मिला",
    refundedLabel: "वापस किया",
    advanceCreditNote:
      "अतिरिक्त प्राप्त राशि / एडवांस को कुल बाकी पैसे (Total Outstanding) से अलग रखा गया है।",
    activeOrdersLabel: "सक्रिय बैच",
    overdueOrdersLabel: "ओवरड्यू बैच",
    hourlyNote: "केवल काम के घंटे दर्ज होने पर सर्वर द्वारा गणना की जाती है।",
    minutesSuffix: "मिनट",
    notConfirmedTag: "पक्की कमाई नहीं (Not confirmed income)",
    noBatchesConditionalNote:
      "अभी कोई बैच दर्ज नहीं है। बैच बनने पर प्रत्येक बैच का संभावित, सुधार और हिसाब-बाकी मूल्य यहाँ अलग दिखेगा।",
    batchStatusLabels: {
      active: "सक्रिय",
      completed: "पूर्ण",
      closed: "बंद",
    },
    summaryLoadErrorTitle: "कमाई का सार लोड नहीं हो सका",
    summaryUnavailableNote:
      "सर्वर से सही जवाब मिलने तक कमाई के आंकड़े उपलब्ध नहीं हैं।",
    backToSpeakLabel: "बोलें होम पर लौटें",
    standingAllTimeLabel: "कुल अब तक का बकाया (फ़िल्टर से अलग)",
  },
  "ta-IN": {
    periodGroupLabel: "IST தேதி கால அளவைத் தேர்ந்தெடுக்கவும்",
    customMissingDatesError: "'தொடக்கம் (IST)' மற்றும் 'முடிவு (IST)' ஆகிய இரண்டு தேதிகளையும் தேர்ந்தெடுக்கவும்.",
    customInvalidRangeError: "'தொடக்கம் (IST)' தேதி 'முடிவு (IST)' தேதிக்குப் பிறகு இருக்கக் கூடாது.",
    activeWindowLabel: "தேர்ந்தெடுத்த IST காலம்",
    todayIstLabel: "பாஸ்புக் தேதி (IST)",
    refundNotePrefix: "திருப்பிய தொகை சரிபார்ப்பு உட்பட:",
    grossReceivedLabel: "மொத்தம் பெற்றது",
    refundedLabel: "திருப்பித் தந்தது",
    advanceCreditNote:
      "கூடுதல் முன்பணம் / வரவு நிலுவைத் தொகையிலிருந்து தனியே காட்டப்படுகிறது.",
    activeOrdersLabel: "செயலில் உள்ள தொகுப்புகள்",
    overdueOrdersLabel: "காலதாமத தொகுப்புகள்",
    hourlyNote: "வேலை நேரம் பதிவு செய்யப்பட்டால் மட்டுமே சேவையகம் மணிநேர வருமானத்தைக் கணக்கிடும்.",
    minutesSuffix: "நிமி",
    notConfirmedTag: "உறுதியான வருமானம் அல்ல (Not confirmed income)",
    noBatchesConditionalNote:
      "இதுவரை தொகுப்புகள் எதுவும் இல்லை. தொகுப்பு உருவாக்கியதும் ஒவ்வொரு தொகுப்பின் சாத்திய மதிப்புகள் இங்கு தனித்துக் காட்டப்படும்.",
    batchStatusLabels: {
      active: "செயலில்",
      completed: "முடிந்தது",
      closed: "மூடப்பட்டது",
    },
    summaryLoadErrorTitle: "வருமானச் சுருக்கத்தை ஏற்ற முடியவில்லை",
    summaryUnavailableNote:
      "சேவையகம் சரியாகப் பதிலளிக்கும் வரை வருமானத் தொகைகள் காட்டப்படாது.",
    backToSpeakLabel: "பேசு முகப்புக்குத் திரும்புக",
    standingAllTimeLabel: "மொத்த நிலுவை (கால அளவுக்கு அப்பாற்பட்டது)",
  },
  "te-IN": {
    periodGroupLabel: "తేదీ పరిధి ఫిల్టర్",
    customMissingDatesError: "ప్రారంభ మరియు ముగింపు తేదీలను ఎంచుకోండి.",
    customInvalidRangeError: "ప్రారంభ తేదీ ముగింపు తేదీ కంటే ముందు ఉండాలి.",
    activeWindowLabel: "ఎంచుకున్న కాలం",
    todayIstLabel: "నేటి తేదీ (IST)",
    refundNotePrefix: "వాపసు సర్దుబాటు:",
    grossReceivedLabel: "మొత్తం స్వీకరించినది",
    refundedLabel: "వాపసు",
    advanceCreditNote: "కాంట్రాక్టర్ ముందస్తు మొత్తం బాకీ నుండి వేరుగా ట్రాక్ చేయబడుతుంది.",
    activeOrdersLabel: "యాక్టివ్ బ్యాచ్‌లు",
    overdueOrdersLabel: "గడువు ముగిసిన బ్యాచ్‌లు",
    hourlyNote: "పని గంటలు నమోదు చేసినప్పుడు మాత్రమే లెక్కించబడుతుంది.",
    minutesSuffix: "నిమి",
    notConfirmedTag: "ఆదాయంగా నిర్ధారించబడలేదు",
    noBatchesConditionalNote: "ఇంకా బ్యాచ్‌లు లేవు. ఆశించిన విలువలు ఇక్కడ కనిపిస్తాయి.",
    batchStatusLabels: {
      active: "యాక్టివ్",
      completed: "పూర్తయింది",
      closed: "ముగిసింది",
    },
    summaryLoadErrorTitle: "సారాంశం లోడ్ కాలేదు",
    summaryUnavailableNote: "సర్వర్ స్పందించే వరకు వివరాలు అందుబాటులో ఉండవు.",
    backToSpeakLabel: "హోమ్‌కు తిరిగి వెళ్లండి",
    standingAllTimeLabel: "మొత్తం బాకీ స్థితి (తేదీ ఫిల్టర్ వెలుపల)",
  },
  "kn-IN": {
    periodGroupLabel: "ದಿನಾಂಕ ಶ್ರೇಣಿ ಫಿಲ್ಟರ್",
    customMissingDatesError: "ಪ್ರಾರಂಭ ಮತ್ತು ಅಂತ್ಯ ದಿನಾಂಕಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    customInvalidRangeError: "ಪ್ರಾರಂಭ ದಿನಾಂಕ ಅಂತ್ಯ ದಿನಾಂಕಕ್ಕಿಂತ ಮುಂಚಿತವಾಗಿರಬೇಕು.",
    activeWindowLabel: "ಆಯ್ಕೆಮಾಡಿದ ಅವಧಿ",
    todayIstLabel: "ಇಂದಿನ ದಿನಾಂಕ (IST)",
    refundNotePrefix: "ಮರುಪಾವತಿ ಹೊಂದಾಣಿಕೆ:",
    grossReceivedLabel: "ಒಟ್ಟು ಸ್ವೀಕರಿಸಿದ್ದು",
    refundedLabel: "ಮರುಪಾವತಿ",
    advanceCreditNote: "ಗುತ್ತಿಗೆದಾರರ ಮುಂಗಡ ಹಣವನ್ನು ಬಾಕಿಯಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಲಾಗುತ್ತದೆ.",
    activeOrdersLabel: "ಸಕ್ರಿಯ ಬ್ಯಾಚ್‌ಗಳು",
    overdueOrdersLabel: "ಅವಧಿ ಮೀರಿದ ಬ್ಯಾಚ್‌ಗಳು",
    hourlyNote: "ಕೆಲಸದ ಸಮಯ ದಾಖಲಿಸಿದಾಗ ಮಾತ್ರ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.",
    minutesSuffix: "ನಿಮಿಷ",
    notConfirmedTag: "ಆದಾಯವಾಗಿ ದೃಢಪಟ್ಟಿಲ್ಲ",
    noBatchesConditionalNote: "ಇನ್ನೂ ಯಾವುದೇ ಬ್ಯಾಚ್‌ಗಳಿಲ್ಲ.",
    batchStatusLabels: {
      active: "ಸಕ್ರಿಯ",
      completed: "ಪೂರ್ಣಗೊಂಡಿದೆ",
      closed: "ಮುಕ್ತಾಯವಾಗಿದೆ",
    },
    summaryLoadErrorTitle: "ಸಾರಾಂಶ ಲೋಡ್ ಆಗಿಲ್ಲ",
    summaryUnavailableNote: "ಸರ್ವರ್ ಸ್ಪಂದಿಸುವವರೆಗೆ ವಿವರಗಳು ಲಭ್ಯವಿಲ್ಲ.",
    backToSpeakLabel: "ಮುಖಪುಟಕ್ಕೆ ಮರಳಿ",
    standingAllTimeLabel: "ಒಟ್ಟು ಬಾಕಿ ಸ್ಥಿತಿ (ದಿನಾಂಕ ಫಿಲ್ಟರ್ ಹೊರಗೆ)",
  },
  "ml-IN": {
    periodGroupLabel: "തീയതി ഫിൽട്ടർ",
    customMissingDatesError: "തുടക്ക തീയതിയും അവസാന തീയതിയും തിരഞ്ഞെടുക്കുക.",
    customInvalidRangeError: "തുടക്ക തീയതി അവസാന തീയതിക്ക് മുമ്പായിരിക്കണം.",
    activeWindowLabel: "തിരഞ്ഞെടുത്ത കാലയളവ്",
    todayIstLabel: "ഇന്നത്തെ തീയതി (IST)",
    refundNotePrefix: "റീഫണ്ട് ക്രമീകരണം:",
    grossReceivedLabel: "ആകെ ലഭിച്ചത്",
    refundedLabel: "റീഫണ്ട്",
    advanceCreditNote: "അഡ്വാൻസ് തുക കുടിശ്ശികയിൽ നിന്ന് വേർതിരിച്ചു കാണിക്കുന്നു.",
    activeOrdersLabel: "സജീവ ബാച്ചുകൾ",
    overdueOrdersLabel: "കുടിശ്ശിക ബാച്ചുകൾ",
    hourlyNote: "ജോലി സമയം രേഖപ്പെടുത്തുമ്പോൾ മാത്രം കണക്കാക്കുന്നു.",
    minutesSuffix: "മിനിറ്റ്",
    notConfirmedTag: "വരുമാനമായി സ്ഥിരീകരിച്ചിട്ടില്ല",
    noBatchesConditionalNote: "ഇതുവരെ ബാച്ചുകളൊന്നുമില്ല.",
    batchStatusLabels: {
      active: "സജീവം",
      completed: "പൂർത്തിയായി",
      closed: "അവസാനിച്ചു",
    },
    summaryLoadErrorTitle: "സംഗ്രഹം ലോഡ് ചെയ്യാനായില്ല",
    summaryUnavailableNote: "സെർവർ പ്രതികരിക്കുന്നതുവരെ വിവരങ്ങൾ ലഭ്യമല്ല.",
    backToSpeakLabel: "ഹോമിലേക്ക് മടങ്ങുക",
    standingAllTimeLabel: "ആകെ കുടിശ്ശിക നില (ഫിൽട്ടറിന് പുറത്ത്)",
  },
};

const PERIOD_OPTIONS: readonly PeriodFilterKey[] = [
  "all",
  "today",
  "this_month",
  "custom",
];

function resolveSummaryErrorMessage(
  error: ApiClientError,
  strings: AppStrings,
): string {
  switch (error.kind) {
    case "offline":
      return strings.diagnostics.errors.offline;
    case "network":
      return strings.diagnostics.errors.network;
    case "parse":
      return strings.diagnostics.errors.parse;
    case "api":
    case "http":
    case "aborted":
      return error.message || strings.diagnostics.errors.apiFallback;
  }
}

/**
 * Live Phase 3 Earnings & Expenses screen (`/earnings`).
 *
 * Displays IST period cash-flow metrics and cumulative standing strictly from
 * `GET /api/summary` with zero client-side financial math, alongside per-batch
 * server-calculated conditional potentials clearly marked as non-confirmed income.
 */
export function EarningsScreen({
  locale,
  summaryResult,
  isLoadingSummary,
  period,
  fromDateIst,
  toDateIst,
  onPeriodChange,
  onRefreshSummary,
  orders,
}: EarningsScreenProps) {
  const pageHeadingId = useId();
  const confirmedHeadingId = useId();
  const costsHeadingId = useId();
  const conditionalHeadingId = useId();
  const fromInputId = useId();
  const toInputId = useId();
  const customErrorId = useId();

  const strings = getStrings(locale);
  const copy = getPassbookCopy(locale);
  const localCopy = EARNINGS_LOCAL_COPY[locale];

  const [isCustomOpen, setIsCustomOpen] = useState<boolean>(period === "custom");
  const [draftFromDate, setDraftFromDate] = useState<string>(fromDateIst);
  const [draftToDate, setDraftToDate] = useState<string>(toDateIst);
  const [customRangeError, setCustomRangeError] = useState<string | null>(null);

  useEffect(() => {
    setDraftFromDate(fromDateIst);
  }, [fromDateIst]);

  useEffect(() => {
    setDraftToDate(toDateIst);
  }, [toDateIst]);

  useEffect(() => {
    if (period === "custom") {
      setIsCustomOpen(true);
    }
  }, [period]);

  function handleSelectPeriod(nextPeriod: PeriodFilterKey): void {
    setCustomRangeError(null);
    if (nextPeriod === "custom") {
      setIsCustomOpen(true);
      if (draftFromDate && draftToDate && draftFromDate <= draftToDate) {
        onPeriodChange("custom", draftFromDate, draftToDate);
      }
      return;
    }
    setIsCustomOpen(false);
    onPeriodChange(nextPeriod);
  }

  function handleApplyCustomRange(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmedFrom = draftFromDate.trim();
    const trimmedTo = draftToDate.trim();

    if (!trimmedFrom || !trimmedTo) {
      setCustomRangeError(localCopy.customMissingDatesError);
      return;
    }
    if (trimmedFrom > trimmedTo) {
      setCustomRangeError(localCopy.customInvalidRangeError);
      return;
    }

    setCustomRangeError(null);
    onPeriodChange("custom", trimmedFrom, trimmedTo);
  }

  const summary = summaryResult?.ok ? summaryResult.data : null;
  const periodSummary = summary?.period_summary ?? null;
  const standing = summary?.as_of_standing ?? null;

  return (
    <div className="kg-section kg-earnings-screen">
      <div className="kg-section-header kg-earnings-header">
        <h1 id={pageHeadingId}>{copy.earnings.pageHeading}</h1>
        <button
          type="button"
          className="kg-btn kg-btn--secondary kg-earnings-refresh-btn"
          disabled={isLoadingSummary}
          aria-busy={isLoadingSummary}
          onClick={onRefreshSummary}
        >
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          <span>
            {isLoadingSummary
              ? strings.diagnostics.refreshingButton
              : copy.common.refresh}
          </span>
        </button>
      </div>

      {/* IST Period Selector */}
      <section
        className="kg-card kg-earnings-period-card"
        aria-label={localCopy.periodGroupLabel}
      >
        <div
          className="kg-period-bar"
          role="group"
          aria-label={localCopy.periodGroupLabel}
        >
          {PERIOD_OPTIONS.map((optionKey) => {
            const isPressed =
              optionKey === "custom"
                ? period === "custom" || isCustomOpen
                : period === optionKey && !isCustomOpen;
            return (
              <button
                key={optionKey}
                type="button"
                className="kg-period-btn"
                aria-pressed={isPressed}
                onClick={() => handleSelectPeriod(optionKey)}
              >
                <span>{copy.earnings.periodSelector[optionKey]}</span>
              </button>
            );
          })}
        </div>

        {isCustomOpen ? (
          <form
            className="kg-form-grid kg-earnings-custom-form"
            onSubmit={handleApplyCustomRange}
            noValidate
          >
            <div className="kg-field">
              <label className="kg-field-label" htmlFor={fromInputId}>
                {copy.earnings.periodSelector.fromDateLabel}
              </label>
              <input
                id={fromInputId}
                type="date"
                className="kg-input"
                value={draftFromDate}
                aria-invalid={customRangeError !== null}
                aria-describedby={customRangeError ? customErrorId : undefined}
                onChange={(e) => {
                  setDraftFromDate(e.target.value);
                  if (customRangeError) {
                    setCustomRangeError(null);
                  }
                }}
              />
            </div>

            <div className="kg-field">
              <label className="kg-field-label" htmlFor={toInputId}>
                {copy.earnings.periodSelector.toDateLabel}
              </label>
              <input
                id={toInputId}
                type="date"
                className="kg-input"
                value={draftToDate}
                aria-invalid={customRangeError !== null}
                aria-describedby={customRangeError ? customErrorId : undefined}
                onChange={(e) => {
                  setDraftToDate(e.target.value);
                  if (customRangeError) {
                    setCustomRangeError(null);
                  }
                }}
              />
            </div>

            <div className="kg-field kg-earnings-custom-actions">
              <button
                type="submit"
                className="kg-btn kg-btn--primary"
                disabled={isLoadingSummary}
              >
                <span>{copy.earnings.periodSelector.applyRange}</span>
              </button>
            </div>

            {customRangeError ? (
              <p
                id={customErrorId}
                role="alert"
                className="kg-field-error kg-earnings-custom-error"
              >
                {customRangeError}
              </p>
            ) : null}
          </form>
        ) : null}

        {summary ? (
          <p className="kg-field-hint kg-earnings-period-meta">
            {localCopy.todayIstLabel}:{" "}
            <strong className="kg-num">
              {formatIstDateLabel(summary.today_ist, copy.common.notSet)}
            </strong>
            {summary.period_window.from_date_ist || summary.period_window.to_date_ist ? (
              <>
                {" · "}
                {localCopy.activeWindowLabel}:{" "}
                <strong className="kg-num">
                  {formatIstDateLabel(
                    summary.period_window.from_date_ist,
                    copy.common.notSet,
                  )}
                  {" – "}
                  {formatIstDateLabel(
                    summary.period_window.to_date_ist,
                    copy.common.notSet,
                  )}
                </strong>
              </>
            ) : null}
          </p>
        ) : null}
      </section>

      {isLoadingSummary && !summaryResult ? (
        <div
          className="kg-skeleton kg-earnings-skeleton"
          aria-busy="true"
        >
          <p>{copy.common.loading}</p>
        </div>
      ) : null}

      {summaryResult && !summaryResult.ok ? (
        <StatusBanner
          tone="warning"
          statusLabel={strings.diagnostics.errors.title}
          title={localCopy.summaryLoadErrorTitle}
          body={resolveSummaryErrorMessage(summaryResult.error, strings)}
          locale={locale}
          role="alert"
          actions={
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              disabled={isLoadingSummary}
              onClick={onRefreshSummary}
            >
              <span>{copy.common.retry}</span>
            </button>
          }
        >
          <p className="kg-field-hint kg-earnings-error-meta">
            {strings.diagnostics.errors.codeLabel}:{" "}
            <strong>{summaryResult.error.code}</strong>
            {summaryResult.error.request_id ? (
              <>
                {" · "}
                {strings.diagnostics.errors.requestIdLabel}:{" "}
                <span className="kg-num">{summaryResult.error.request_id}</span>
              </>
            ) : null}
          </p>
        </StatusBanner>
      ) : null}

      {/* Zone 1: Confirmed Passbook Finances */}
      <section
        className="kg-zone-confirmed"
        aria-labelledby={confirmedHeadingId}
      >
        <div className="kg-section-header">
          <h2 id={confirmedHeadingId}>{copy.earnings.zone1Confirmed.heading}</h2>
          <span className="kg-pill kg-pill--confirmed">
            <CheckCircleIcon size={18} />
            <span>{copy.earnings.zone1Confirmed.badge}</span>
          </span>
        </div>

        <p className="kg-field-hint kg-earnings-zone-rule">
          {copy.earnings.zone1Confirmed.rule}
        </p>

        {periodSummary && standing ? (
          <>
            <div className="kg-equation-strip">
              <span>
                {copy.earnings.zone1Confirmed.acceptedEarned}:{" "}
                <strong className="kg-money">
                  {formatInrFromPaise(periodSummary.accepted_gross_paise)}
                </strong>
              </span>
              <span className="kg-equation-op" aria-hidden="true">
                −
              </span>
              {period === "all" && standing.total_advance_or_credit_paise === 0 ? (
                <>
                  <span>
                    {copy.earnings.zone1Confirmed.received}:{" "}
                    <strong className="kg-money">
                      {formatInrFromPaise(periodSummary.net_received_paise)}
                    </strong>
                  </span>
                  <span className="kg-equation-op" aria-hidden="true">
                    =
                  </span>
                  <span>
                    {copy.earnings.zone1Confirmed.outstanding}:{" "}
                    <strong className="kg-money">
                      {formatInrFromPaise(standing.total_outstanding_paise)}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {copy.earnings.zone2CostsNet.expenses}:{" "}
                    <strong className="kg-money">
                      {formatInrFromPaise(periodSummary.expenses_paise)}
                    </strong>
                  </span>
                  <span className="kg-equation-op" aria-hidden="true">
                    =
                  </span>
                  <span>
                    {copy.earnings.zone2CostsNet.netEarned}:{" "}
                    <strong className="kg-money">
                      {formatInrFromPaise(periodSummary.net_earned_paise)}
                    </strong>
                  </span>
                </>
              )}
            </div>

            <div className="kg-summary-grid">
              <div className="kg-metric-tile">
                <span className="kg-metric-label">
                  {copy.earnings.zone1Confirmed.acceptedEarned}
                </span>
                <span className="kg-metric-value kg-money">
                  {formatInrFromPaise(periodSummary.accepted_gross_paise)}
                </span>
                <span className="kg-field-hint">
                  {copy.earnings.zone1Confirmed.acceptedEarnedHint}
                </span>
              </div>

              <div className="kg-metric-tile">
                <span className="kg-metric-label">
                  {copy.earnings.zone1Confirmed.received}
                </span>
                <span className="kg-metric-value kg-money">
                  {formatInrFromPaise(periodSummary.net_received_paise)}
                </span>
                <span className="kg-field-hint">
                  {copy.earnings.zone1Confirmed.receivedHint}
                </span>
                {periodSummary.refunded_paise > 0 ? (
                  <span className="kg-field-hint">
                    {localCopy.refundNotePrefix}{" "}
                    <span className="kg-num">
                      {formatInrFromPaise(periodSummary.received_paise)}
                    </span>{" "}
                    {localCopy.grossReceivedLabel},{" "}
                    <span className="kg-num">
                      {formatInrFromPaise(periodSummary.refunded_paise)}
                    </span>{" "}
                    {localCopy.refundedLabel}
                  </span>
                ) : null}
              </div>

              {period === "all" ? (
                <>
                  <div className="kg-metric-tile kg-metric-tile--emphasis">
                    <span className="kg-metric-label">
                      {copy.earnings.zone1Confirmed.outstanding}
                    </span>
                    <span className="kg-metric-value kg-money">
                      {formatInrFromPaise(standing.total_outstanding_paise)}
                    </span>
                    <span className="kg-field-hint">
                      {copy.earnings.zone1Confirmed.outstandingHint}
                    </span>
                    <span className="kg-field-hint">
                      {localCopy.activeOrdersLabel}:{" "}
                      <strong className="kg-num">
                        {standing.active_orders_count}
                      </strong>
                      {" · "}
                      {localCopy.overdueOrdersLabel}:{" "}
                      <strong className="kg-num">
                        {standing.overdue_orders_count}
                      </strong>
                    </span>
                  </div>

                  {standing.total_advance_or_credit_paise > 0 ? (
                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone1Confirmed.advanceCredit}
                      </span>
                      <span className="kg-metric-value kg-money">
                        {formatInrFromPaise(
                          standing.total_advance_or_credit_paise,
                        )}
                      </span>
                      <span className="kg-field-hint">
                        {localCopy.advanceCreditNote}
                      </span>
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>

            {period !== "all" ? (
              <div className="kg-standing-callout">
                <div>
                  <span className="kg-metric-label">
                    {localCopy.standingAllTimeLabel} —{" "}
                    {copy.earnings.zone1Confirmed.outstanding}
                  </span>
                  <div className="kg-metric-value kg-money">
                    {formatInrFromPaise(standing.total_outstanding_paise)}
                  </div>
                  <p className="kg-field-hint">
                    {localCopy.activeOrdersLabel}:{" "}
                    <strong className="kg-num">
                      {standing.active_orders_count}
                    </strong>
                    {" · "}
                    {localCopy.overdueOrdersLabel}:{" "}
                    <strong className="kg-num">
                      {standing.overdue_orders_count}
                    </strong>
                  </p>
                </div>

                {standing.total_advance_or_credit_paise > 0 ? (
                  <div>
                    <span className="kg-metric-label">
                      {copy.earnings.zone1Confirmed.advanceCredit}
                    </span>
                    <div className="kg-money kg-earnings-callout-secondary-value">
                      {formatInrFromPaise(
                        standing.total_advance_or_credit_paise,
                      )}
                    </div>
                    <p className="kg-field-hint">
                      {localCopy.advanceCreditNote}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            <SpeechReadbackBar
              text={`${copy.earnings.zone1Confirmed.acceptedEarned} ${formatInrFromPaise(periodSummary.accepted_gross_paise)}, ${copy.earnings.zone1Confirmed.received} ${formatInrFromPaise(periodSummary.net_received_paise)}, ${copy.earnings.zone1Confirmed.outstanding} ${formatInrFromPaise(standing.total_outstanding_paise)}, ${copy.earnings.zone2CostsNet.netEarned} ${formatInrFromPaise(periodSummary.net_earned_paise)}, ${copy.earnings.zone2CostsNet.netCash} ${formatInrFromPaise(periodSummary.net_cash_paise)}.`}
              locale={locale}
              buttonLabel={getVoiceCopy(locale).readSummaryBtn}
            />
          </>
        ) : (
          <p className="kg-field-hint">{localCopy.summaryUnavailableNote}</p>
        )}
      </section>

      <div className="kg-earnings-secondary-grid">
        {/* Zone 2: Worker Costs & Net */}
        <section className="kg-zone-costs" aria-labelledby={costsHeadingId}>
          <div className="kg-section-header">
            <h2 id={costsHeadingId}>{copy.earnings.zone2CostsNet.heading}</h2>
            <span className="kg-pill kg-pill--info">
              <RupeeWalletIcon size={18} />
              <span>{copy.earnings.zone2CostsNet.expenses}</span>
            </span>
          </div>

          <p className="kg-field-hint kg-earnings-zone-rule">
            {copy.earnings.zone2CostsNet.expensesRuleNote}
          </p>

          {periodSummary ? (
            <dl className="kg-earnings-costs-list">
              <div className="kg-summary-row">
                <dt className="kg-summary-row-label">
                  <strong>{copy.earnings.zone2CostsNet.expenses}</strong>
                </dt>
                <dd className="kg-money kg-earnings-row-value">
                  {formatInrFromPaise(periodSummary.expenses_paise)}
                </dd>
              </div>

              <div className="kg-summary-row">
                <dt className="kg-summary-row-label">
                  <strong>{copy.earnings.zone2CostsNet.netEarned}</strong>
                </dt>
                <dd className="kg-money kg-earnings-row-value">
                  {formatInrFromPaise(periodSummary.net_earned_paise)}
                </dd>
              </div>

              <div className="kg-summary-row">
                <dt className="kg-summary-row-label">
                  <strong>{copy.earnings.zone2CostsNet.netCash}</strong>
                </dt>
                <dd className="kg-money kg-earnings-row-value">
                  {formatInrFromPaise(periodSummary.net_cash_paise)}
                </dd>
              </div>

              <div className="kg-summary-row">
                <dt className="kg-summary-row-label">
                  <strong>{copy.earnings.zone2CostsNet.effectiveHourlyIncome}</strong>
                  <span className="kg-summary-row-note">{localCopy.hourlyNote}</span>
                </dt>
                <dd className="kg-earnings-hourly-dd">
                  {periodSummary.hourly_status === "computed" &&
                  periodSummary.effective_hourly_paise !== null ? (
                    <>
                      <span className="kg-money kg-earnings-row-value">
                        {formatInrFromPaise(periodSummary.effective_hourly_paise)}/hr
                      </span>
                      <span className="kg-summary-row-note">
                        {copy.earnings.zone2CostsNet.minutesRecordedPrefix}{" "}
                        <span className="kg-num">
                          {periodSummary.recorded_minutes} {localCopy.minutesSuffix}
                        </span>
                      </span>
                    </>
                  ) : (
                    <span className="kg-field-hint kg-earnings-hourly-unrecorded">
                      {copy.earnings.zone2CostsNet.workingHoursNotRecorded}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="kg-field-hint">{localCopy.summaryUnavailableNote}</p>
          )}
        </section>

        {/* Zone 3: Conditional & Potential Values (Zero Client-Side Cross-Order Math) */}
        <section
          className="kg-zone-conditional"
          aria-labelledby={conditionalHeadingId}
        >
          <div className="kg-section-header">
            <h2 id={conditionalHeadingId}>
              {copy.earnings.zone3Conditional.heading}
            </h2>
            <span className="kg-pill kg-pill--conditional">
              <InfoIcon size={18} />
              <span>{copy.earnings.zone3Conditional.badge}</span>
            </span>
          </div>

          <p className="kg-field-hint kg-earnings-zone-rule">
            {copy.earnings.zone3Conditional.explanation}
          </p>

          {orders.length === 0 ? (
            <p className="kg-field-hint">{localCopy.noBatchesConditionalNote}</p>
          ) : (
            <div className="kg-earnings-conditional-list">
              {orders.map((item) => {
                const workLabel = formatWorkTypeLabel(item.order.work_type, locale);
                const unitLabel = formatUnitLabel(item.order.unit, locale);
                const statusLabel = localCopy.batchStatusLabels[item.order.status];
                return (
                  <div key={item.order.id} className="kg-earnings-batch-card">
                    <div className="kg-section-header">
                      <p className="kg-earnings-batch-title">
                        {workLabel} ·{" "}
                        <span className="kg-num">
                          {item.order.assigned_qty} {unitLabel}
                        </span>
                        {item.order.contractor_alias
                          ? ` · ${item.order.contractor_alias}`
                          : ""}
                      </p>
                      <span className="kg-pill kg-pill--neutral">
                        {statusLabel}
                      </span>
                    </div>

                    <div className="kg-summary-grid">
                      <div className="kg-metric-tile kg-metric-tile--conditional">
                        <span className="kg-metric-label">
                          {copy.earnings.zone3Conditional.orderPotentialValue}
                        </span>
                        <span className="kg-metric-value kg-money">
                          {formatInrFromPaise(item.summary.expected_gross_paise)}
                        </span>
                      </div>

                      <div className="kg-metric-tile kg-metric-tile--conditional">
                        <span className="kg-metric-label">
                          {copy.earnings.zone3Conditional.reworkConditionalPotential}
                        </span>
                        <span className="kg-metric-value kg-money">
                          {formatInrFromPaise(item.summary.rework_potential_paise)}
                        </span>
                      </div>

                      <div className="kg-metric-tile kg-metric-tile--conditional">
                        <span className="kg-metric-label">
                          {copy.earnings.zone3Conditional.unaccountedPotential}
                        </span>
                        <span className="kg-metric-value kg-money">
                          {formatInrFromPaise(item.summary.unaccounted_potential_paise)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="kg-action-group kg-earnings-actions">
        <button
          type="button"
          className="kg-btn kg-btn--primary"
          onClick={() => navigateTo(ROUTE_PATHS.work)}
        >
          <PassbookIcon size={20} />
          <span>{copy.earnings.activeOrdersBreakdownLink}</span>
        </button>
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          onClick={() => navigateTo(ROUTE_PATHS.speak)}
        >
          <span>{localCopy.backToSpeakLabel}</span>
        </button>
      </div>
    </div>
  );
}
