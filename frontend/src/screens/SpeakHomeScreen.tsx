import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  parseVoiceDraft,
  type ApiClientError,
  type ApiResult,
  type CapabilitiesResponse,
  type ConfirmedOperation,
  type DemoResetResponse,
  type HealthResponse,
  type OrderHeader,
  type OrderReconciliationSummary,
  type OrderWithSummary,
  type VoiceParseResponse,
  type WarningDTO,
  type WorkEventDTO,
} from "../api/client";
import { buildWorkOrderPath, navigateTo } from "../app/router";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  HistoryClockIcon,
  PassbookIcon,
  RupeeWalletIcon,
  SettingsIcon,
  ShieldIcon,
  SwitchArrowsIcon,
} from "../components/Icons";
import type { DraftSessionInput } from "../components/SharedDraftReview";
import { PendingQueuePanel } from "../components/PendingQueuePanel";
import { StatusBanner } from "../components/StatusBanner";
import { VoiceCapturePanel } from "../components/VoiceCapturePanel";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
  type SampleUtteranceItem,
} from "../i18n/passbookCopy";
import { getStrings, type AppStrings, type SupportedLocale } from "../i18n/strings";
import { formatInrFromPaise, formatIstDateLabel } from "../utils/format";

/** Props for the Speaking Work Journal `/` home screen (`SpeakHomeScreen`). */
export interface SpeakHomeScreenProps {
  locale: SupportedLocale;
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  onNavigateTab?: (tab: "speak" | "work" | "earnings" | "settings") => void;
  workerName?: string | null;
  healthResult: ApiResult<HealthResponse> | null;
  capabilitiesResult: ApiResult<CapabilitiesResponse> | null;
  isCheckingDiagnostics: boolean;
  onRefreshDiagnostics: () => void;
  orders: readonly OrderWithSummary[];
  activeOrder: OrderWithSummary | null;
  recentEvents?: readonly WorkEventDTO[];
  isLoadingOrders: boolean;
  ordersError: ApiClientError | null;
  onOpenDraft: (session: DraftSessionInput) => void;
  onResetDemo: (seedMode: "empty" | "canonical_demo") => Promise<ApiResult<DemoResetResponse>>;
  onSwitchBatch: () => void;
  onDraftSaved?: (result: {
    order: OrderHeader;
    summary: OrderReconciliationSummary;
    warnings: WarningDTO[];
    message: string;
  }) => void;
  onRefreshWorkspace?: () => Promise<void>;
}

interface SpeakHomeLocalCopy {
  taskQuestion: string;
  taskQuestionWithNamePrefix: string;
  heroHeadline: string;
  greetingSub: string;
  shortcuts: {
    gotWork: string;
    finishedWork: string;
    deliveredWork: string;
    gotPaid: string;
  };
  quickActionsNeedBatch: string;
  quickActionsNeedSelection: string;
  activeBatchHeading: string;
  completedOfAssignedTemplate: string;
  acceptedCountTemplate: string;
  contractorLabel: string;
  rateLabel: string;
  outstandingLabel: string;
  recentActivityHeading: string;
  recentActivityEmpty: string;
  ordersErrorTitle: string;
  confirmLoadDemoLabel: string;
  loadingDemoLabel: string;
  parsingSampleLabel: string;
  sampleParseNoticeTitle: string;
}

const SPEAK_HOME_COPY: Record<SupportedLocale, SpeakHomeLocalCopy> = {
  "en-IN": {
    taskQuestion: "What work did you do?",
    taskQuestionWithNamePrefix: "Namaste",
    heroHeadline: "Speak your work, we'll keep the record.",
    greetingSub: "Record your work, track payments, and keep every rupee safe.",
    shortcuts: {
      gotWork: "Got work",
      finishedWork: "Finished work",
      deliveredWork: "Delivered work",
      gotPaid: "Got paid",
    },
    quickActionsNeedBatch:
      "Create your first work batch to unlock progress, delivery, payment, and expense shortcuts.",
    quickActionsNeedSelection:
      "Select an active work batch to record progress, deliveries, payments, or expenses.",
    activeBatchHeading: "Active batch",
    completedOfAssignedTemplate: "completed",
    acceptedCountTemplate: "accepted",
    contractorLabel: "Contractor",
    rateLabel: "Agreed rate",
    outstandingLabel: "Still to receive",
    recentActivityHeading: "Last confirmed activity",
    recentActivityEmpty: "No confirmed entries yet on this batch.",
    ordersErrorTitle: "Could not load work batches",
    confirmLoadDemoLabel: "Confirm & Load Sample",
    loadingDemoLabel: "Loading sample…",
    parsingSampleLabel: "Preparing draft from sample…",
    sampleParseNoticeTitle: "Sample phrase needs clarification",
  },
  "hi-IN": {
    taskQuestion: "आज आपने कौन-सा काम किया?",
    taskQuestionWithNamePrefix: "नमस्ते",
    heroHeadline: "अपना काम बोलें, हम पूरा हिसाब रखेंगे।",
    greetingSub: "अपना काम दर्ज करें, भुगतान देखें, और हर रुपये का हिसाब सुरक्षित रखें।",
    shortcuts: {
      gotWork: "नया काम मिला",
      finishedWork: "काम पूरा हुआ",
      deliveredWork: "माल दिया (डिलीवरी)",
      gotPaid: "पैसे मिले",
    },
    quickActionsNeedBatch:
      "प्रगति, डिलीवरी, भुगतान और खर्च दर्ज करने के लिए पहले अपना पहला काम बैच बनाएँ।",
    quickActionsNeedSelection:
      "प्रगति, डिलीवरी, भुगतान या खर्च जोड़ने के लिए एक सक्रिय बैच चुनें।",
    activeBatchHeading: "सक्रिय बैच",
    completedOfAssignedTemplate: "पूरा हुआ",
    acceptedCountTemplate: "स्वीकृत",
    contractorLabel: "ठेकेदार",
    rateLabel: "तय रेट",
    outstandingLabel: "बाकी पैसा",
    recentActivityHeading: "पिछली पक्की एंट्रियाँ",
    recentActivityEmpty: "इस बैच में अभी कोई पक्की एंट्री नहीं है।",
    ordersErrorTitle: "काम बैच लोड नहीं हो सके",
    confirmLoadDemoLabel: "पुष्टि करें और सैंपल लोड करें",
    loadingDemoLabel: "सैंपल लोड हो रहा है…",
    parsingSampleLabel: "सैंपल से ड्राफ्ट तैयार हो रहा है…",
    sampleParseNoticeTitle: "सैंपल के लिए स्पष्टीकरण ज़रूरी है",
  },
  "ta-IN": {
    taskQuestion: "இன்று என்ன வேலை செய்தீர்கள்?",
    taskQuestionWithNamePrefix: "வணக்கம்",
    heroHeadline: "உங்கள் வேலையைப் பேசுங்கள், நாங்கள் கணக்கை வைத்திருப்போம்.",
    greetingSub: "உங்கள் வேலையைப் பதிவு செய்து, பண வரவையும் ஒவ்வொரு ரூபாயையும் பாதுகாப்பாக வையுங்கள்.",
    shortcuts: {
      gotWork: "புதிய வேலை கிடைத்தது",
      finishedWork: "வேலை முடிந்தது",
      deliveredWork: "பொருள் வழங்கியது",
      gotPaid: "பணம் கிடைத்தது",
    },
    quickActionsNeedBatch:
      "முன்னேற்றம், வழங்கல், பணம் மற்றும் செலவைப் பதிவு செய்ய முதலில் உங்கள் முதல் வேலைத் தொகுப்பை உருவாக்கவும்.",
    quickActionsNeedSelection:
      "முன்னேற்றம், வழங்கல், பணம் அல்லது செலவைச் சேர்க்க செயலில் உள்ள தொகுப்பைத் தேர்ந்தெடுக்கவும்.",
    activeBatchHeading: "செயலில் உள்ள தொகுப்பு",
    completedOfAssignedTemplate: "முடிந்தது",
    acceptedCountTemplate: "ஏற்கப்பட்டவை",
    contractorLabel: "ஒப்பந்ததாரர்",
    rateLabel: "ஒப்புக்கொண்ட வீதம்",
    outstandingLabel: "வர வேண்டிய நிலுவை",
    recentActivityHeading: "கடைசி உறுதியான பதிவுகள்",
    recentActivityEmpty: "இந்தத் தொகுப்பில் இன்னும் பதிவுகள் இல்லை.",
    ordersErrorTitle: "வேலைத் தொகுப்புகளை ஏற்ற முடியவில்லை",
    confirmLoadDemoLabel: "உறுதிசெய்து மாதிரியை ஏற்று",
    loadingDemoLabel: "மாதிரி ஏற்றப்படுகிறது…",
    parsingSampleLabel: "மாதிரியிலிருந்து வரைவு தயாராகிறது…",
    sampleParseNoticeTitle: "மாதிரி வாக்கியத்திற்குத் தெளிவு தேவை",
  },
  "te-IN": {
    taskQuestion: "ఈరోజు ఏ పని చేశారు?",
    taskQuestionWithNamePrefix: "నమస్కారం",
    heroHeadline: "మీ పనిని చెప్పండి, మేము పూర్తి లెక్క ఉంచుతాము.",
    greetingSub: "మీ పనిని నమోదు చేయండి, చెల్లింపులను చూడండి, ప్రతి రూపాయిని భద్రంగా ఉంచండి.",
    shortcuts: {
      gotWork: "పని వచ్చింది",
      finishedWork: "పని పూర్తయింది",
      deliveredWork: "సరుకు ఇచ్చాము",
      gotPaid: "డబ్బు వచ్చింది",
    },
    quickActionsNeedBatch: "పని, డెలివరీ, చెల్లింపు నమోదు కోసం మొదటి పని బ్యాచ్‌ను సృష్టించండి.",
    quickActionsNeedSelection: "నమోదు చేయడానికి సక్రియ పని బ్యాచ్‌ను ఎంచుకోండి.",
    activeBatchHeading: "యాక్టివ్ బ్యాచ్",
    completedOfAssignedTemplate: "పూర్తయింది",
    acceptedCountTemplate: "ఆమోదించినవి",
    contractorLabel: "కాంట్రాక్టర్",
    rateLabel: "ఒప్పుకున్న రేటు",
    outstandingLabel: "రావలసిన బాకీ",
    recentActivityHeading: "ఇటీవలి నిర్ధారించిన నమోదులు",
    recentActivityEmpty: "ఇంకా నిర్ధారించిన నమోదులు లేవు.",
    ordersErrorTitle: "పని బ్యాచ్‌లు లోడ్ కాలేదు",
    confirmLoadDemoLabel: "డెమో బ్యాచ్ లోడ్ చేయండి",
    loadingDemoLabel: "లోడ్ అవుతోంది…",
    parsingSampleLabel: "సమీక్షిస్తోంది…",
    sampleParseNoticeTitle: "మరింత స్పష్టత అవసరం",
  },
  "kn-IN": {
    taskQuestion: "ಇಂದು ನೀವು ಯಾವ ಕೆಲಸ ಮಾಡಿದಿರಿ?",
    taskQuestionWithNamePrefix: "ನಮಸ್ಕಾರ",
    heroHeadline: "ನಿಮ್ಮ ಕೆಲಸವನ್ನು ಹೇಳಿ, ನಾವು ಲೆಕ್ಕವನ್ನು ಇಡುತ್ತೇವೆ.",
    greetingSub: "ನಿಮ್ಮ ಕೆಲಸವನ್ನು ದಾಖಲಿಸಿ, ಪಾವತಿಗಳನ್ನು ನೋಡಿ, ಪ್ರತಿ ರೂಪಾಯಿಯನ್ನೂ ಸುರಕ್ಷಿತವಾಗಿಡಿ.",
    shortcuts: {
      gotWork: "ಕೆಲಸ ಸಿಕ್ಕಿದೆ",
      finishedWork: "ಕೆಲಸ ಮುಗಿದಿದೆ",
      deliveredWork: "ಕೆಲಸ ಕೊಟ್ಟಿದ್ದೇವೆ",
      gotPaid: "ಹಣ ಬಂದಿದೆ",
    },
    quickActionsNeedBatch: "ಕೆಲಸ, ವಿತರಣೆ, ಪಾವತಿ ದಾಖಲಿಸಲು ಮೊದಲ ಬ್ಯಾಚ್ ಆರಂಭಿಸಿ.",
    quickActionsNeedSelection: "ದಾಖಲಿಸಲು ಸಕ್ರಿಯ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆಯ್ಕೆಮಾಡಿ.",
    activeBatchHeading: "ಸಕ್ರಿಯ ಬ್ಯಾಚ್",
    completedOfAssignedTemplate: "ಪೂರ್ಣಗೊಂಡಿದೆ",
    acceptedCountTemplate: "ಸ್ವೀಕೃತ",
    contractorLabel: "ಗುತ್ತಿಗೆದಾರರು",
    rateLabel: "ಒಪ್ಪಿದ ದರ",
    outstandingLabel: "ಬರಬೇಕಾದ ಬಾಕಿ",
    recentActivityHeading: "ಕೊನೆಯ ದೃಢಪಡಿಸಿದ ದಾಖಲೆಗಳು",
    recentActivityEmpty: "ಈ ಬ್ಯಾಚ್‌ನಲ್ಲಿ ಇನ್ನೂ ದಾಖಲೆಗಳಿಲ್ಲ.",
    ordersErrorTitle: "ಬ್ಯಾಚ್‌ಗಳು ಲೋಡ್ ಆಗಿಲ್ಲ",
    confirmLoadDemoLabel: "ಡೆಮೊ ಬ್ಯಾಚ್ ಲೋಡ್ ಮಾಡಿ",
    loadingDemoLabel: "ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
    parsingSampleLabel: "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…",
    sampleParseNoticeTitle: "ಹೆಚ್ಚಿನ ವಿವರಣೆ ಅಗತ್ಯವಿದೆ",
  },
  "ml-IN": {
    taskQuestion: "ഇന്ന് എന്താണ് ജോലി ചെയ്തത്?",
    taskQuestionWithNamePrefix: "നമസ്കാരം",
    heroHeadline: "നിങ്ങളുടെ ജോലി പറയൂ, ഞങ്ങൾ കണക്ക് സൂക്ഷിക്കാം.",
    greetingSub: "നിങ്ങളുടെ ജോലി രേഖപ്പെടുത്തൂ, പേയ്‌മെന്റുകൾ കാണൂ, ഓരോ രൂപയും സുരക്ഷിതമാക്കൂ.",
    shortcuts: {
      gotWork: "ജോലി ലഭിച്ചു",
      finishedWork: "ജോലി തീർന്നു",
      deliveredWork: "സാധനം നൽകി",
      gotPaid: "പണം ലഭിച്ചു",
    },
    quickActionsNeedBatch: "ജോലി, ഡെലിവറി, പേയ്‌മെന്റ് എന്നിവ രേഖപ്പെടുത്താൻ ആദ്യ ബാച്ച് തുടങ്ങുക.",
    quickActionsNeedSelection: "വിവരങ്ങൾ രേഖപ്പെടുത്താൻ സജീവ വർക്ക് ബാച്ച് തിരഞ്ഞെടുക്കുക.",
    activeBatchHeading: "സജീവ ബാച്ച്",
    completedOfAssignedTemplate: "പൂർത്തിയായി",
    acceptedCountTemplate: "അംഗീകരിച്ചു",
    contractorLabel: "കോൺട്രാക്ടർ",
    rateLabel: "നിരക്ക്",
    outstandingLabel: "ലഭിക്കാനുള്ള തുക",
    recentActivityHeading: "അവസാനത്തെ സ്ഥിരീകരിച്ച രേഖകൾ",
    recentActivityEmpty: "ഈ ബാച്ചിൽ ഇതുവരെ രേഖകളില്ല.",
    ordersErrorTitle: "ബാച്ചുകൾ ലോഡ് ചെയ്യാനായില്ല",
    confirmLoadDemoLabel: "ഡെമോ ബാച്ച് ലോഡ് ചെയ്യുക",
    loadingDemoLabel: "ലോഡ് ചെയ്യുന്നു…",
    parsingSampleLabel: "പരിശോധിക്കുന്നു…",
    sampleParseNoticeTitle: "വിശദീകരണം ആവശ്യമാണ്",
  },
};

function formatApiErrorSummary(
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

function resolveSamplePreset(
  sampleId: SampleUtteranceItem["id"],
  intent: VoiceParseResponse["intent"],
): DraftSessionInput["preset"] {
  if (intent === "create_order" || sampleId === "create_order") {
    return "create_order";
  }
  if (intent === "record_delivery" || sampleId === "delivery") {
    return "delivery_classified";
  }
  if (
    intent === "record_payment" ||
    intent === "record_refund" ||
    sampleId === "payment"
  ) {
    return "payment_received";
  }
  if (intent === "record_expense") {
    return "expense_recorded";
  }
  return "progress_expense_bundle";
}

function formatRecentEventSummary(
  ev: WorkEventDTO,
  unitLabel: string,
): string {
  switch (ev.event_kind) {
    case "order_created":
    case "order_amended":
      return ev.quantity !== null
        ? `${ev.quantity} ${unitLabel}${ev.unit_rate_paise ? ` @ ${formatInrFromPaise(ev.unit_rate_paise)}` : ""}`
        : "";
    case "progress_added":
      return ev.quantity !== null ? `+${ev.quantity} ${unitLabel}` : "";
    case "delivery_classified":
      return `${ev.accepted_qty ?? 0} / ${ev.delivered_qty ?? 0} ${unitLabel}`;
    case "payment_received":
    case "payment_refunded":
    case "expense_recorded":
      return ev.amount_paise !== null ? formatInrFromPaise(ev.amount_paise) : "";
    case "work_time_recorded":
      return ev.duration_minutes !== null ? `${ev.duration_minutes}m` : "";
    case "discrepancy_noted":
      return ev.amount_paise !== null ? formatInrFromPaise(ev.amount_paise) : "";
  }
}

/**
 * Root `/` Speaking Work Journal workspace (`SpeakHomeScreen`).
 *
 * Focuses directly on voice logging ("What work did you do?") paired cleanly on wide screens
 * with the contextual Active Batch summary, recent confirmed entries, Pending Audio Queue,
 * and labeled non-live Sample input testing.
 */
export function SpeakHomeScreen({
  locale,
  onLocaleChange,
  onNavigateTab,
  workerName,
  healthResult: _healthResult,
  capabilitiesResult: _capabilitiesResult,
  isCheckingDiagnostics: _isCheckingDiagnostics,
  onRefreshDiagnostics: _onRefreshDiagnostics,
  orders,
  activeOrder,
  recentEvents = [],
  isLoadingOrders,
  ordersError,
  onOpenDraft,
  onResetDemo,
  onSwitchBatch,
  onDraftSaved,
  onRefreshWorkspace,
}: SpeakHomeScreenProps) {
  const quickActionsHeadingId = useId();
  const quickActionsHintId = useId();
  const batchCardHeadingId = useId();
  const sampleHeadingId = useId();

  const [demoConfirmOpen, setDemoConfirmOpen] = useState<boolean>(false);
  const [isResettingDemo, setIsResettingDemo] = useState<boolean>(false);
  const [demoResetError, setDemoResetError] = useState<string | null>(null);
  const [pendingSampleId, setPendingSampleId] = useState<
    SampleUtteranceItem["id"] | null
  >(null);
  const [sampleNotice, setSampleNotice] = useState<string | null>(null);

  const sampleAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      sampleAbortRef.current?.abort();
      sampleAbortRef.current = null;
    };
  }, []);

  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const copy = SPEAK_HOME_COPY[locale];

  const hasOrders = orders.length > 0;
  const orderDependentDisabled = !activeOrder;

  const lastConfirmedEvents = useMemo(
    () =>
      recentEvents
        .filter((ev) => ev.status === "effective")
        .slice(-3)
        .reverse(),
    [recentEvents],
  );

  const greetingTitle = workerName
    ? `${copy.taskQuestionWithNamePrefix}, ${workerName}`
    : copy.taskQuestion;
  const heroTitle = copy.heroHeadline;

  async function handleConfirmLoadDemo(): Promise<void> {
    if (isResettingDemo) {
      return;
    }
    setDemoResetError(null);
    setIsResettingDemo(true);
    const result = await onResetDemo("canonical_demo");
    setIsResettingDemo(false);
    if (!result.ok) {
      setDemoResetError(formatApiErrorSummary(result.error, strings));
      return;
    }
    setDemoConfirmOpen(false);
  }

  async function handleSampleClick(sample: SampleUtteranceItem): Promise<void> {
    sampleAbortRef.current?.abort();
    const controller = new AbortController();
    sampleAbortRef.current = controller;

    setSampleNotice(null);
    setPendingSampleId(sample.id);

    const result = await parseVoiceDraft(
      {
        transcript: sample.transcript,
        locale,
        active_order_id: activeOrder?.order.id ?? null,
      },
      controller.signal,
    );

    if (
      controller.signal.aborted ||
      sampleAbortRef.current !== controller ||
      (!result.ok && result.error.kind === "aborted")
    ) {
      return;
    }

    setPendingSampleId(null);

    if (!result.ok) {
      setSampleNotice(formatApiErrorSummary(result.error, strings));
      return;
    }

    const parsed = result.data;
    const preset = resolveSamplePreset(sample.id, parsed.intent);
    const resolvedTargetOrder =
      activeOrder ??
      (parsed.resolved_order_id
        ? (orders.find((item) => item.order.id === parsed.resolved_order_id) ??
          null)
        : null);

    const confirmedOps = parsed.operations.filter(
      (op): op is ConfirmedOperation =>
        typeof op === "object" &&
        op !== null &&
        "kind" in op &&
        typeof op.kind === "string" &&
        [
          "order_created",
          "progress_added",
          "delivery_classified",
          "payment_received",
          "payment_refunded",
          "expense_recorded",
          "work_time_recorded",
          "discrepancy_noted",
        ].includes(op.kind),
    );

    if (
      parsed.intent === "clarify" ||
      parsed.intent === "unsupported" ||
      confirmedOps.length === 0 ||
      (preset !== "create_order" && !resolvedTargetOrder)
    ) {
      setSampleNotice(
        parsed.clarification_prompt?.text ??
        passbookCopy.draftReview.genericValidationError,
      );
      return;
    }

    onOpenDraft({
      preset,
      targetOrder: preset === "create_order" ? activeOrder : resolvedTargetOrder,
      prefillOperations: confirmedOps,
      rawTranscript: sample.transcript,
      saveTranscript: false,
      startInReview: true,
    });
  }

  return (
    <div className="kg-speak-layout">
      {/* Left Column: Focal Voice Stage + 4 Concise Shortcuts */}
      <div className="kg-speak-column">
        <VoiceCapturePanel
          locale={locale}
          orders={orders}
          activeOrder={activeOrder}
          greetingTitle={greetingTitle}
          greetingSubtitle={copy.greetingSub}
          heroTitle={heroTitle}
          onOpenDraft={onOpenDraft}
          onNavigateTab={onNavigateTab}
          onLocaleChange={onLocaleChange}
          onDraftSaved={onDraftSaved}
          onRefreshWorkspace={onRefreshWorkspace}
        />

        <section className="kg-shortcuts-card" aria-labelledby={quickActionsHeadingId}>
          <div className="kg-section-header">
            <h2 id={quickActionsHeadingId}>
              {passbookCopy.speakHome.quickActionsHeading}
            </h2>
            <button
              type="button"
              className="kg-btn kg-btn--ghost kg-shortcuts-extra-btn"
              disabled={orderDependentDisabled}
              onClick={() =>
                onOpenDraft({
                  preset: "expense_recorded",
                  targetOrder: activeOrder,
                })
              }
            >
              <SettingsIcon size={18} />
              <span>{passbookCopy.speakHome.quickActions.expenseTimeNote}</span>
            </button>
          </div>

          {orderDependentDisabled ? (
            <p id={quickActionsHintId} className="kg-field-hint">
              {hasOrders
                ? copy.quickActionsNeedSelection
                : copy.quickActionsNeedBatch}
            </p>
          ) : null}

          <div className="kg-quick-grid">
            <button
              type="button"
              className="kg-quick-tile"
              onClick={() => onOpenDraft({ preset: "create_order" })}
            >
              <span className="kg-tile-icon" aria-hidden="true">
                <PassbookIcon size={20} />
              </span>
              <div className="kg-tile-copy">
                <span className="kg-tile-title">{copy.shortcuts.gotWork}</span>
                <span className="kg-tile-sub">
                  {passbookCopy.speakHome.quickActions.newOrder}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="kg-quick-tile"
              disabled={orderDependentDisabled}
              aria-describedby={orderDependentDisabled ? quickActionsHintId : undefined}
              onClick={() =>
                onOpenDraft({
                  preset: "progress_expense_bundle",
                  targetOrder: activeOrder,
                })
              }
            >
              <span className="kg-tile-icon" aria-hidden="true">
                <CheckCircleIcon size={20} />
              </span>
              <div className="kg-tile-copy">
                <span className="kg-tile-title">{copy.shortcuts.finishedWork}</span>
                <span className="kg-tile-sub">
                  {passbookCopy.speakHome.quickActions.progressExpense}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="kg-quick-tile"
              disabled={orderDependentDisabled}
              aria-describedby={orderDependentDisabled ? quickActionsHintId : undefined}
              onClick={() =>
                onOpenDraft({
                  preset: "delivery_classified",
                  targetOrder: activeOrder,
                })
              }
            >
              <span className="kg-tile-icon" aria-hidden="true">
                <AlertTriangleIcon size={20} />
              </span>
              <div className="kg-tile-copy">
                <span className="kg-tile-title">{copy.shortcuts.deliveredWork}</span>
                <span className="kg-tile-sub">
                  {passbookCopy.speakHome.quickActions.delivery}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="kg-quick-tile"
              disabled={orderDependentDisabled}
              aria-describedby={orderDependentDisabled ? quickActionsHintId : undefined}
              onClick={() =>
                onOpenDraft({
                  preset: "payment_received",
                  targetOrder: activeOrder,
                })
              }
            >
              <span className="kg-tile-icon" aria-hidden="true">
                <RupeeWalletIcon size={20} />
              </span>
              <div className="kg-tile-copy">
                <span className="kg-tile-title">{copy.shortcuts.gotPaid}</span>
                <span className="kg-tile-sub">
                  {passbookCopy.speakHome.quickActions.payment}
                </span>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Right Column: Contextual Active Batch, Recent Journal Activity, Offline Queue & Samples */}
      <div className="kg-speak-column">
        {isLoadingOrders && !hasOrders ? (
          <section className="kg-journal-batch-card" aria-labelledby={batchCardHeadingId}>
            <h2 id={batchCardHeadingId} className="kg-batch-title">
              {copy.activeBatchHeading}
            </h2>
            <div
              className="kg-skeleton kg-batch-skeleton"
              aria-busy="true"
              aria-label={passbookCopy.common.loading}
            >
              <p>{passbookCopy.common.loading}</p>
            </div>
          </section>
        ) : ordersError && !hasOrders ? (
          <section className="kg-journal-batch-card" aria-labelledby={batchCardHeadingId}>
            <h2 id={batchCardHeadingId} className="kg-batch-title">
              {copy.activeBatchHeading}
            </h2>
            <StatusBanner
              tone="warning"
              title={copy.ordersErrorTitle}
              body={formatApiErrorSummary(ordersError, strings)}
              locale={locale}
              role="alert"
            />
            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--primary"
                onClick={() => onOpenDraft({ preset: "create_order" })}
              >
                <PassbookIcon size={20} />
                <span>{passbookCopy.speakHome.createFirstBatch}</span>
              </button>
            </div>
          </section>
        ) : !hasOrders ? (
          <section
            className="kg-journal-batch-card kg-card--confirmed"
            aria-labelledby={batchCardHeadingId}
          >
            <div className="kg-section-header">
              <span className="kg-pill kg-pill--worker">
                <ShieldIcon size={18} />
                <span>{strings.brand.workerOwnedBadge}</span>
              </span>
            </div>

            <h2 id={batchCardHeadingId} className="kg-batch-title">
              {passbookCopy.workPassbook.emptyHeading}
            </h2>
            <p className="kg-field-hint kg-empty-batch-desc">
              {passbookCopy.workPassbook.emptyDescription}
            </p>

            <div className="kg-summary-grid">
              <div className="kg-metric-tile">
                <span className="kg-metric-label">{strings.emptyPassbook.earnedLabel}</span>
                <span className="kg-summary-row-note">{strings.emptyPassbook.notRecordedValue}</span>
              </div>
              <div className="kg-metric-tile">
                <span className="kg-metric-label">{strings.emptyPassbook.receivedLabel}</span>
                <span className="kg-summary-row-note">{strings.emptyPassbook.notRecordedValue}</span>
              </div>
              <div className="kg-metric-tile">
                <span className="kg-metric-label">{strings.emptyPassbook.outstandingLabel}</span>
                <span className="kg-summary-row-note">{strings.emptyPassbook.notRecordedValue}</span>
              </div>
            </div>

            {demoResetError ? (
              <StatusBanner
                tone="warning"
                title={copy.ordersErrorTitle}
                body={demoResetError}
                locale={locale}
                role="alert"
              />
            ) : null}

            {demoConfirmOpen ? (
              <div
                className="kg-banner kg-banner--caution"
                role="region"
                aria-label={copy.confirmLoadDemoLabel}
              >
                <p className="kg-demo-confirm-prompt">
                  {passbookCopy.speakHome.demoConfirmPrompt}
                </p>
                <div className="kg-action-group">
                  <button
                    type="button"
                    className="kg-btn kg-btn--primary"
                    disabled={isResettingDemo}
                    onClick={() => {
                      void handleConfirmLoadDemo();
                    }}
                  >
                    <span>
                      {isResettingDemo
                        ? copy.loadingDemoLabel
                        : copy.confirmLoadDemoLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    disabled={isResettingDemo}
                    onClick={() => {
                      setDemoConfirmOpen(false);
                      setDemoResetError(null);
                    }}
                  >
                    <span>{passbookCopy.common.cancel}</span>
                  </button>
                </div>
              </div>
            ) : null}

            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--primary"
                onClick={() => onOpenDraft({ preset: "create_order" })}
              >
                <PassbookIcon size={20} />
                <span>{passbookCopy.speakHome.createFirstBatch}</span>
              </button>

              {!demoConfirmOpen ? (
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => {
                    setDemoResetError(null);
                    setDemoConfirmOpen(true);
                  }}
                >
                  <span>{passbookCopy.speakHome.loadDemoBatchLabel}</span>
                </button>
              ) : null}
            </div>
          </section>
        ) : activeOrder ? (
          <section
            className="kg-journal-batch-card"
            aria-labelledby={batchCardHeadingId}
          >
            <div className="kg-section-header">
              <div>
                <p className="kg-batch-eyebrow">{copy.activeBatchHeading}</p>
                <h2 id={batchCardHeadingId} className="kg-batch-title">
                  {formatWorkTypeLabel(activeOrder.order.work_type, locale)}
                  {activeOrder.order.contractor_alias?.trim()
                    ? ` · ${activeOrder.order.contractor_alias.trim()}`
                    : ""}
                </h2>
              </div>
              <button
                type="button"
                className="kg-btn kg-btn--switch-batch"
                onClick={onSwitchBatch}
              >
                <SwitchArrowsIcon size={18} />
                <span>{passbookCopy.common.switchBatchAction}</span>
              </button>
            </div>

            <div className="kg-batch-balance-row">
              <div>
                <span className="kg-metric-label">{copy.outstandingLabel}</span>
                <p className="kg-field-hint kg-num">
                  {copy.rateLabel}:{" "}
                  {formatInrFromPaise(activeOrder.order.agreed_rate_paise)} /{" "}
                  {formatUnitLabel(activeOrder.order.unit, locale)}
                </p>
              </div>
              <span className="kg-amount--hero kg-money">
                {formatInrFromPaise(activeOrder.summary.outstanding_paise)}
              </span>
            </div>

            {/* Completed progress and Accepted pieces shown separately */}
            <div className="kg-progress-block">
              <div className="kg-progress-meta kg-num">
                <span>
                  <strong>
                    {activeOrder.summary.completed_qty} / {activeOrder.summary.assigned_qty}
                  </strong>{" "}
                  {formatUnitLabel(activeOrder.order.unit, locale)}{" "}
                  {copy.completedOfAssignedTemplate}
                </span>
                <span>
                  <strong>{activeOrder.summary.accepted_qty}</strong>{" "}
                  {copy.acceptedCountTemplate}
                </span>
              </div>
              <div className="kg-progress-track" aria-hidden="true">
                <div
                  className="kg-progress-fill"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        Math.round(
                          (activeOrder.summary.completed_qty /
                            Math.max(1, activeOrder.summary.assigned_qty)) *
                          100,
                        ),
                      ),
                    )}%`,
                  }}
                />
              </div>
            </div>

            {activeOrder.flags.length > 0 ? (
              <div className="kg-filter-row">
                {activeOrder.flags.map((flag) => (
                  <span key={flag.code} className="kg-pill kg-pill--caution">
                    <AlertTriangleIcon size={16} />
                    <span>{passbookCopy.flagCodes[flag.code]}</span>
                  </span>
                ))}
              </div>
            ) : null}

            {/* Last confirmed journal entries */}
            <div className="kg-recent-section">
              <div className="kg-section-header">
                <span className="kg-recent-heading-label">
                  <HistoryClockIcon size={18} />
                  <span>{copy.recentActivityHeading}</span>
                </span>
                <button
                  type="button"
                  className="kg-btn kg-btn--ghost"
                  onClick={() => navigateTo(buildWorkOrderPath(activeOrder.order.id))}
                >
                  <span>{passbookCopy.workPassbook.actions.inspectBatch}</span>
                </button>
              </div>

              {lastConfirmedEvents.length > 0 ? (
                <ul className="kg-recent-list">
                  {lastConfirmedEvents.map((ev) => (
                    <li key={ev.id} className="kg-recent-row">
                      <span className="kg-recent-kind">
                        {passbookCopy.eventKinds[ev.event_kind]}
                      </span>
                      <span className="kg-recent-meta kg-num">
                        {formatRecentEventSummary(
                          ev,
                          formatUnitLabel(activeOrder.order.unit, locale),
                        )}{" "}
                        · {formatIstDateLabel(ev.occurred_date_ist, "")}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="kg-field-hint">{copy.recentActivityEmpty}</p>
              )}
            </div>
          </section>
        ) : (
          <section className="kg-journal-batch-card" aria-labelledby={batchCardHeadingId}>
            <h2 id={batchCardHeadingId} className="kg-batch-title">
              {copy.activeBatchHeading}
            </h2>
            <p>{passbookCopy.common.noActiveBatch}</p>
            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={onSwitchBatch}
              >
                <SwitchArrowsIcon size={18} />
                <span>{passbookCopy.common.switchBatchAction}</span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--primary"
                onClick={() => onOpenDraft({ preset: "create_order" })}
              >
                <PassbookIcon size={20} />
                <span>{passbookCopy.workPassbook.actions.newBatch}</span>
              </button>
            </div>
          </section>
        )}

        <PendingQueuePanel
          locale={locale}
          orders={orders}
          activeOrder={activeOrder}
          onOpenDraft={onOpenDraft}
        />

        <details className="kg-card kg-disclosure">
          <summary className="kg-disclosure-summary" id={sampleHeadingId}>
            <span>{passbookCopy.speakHome.sampleSection.title}</span>
          </summary>

          <div className="kg-disclosure-body">
            <p className="kg-field-hint">
              {passbookCopy.speakHome.sampleSection.disclaimer}
            </p>

            {sampleNotice ? (
              <StatusBanner
                tone="caution"
                title={copy.sampleParseNoticeTitle}
                body={sampleNotice}
                locale={locale}
                role="status"
                actions={
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() => setSampleNotice(null)}
                  >
                    <span>{passbookCopy.common.close}</span>
                  </button>
                }
              />
            ) : null}

            <div className="kg-sample-grid">
              {passbookCopy.speakHome.sampleSection.samples.map((sample) => {
                const isParsingThis = pendingSampleId === sample.id;
                const isBusy = pendingSampleId !== null;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    className="kg-sample-btn"
                    disabled={isBusy}
                    onClick={() => {
                      void handleSampleClick(sample);
                    }}
                  >
                    <span>
                      {isParsingThis ? copy.parsingSampleLabel : sample.label}
                    </span>
                    <span className="kg-field-hint">{sample.transcript}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
