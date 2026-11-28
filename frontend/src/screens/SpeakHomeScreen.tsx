import { useEffect, useId, useRef, useState } from "react";
import {
  parseVoiceDraft,
  type ApiClientError,
  type ApiResult,
  type CapabilitiesResponse,
  type ConfirmedOperation,
  type DemoResetResponse,
  type HealthResponse,
  type OrderWithSummary,
  type VoiceParseResponse,
} from "../api/client";
import { buildWorkOrderPath, navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  LanguageIcon,
  MicIcon,
  PassbookIcon,
  RupeeWalletIcon,
  SettingsIcon,
  ShieldIcon,
} from "../components/Icons";
import type { DraftSessionInput } from "../components/SharedDraftReview";
import { StatusBanner } from "../components/StatusBanner";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
  type SampleUtteranceItem,
} from "../i18n/passbookCopy";
import {
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type AppStrings,
  type SupportedLocale,
} from "../i18n/strings";
import { formatInrFromPaise } from "../utils/format";

/** Props for the root `/` Speak Home screen (`SpeakHomeScreen`). */
export interface SpeakHomeScreenProps {
  locale: SupportedLocale;
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  healthResult: ApiResult<HealthResponse> | null;
  capabilitiesResult: ApiResult<CapabilitiesResponse> | null;
  isCheckingDiagnostics: boolean;
  onRefreshDiagnostics: () => void;
  orders: readonly OrderWithSummary[];
  activeOrder: OrderWithSummary | null;
  isLoadingOrders: boolean;
  ordersError: ApiClientError | null;
  onOpenDraft: (session: DraftSessionInput) => void;
  onResetDemo: (seedMode: "empty" | "canonical_demo") => Promise<ApiResult<DemoResetResponse>>;
  onSwitchBatch: () => void;
  lastSavedBanner: string | null;
  onDismissSavedBanner: () => void;
}

interface SpeakHomeLocalCopy {
  greetingEyebrow: string;
  greetingHeading: string;
  greetingSubtext: string;
  welcomeLanguageHeading: string;
  disclosureBullet1: string;
  disclosureBullet2: string;
  quickActionsNeedBatch: string;
  quickActionsNeedSelection: string;
  quickActionHints: {
    newOrder: string;
    progressExpense: string;
    delivery: string;
    payment: string;
    expenseTimeNote: string;
  };
  activeBatchHeading: string;
  workTypeLabel: string;
  contractorLabel: string;
  acceptedOfAssignedLabel: string;
  rateLabel: string;
  outstandingLabel: string;
  openBatchDetailLabel: string;
  ordersErrorTitle: string;
  confirmLoadDemoLabel: string;
  loadingDemoLabel: string;
  parsingSampleLabel: string;
  sampleParseNoticeTitle: string;
  connectionCardHeading: string;
  connectionReadyTitle: string;
  connectionReadyBody: string;
  connectionErrorTitle: string;
  connectionOpenSettings: string;
}

const SPEAK_HOME_COPY: Record<SupportedLocale, SpeakHomeLocalCopy> = {
  "en-IN": {
    greetingEyebrow: "Welcome to your passbook",
    greetingHeading: "Namaste — Keep your piecework clear in your own words",
    greetingSubtext:
      "Every piece counts. Every rupee matters. Choose your language below, record work via touch entry or labeled sample phrases, and verify server readiness.",
    welcomeLanguageHeading: "Choose your passbook language",
    disclosureBullet1: "No employer login, no AI account, and no API keys needed.",
    disclosureBullet2:
      "Zero real worker records or fabricated balances are stored here.",
    quickActionsNeedBatch:
      "Create your first work batch to enable progress, delivery, payment, and expense quick actions.",
    quickActionsNeedSelection:
      "Select an active work batch to record progress, deliveries, payments, or expenses.",
    quickActionHints: {
      newOrder: "Pieces assigned, unit & rate",
      progressExpense: "Completed pieces + optional thread cost",
      delivery: "Accepted, rework, rejected & unaccounted",
      payment: "Advance, partial, final or refund",
      expenseTimeNote: "Material cost, work minutes or note",
    },
    activeBatchHeading: "Active Work Batch",
    workTypeLabel: "Work type",
    contractorLabel: "Contractor",
    acceptedOfAssignedLabel: "Accepted / Assigned",
    rateLabel: "Agreed rate",
    outstandingLabel: "Outstanding",
    openBatchDetailLabel: "Open Batch Detail",
    ordersErrorTitle: "Could not load work batches",
    confirmLoadDemoLabel: "Confirm & Load Sample",
    loadingDemoLabel: "Loading sample...",
    parsingSampleLabel: "Preparing draft from sample...",
    sampleParseNoticeTitle: "Sample phrase needs clarification",
    connectionCardHeading: "Server & Keyless Readiness",
    connectionReadyTitle: "Local passbook server is connected",
    connectionReadyBody:
      "SQLite storage and keyless capabilities responded cleanly with zero secrets required.",
    connectionErrorTitle: "Could not confirm server readiness",
    connectionOpenSettings: "Open diagnostics in Settings",
  },
  "hi-IN": {
    greetingEyebrow: "आपकी पासबुक में स्वागत है",
    greetingHeading: "नमस्ते — अपने काम और पैसों का साफ हिसाब रखें",
    greetingSubtext:
      "हर पीस की गिनती, हर रुपये का हिसाब। नीचे भाषा चुनें, टच एंट्री या नमूना वाक्यों से काम दर्ज करें और सर्वर की स्थिति जांचें।",
    welcomeLanguageHeading: "अपनी पासबुक भाषा चुनें",
    disclosureBullet1:
      "कोई मालिक लॉगिन, AI खाता या API कुंजी की जरूरत नहीं है।",
    disclosureBullet2:
      "यहाँ कोई असली कारीगर डेटा या नकली कमाई नहीं दिखाई जाती।",
    quickActionsNeedBatch:
      "प्रगति, डिलीवरी, भुगतान और खर्च दर्ज करने के लिए पहले अपना पहला काम बैच बनाएँ।",
    quickActionsNeedSelection:
      "प्रगति, डिलीवरी, भुगतान या खर्च जोड़ने के लिए एक सक्रिय बैच चुनें।",
    quickActionHints: {
      newOrder: "मिले पीस, इकाई और तय रेट",
      progressExpense: "तैयार पीस + धागा/सामान खर्च",
      delivery: "स्वीकृत, सुधार, अस्वीकृत और हिसाब-बाकी",
      payment: "एडवांस, आंशिक, अंतिम या रिफ़ंड",
      expenseTimeNote: "खर्च, काम का समय या नोट",
    },
    activeBatchHeading: "सक्रिय काम बैच",
    workTypeLabel: "काम का प्रकार",
    contractorLabel: "ठेकेदार",
    acceptedOfAssignedLabel: "स्वीकृत / कुल काम",
    rateLabel: "तय रेट",
    outstandingLabel: "बाकी पैसा",
    openBatchDetailLabel: "बैच विवरण खोलें",
    ordersErrorTitle: "काम बैच लोड नहीं हो सके",
    confirmLoadDemoLabel: "पुष्टि करें और सैंपल लोड करें",
    loadingDemoLabel: "सैंपल लोड हो रहा है...",
    parsingSampleLabel: "सैंपल से ड्राफ्ट तैयार हो रहा है...",
    sampleParseNoticeTitle: "सैंपल के लिए स्पष्टीकरण ज़रूरी है",
    connectionCardHeading: "सर्वर और बिना-कुंजी तैयारी",
    connectionReadyTitle: "स्थानीय पासबुक सर्वर जुड़ा हुआ है",
    connectionReadyBody:
      "SQLite डेटाबेस और बिना-कुंजी क्षमता जांच सफलतापूर्वक तैयार मिली।",
    connectionErrorTitle: "सर्वर स्थिति की पुष्टि नहीं हो सकी",
    connectionOpenSettings: "सेटिंग्स में पूरी जांच देखें",
  },
  "ta-IN": {
    greetingEyebrow: "உங்கள் பாஸ்புக்கிற்கு வரவேற்கிறோம்",
    greetingHeading: "வணக்கம் — உங்கள் வேலை மற்றும் வருமானக் கணக்கைத் தெளிவாக வையுங்கள்",
    greetingSubtext:
      "ஒவ்வொரு எண்ணிக்கையும் முக்கியம். ஒவ்வொரு ரூபாயும் முக்கியம். கீழே மொழியைத் தேர்ந்தெடுத்து, தொடு உள்ளீடு அல்லது மாதிரி வாக்கியங்கள் வழியாகப் பதிவு செய்யவும்.",
    welcomeLanguageHeading: "உங்கள் பாஸ்புக் மொழியைத் தேர்ந்தெடுக்கவும்",
    disclosureBullet1:
      "முதலாளி உள்நுழைவு, AI கணக்கு அல்லது API சாவி எதுவும் தேவையில்லை.",
    disclosureBullet2:
      "உண்மையான தொழிலாளர் தரவோ போலியான வருமானமோ இங்கு சேமிக்கப்படவில்லை.",
    quickActionsNeedBatch:
      "முன்னேற்றம், வழங்கல், பணம் மற்றும் செலவைப் பதிவு செய்ய முதலில் உங்கள் முதல் வேலைத் தொகுப்பை உருவாக்கவும்.",
    quickActionsNeedSelection:
      "முன்னேற்றம், வழங்கல், பணம் அல்லது செலவைச் சேர்க்க செயலில் உள்ள தொகுப்பைத் தேர்ந்தெடுக்கவும்.",
    quickActionHints: {
      newOrder: "கொடுத்த எண்ணிக்கை, அலகு & வீதம்",
      progressExpense: "முடித்த வேலை + நூல்/பொருள் செலவு",
      delivery: "ஏற்றது, திருத்தம், நிராகரிப்பு & கணக்கிலாதது",
      payment: "முன்பணம், பகுதி, இறுதி அல்லது திருப்பம்",
      expenseTimeNote: "பொருள் செலவு, வேலை நேரம் அல்லது குறிப்பு",
    },
    activeBatchHeading: "செயலில் உள்ள வேலைத் தொகுப்பு",
    workTypeLabel: "வேலை வகை",
    contractorLabel: "ஒப்பந்ததாரர்",
    acceptedOfAssignedLabel: "ஏற்றது / மொத்தம்",
    rateLabel: "ஒப்புக்கொண்ட வீதம்",
    outstandingLabel: "நிலுவைத் தொகை",
    openBatchDetailLabel: "தொகுப்பு விவரத்தைத் திற",
    ordersErrorTitle: "வேலைத் தொகுப்புகளை ஏற்ற முடியவில்லை",
    confirmLoadDemoLabel: "உறுதிசெய்து மாதிரியை ஏற்று",
    loadingDemoLabel: "மாதிரி ஏற்றப்படுகிறது...",
    parsingSampleLabel: "மாதிரியிலிருந்து வரைவு தயாராகிறது...",
    sampleParseNoticeTitle: "மாதிரி வாக்கியத்திற்குத் தெளிவு தேவை",
    connectionCardHeading: "சேவையகம் மற்றும் சாவி-இல்லா தயார்நிலை",
    connectionReadyTitle: "உள்ளூர் பாஸ்புக் சேவையகம் இணைக்கப்பட்டுள்ளது",
    connectionReadyBody:
      "SQLite சேமிப்பகமும் சாவி-இல்லா திறன்களும் சாவிகள் இன்றி தயாராக உள்ளன.",
    connectionErrorTitle: "சேவையக நிலையை உறுதிப்படுத்த முடியவில்லை",
    connectionOpenSettings: "அமைப்புகளில் முழு நிலையைத் திறக்கவும்",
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

/**
 * Root `/` Speak Home workspace (`SpeakHomeScreen`) for KaamGawah Phase 3.
 *
 * Keeps the Phase 1 welcome + 3-locale switcher and diagnostics readiness,
 * adds the explicit Saved banner, an honest Phase-4-unavailable Speak card
 * paired with 5 large touch quick actions into `SharedDraftReview`, live
 * active-batch / empty-state cards (with explicit two-step demo seeding), and
 * labeled non-live sample phrase parsing via `/api/voice/parse`.
 */
export function SpeakHomeScreen({
  locale,
  onLocaleChange,
  healthResult,
  capabilitiesResult,
  isCheckingDiagnostics,
  onRefreshDiagnostics,
  orders,
  activeOrder,
  isLoadingOrders,
  ordersError,
  onOpenDraft,
  onResetDemo,
  onSwitchBatch,
  lastSavedBanner,
  onDismissSavedBanner,
}: SpeakHomeScreenProps) {
  const greetingHeadingId = useId();
  const micHeadingId = useId();
  const micNoteId = useId();
  const quickActionsHeadingId = useId();
  const quickActionsHintId = useId();
  const batchCardHeadingId = useId();
  const sampleHeadingId = useId();
  const connectionHeadingId = useId();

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
  const activeLocaleMeta = LOCALE_METADATA[locale];

  const firstFailure =
    healthResult && !healthResult.ok
      ? healthResult.error
      : capabilitiesResult && !capabilitiesResult.ok
        ? capabilitiesResult.error
        : null;

  const bothReady = Boolean(healthResult?.ok && capabilitiesResult?.ok);
  const hasOrders = orders.length > 0;
  const orderDependentDisabled = !activeOrder;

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
    <div className="kg-section">
      {lastSavedBanner ? (
        <div className="kg-saved-banner" role="status" aria-live="polite">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "var(--kg-space-2)",
              minWidth: 0,
              flex: "1 1 14rem",
            }}
          >
            <span className="kg-pill kg-pill--confirmed">
              <CheckCircleIcon size={20} />
              <span>{passbookCopy.common.savedBadge}</span>
            </span>
            <p style={{ fontWeight: 600 }}>{lastSavedBanner}</p>
          </div>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onDismissSavedBanner}
          >
            <span>{passbookCopy.draftReview.dismissSuccessAction}</span>
          </button>
        </div>
      ) : null}

      <section className="kg-card" aria-labelledby={greetingHeadingId}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "var(--kg-space-2)",
          }}
        >
          <span className="kg-pill kg-pill--info">
            <LanguageIcon size={20} />
            <span>{copy.greetingEyebrow}</span>
          </span>
          <span className="kg-pill kg-pill--worker">
            <ShieldIcon size={20} />
            <span>{strings.brand.workerOwnedBadge}</span>
          </span>
        </div>

        <h1 id={greetingHeadingId}>{copy.greetingHeading}</h1>
        <p>{copy.greetingSubtext}</p>

        <div
          className="kg-section"
          role="group"
          aria-label={copy.welcomeLanguageHeading}
        >
          <p className="kg-field-label">{copy.welcomeLanguageHeading}</p>
          <div className="kg-lang-group">
            {SUPPORTED_LOCALES.map((code) => {
              const meta = LOCALE_METADATA[code];
              const isSelected = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-pressed={isSelected}
                  className={
                    isSelected ? "kg-lang-btn kg-lang-btn--active" : "kg-lang-btn"
                  }
                  onClick={() => onLocaleChange(code)}
                >
                  <span>{meta.nativeLabel}</span>
                </button>
              );
            })}
          </div>
          <p className="kg-field-hint">
            <strong>{activeLocaleMeta.statusTag}:</strong>{" "}
            {activeLocaleMeta.disclosureNote}
          </p>
          <p className="kg-field-hint">{strings.languageSwitcher.scopeNote}</p>
        </div>
      </section>

      <StatusBanner
        tone="caution"
        statusLabel={strings.demoBanner.badge}
        title={strings.demoBanner.title}
        body={strings.demoBanner.body}
        locale={locale}
        role="region"
      >
        <ul
          style={{
            paddingInlineStart: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "var(--kg-space-1)",
          }}
        >
          <li>{copy.disclosureBullet1}</li>
          <li>{copy.disclosureBullet2}</li>
        </ul>
      </StatusBanner>

      <div className="kg-section kg-desktop-split">
        <div className="kg-section">
          <section className="kg-speak-hero" aria-labelledby={micHeadingId}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "var(--kg-space-2)",
              }}
            >
              <span className="kg-pill kg-pill--caution">
                <AlertTriangleIcon size={20} />
                <span>{strings.unavailable.phaseBadgePrefix}</span>
              </span>
            </div>

            <h2 id={micHeadingId}>{passbookCopy.speakHome.heroMicHeading}</h2>
            <p id={micNoteId} className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
              {passbookCopy.speakHome.heroMicDisabledNotice}
            </p>

            <button
              type="button"
              className="kg-btn kg-btn--speak"
              disabled
              aria-describedby={micNoteId}
            >
              <MicIcon size={24} />
              <span>{passbookCopy.speakHome.heroMicButtonLabel}</span>
            </button>

            <div className="kg-section" aria-labelledby={quickActionsHeadingId}>
              <h3 id={quickActionsHeadingId}>
                {passbookCopy.speakHome.quickActionsHeading}
              </h3>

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
                  <span>{passbookCopy.speakHome.quickActions.newOrder}</span>
                  <span className="kg-field-hint">
                    {copy.quickActionHints.newOrder}
                  </span>
                </button>

                <button
                  type="button"
                  className="kg-quick-tile"
                  disabled={orderDependentDisabled}
                  aria-describedby={
                    orderDependentDisabled ? quickActionsHintId : undefined
                  }
                  onClick={() =>
                    onOpenDraft({
                      preset: "progress_expense_bundle",
                      targetOrder: activeOrder,
                    })
                  }
                >
                  <span>
                    {passbookCopy.speakHome.quickActions.progressExpense}
                  </span>
                  <span className="kg-field-hint">
                    {copy.quickActionHints.progressExpense}
                  </span>
                </button>

                <button
                  type="button"
                  className="kg-quick-tile"
                  disabled={orderDependentDisabled}
                  aria-describedby={
                    orderDependentDisabled ? quickActionsHintId : undefined
                  }
                  onClick={() =>
                    onOpenDraft({
                      preset: "delivery_classified",
                      targetOrder: activeOrder,
                    })
                  }
                >
                  <span>{passbookCopy.speakHome.quickActions.delivery}</span>
                  <span className="kg-field-hint">
                    {copy.quickActionHints.delivery}
                  </span>
                </button>

                <button
                  type="button"
                  className="kg-quick-tile"
                  disabled={orderDependentDisabled}
                  aria-describedby={
                    orderDependentDisabled ? quickActionsHintId : undefined
                  }
                  onClick={() =>
                    onOpenDraft({
                      preset: "payment_received",
                      targetOrder: activeOrder,
                    })
                  }
                >
                  <span>{passbookCopy.speakHome.quickActions.payment}</span>
                  <span className="kg-field-hint">
                    {copy.quickActionHints.payment}
                  </span>
                </button>

                <button
                  type="button"
                  className="kg-quick-tile"
                  disabled={orderDependentDisabled}
                  aria-describedby={
                    orderDependentDisabled ? quickActionsHintId : undefined
                  }
                  onClick={() =>
                    onOpenDraft({
                      preset: "expense_recorded",
                      targetOrder: activeOrder,
                    })
                  }
                >
                  <span>
                    {passbookCopy.speakHome.quickActions.expenseTimeNote}
                  </span>
                  <span className="kg-field-hint">
                    {copy.quickActionHints.expenseTimeNote}
                  </span>
                </button>
              </div>
            </div>
          </section>

          <section className="kg-card" aria-labelledby={sampleHeadingId}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "var(--kg-space-2)",
              }}
            >
              <span className="kg-sample-tag">
                {passbookCopy.speakHome.sampleSection.title}
              </span>
            </div>

            <h2 id={sampleHeadingId}>
              {passbookCopy.speakHome.sampleSection.title}
            </h2>
            <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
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
                    <span className="kg-field-hint">{sample.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="kg-section">
          {isLoadingOrders && !hasOrders ? (
            <section className="kg-card" aria-labelledby={batchCardHeadingId}>
              <h2 id={batchCardHeadingId}>{copy.activeBatchHeading}</h2>
              <div
                className="kg-skeleton"
                aria-busy="true"
                aria-label={passbookCopy.common.loading}
                style={{ padding: "var(--kg-space-4)" }}
              >
                <p>{passbookCopy.common.loading}</p>
              </div>
            </section>
          ) : ordersError && !hasOrders ? (
            <section className="kg-card" aria-labelledby={batchCardHeadingId}>
              <h2 id={batchCardHeadingId}>{copy.activeBatchHeading}</h2>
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
              className="kg-card kg-card--confirmed"
              aria-labelledby={batchCardHeadingId}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "var(--kg-space-2)",
                }}
              >
                <span className="kg-pill kg-pill--info">
                  <PassbookIcon size={20} />
                  <span>{passbookCopy.workPassbook.emptyHeading}</span>
                </span>
                <span className="kg-pill kg-pill--worker">
                  <ShieldIcon size={20} />
                  <span>{strings.brand.workerOwnedBadge}</span>
                </span>
              </div>

              <h2 id={batchCardHeadingId}>
                {passbookCopy.workPassbook.emptyHeading}
              </h2>
              <p>{passbookCopy.workPassbook.emptyDescription}</p>

              <div className="kg-summary-grid">
                <div className="kg-metric-tile">
                  <span className="kg-metric-label">
                    {strings.emptyPassbook.earnedLabel}
                  </span>
                  <span className="kg-summary-row-note">
                    {strings.emptyPassbook.notRecordedValue}
                  </span>
                </div>
                <div className="kg-metric-tile">
                  <span className="kg-metric-label">
                    {strings.emptyPassbook.receivedLabel}
                  </span>
                  <span className="kg-summary-row-note">
                    {strings.emptyPassbook.notRecordedValue}
                  </span>
                </div>
                <div className="kg-metric-tile">
                  <span className="kg-metric-label">
                    {strings.emptyPassbook.outstandingLabel}
                  </span>
                  <span className="kg-summary-row-note">
                    {strings.emptyPassbook.notRecordedValue}
                  </span>
                </div>
              </div>

              <p className="kg-field-hint">
                {strings.emptyPassbook.zeroBalanceNote}
              </p>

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
                <div className="kg-banner kg-banner--caution" role="region">
                  <p style={{ color: "var(--kg-ink)" }}>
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
              className="kg-batch-card kg-batch-card--active"
              aria-labelledby={batchCardHeadingId}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "var(--kg-space-2)",
                }}
              >
                <span className="kg-pill kg-pill--info">
                  <PassbookIcon size={20} />
                  <span>{passbookCopy.workPassbook.activeBadge}</span>
                </span>
                <span className="kg-pill kg-pill--worker">
                  <ShieldIcon size={20} />
                  <span>{passbookCopy.common.workerReportedBadge}</span>
                </span>
                {activeOrder.order.is_demo_seed ? (
                  <span className="kg-sample-tag">
                    {passbookCopy.common.demoBadge}
                  </span>
                ) : null}
              </div>

              <h2 id={batchCardHeadingId}>
                {formatWorkTypeLabel(activeOrder.order.work_type, locale)}
              </h2>

              <div className="kg-summary-row">
                <span className="kg-summary-row-label">
                  {copy.workTypeLabel}
                </span>
                <span style={{ fontWeight: 600 }}>
                  {formatWorkTypeLabel(activeOrder.order.work_type, locale)} (
                  {formatUnitLabel(activeOrder.order.unit, locale)})
                </span>
              </div>

              <div className="kg-summary-row">
                <span className="kg-summary-row-label">
                  {copy.contractorLabel}
                </span>
                <span style={{ fontWeight: 600 }}>
                  {activeOrder.order.contractor_alias?.trim()
                    ? activeOrder.order.contractor_alias
                    : passbookCopy.common.notSet}
                </span>
              </div>

              <div className="kg-summary-row">
                <span className="kg-summary-row-label">
                  {copy.acceptedOfAssignedLabel}
                </span>
                <span className="kg-num" style={{ fontWeight: 700 }}>
                  {activeOrder.summary.accepted_qty} /{" "}
                  {activeOrder.summary.assigned_qty}{" "}
                  {formatUnitLabel(activeOrder.order.unit, locale)}
                </span>
              </div>

              <div className="kg-summary-row">
                <span className="kg-summary-row-label">{copy.rateLabel}</span>
                <span className="kg-money" style={{ fontWeight: 600 }}>
                  {formatInrFromPaise(activeOrder.order.agreed_rate_paise)}
                </span>
              </div>

              <div className="kg-summary-row">
                <span className="kg-summary-row-label">
                  {copy.outstandingLabel}
                </span>
                <span className="kg-money" style={{ fontWeight: 700 }}>
                  {formatInrFromPaise(activeOrder.summary.outstanding_paise)}
                </span>
              </div>

              {activeOrder.flags.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "var(--kg-space-2)",
                  }}
                >
                  {activeOrder.flags.map((flag) => (
                    <span key={flag.code} className="kg-pill kg-pill--caution">
                      <AlertTriangleIcon size={18} />
                      <span>{passbookCopy.flagCodes[flag.code]}</span>
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="kg-action-group">
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={onSwitchBatch}
                >
                  <span>{passbookCopy.common.switchBatchAction}</span>
                </button>
                <button
                  type="button"
                  className="kg-btn kg-btn--primary"
                  onClick={() =>
                    navigateTo(buildWorkOrderPath(activeOrder.order.id))
                  }
                >
                  <RupeeWalletIcon size={20} />
                  <span>{copy.openBatchDetailLabel}</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="kg-card" aria-labelledby={batchCardHeadingId}>
              <h2 id={batchCardHeadingId}>{copy.activeBatchHeading}</h2>
              <p>{passbookCopy.common.noActiveBatch}</p>
              <div className="kg-action-group">
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={onSwitchBatch}
                >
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

          <section className="kg-card" aria-labelledby={connectionHeadingId}>
            <h2 id={connectionHeadingId}>{copy.connectionCardHeading}</h2>

            {isCheckingDiagnostics && !healthResult && !capabilitiesResult ? (
              <div
                className="kg-skeleton"
                aria-busy="true"
                aria-label={strings.diagnostics.loadingLabel}
                style={{ padding: "var(--kg-space-4)" }}
              >
                <p>{strings.diagnostics.loadingLabel}</p>
              </div>
            ) : bothReady && healthResult?.ok && capabilitiesResult?.ok ? (
              <StatusBanner
                tone="ready"
                title={copy.connectionReadyTitle}
                body={copy.connectionReadyBody}
                locale={locale}
                role="status"
                actions={
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() => navigateTo(ROUTE_PATHS.settings)}
                  >
                    <SettingsIcon size={20} />
                    <span>{copy.connectionOpenSettings}</span>
                  </button>
                }
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "var(--kg-space-2)",
                  }}
                >
                  <span className="kg-pill kg-pill--confirmed">
                    <CheckCircleIcon size={20} />
                    <span>
                      {strings.diagnostics.labels.database}:{" "}
                      {healthResult.data.database}
                    </span>
                  </span>
                  <span className="kg-pill kg-pill--info">
                    <span>
                      {strings.diagnostics.labels.keylessMode}:{" "}
                      {capabilitiesResult.data.keyless_mode
                        ? strings.diagnostics.values.yes
                        : strings.diagnostics.values.no}
                    </span>
                  </span>
                </div>
              </StatusBanner>
            ) : firstFailure ? (
              <StatusBanner
                tone="warning"
                title={copy.connectionErrorTitle}
                body={formatApiErrorSummary(firstFailure, strings)}
                locale={locale}
                role="alert"
                actions={
                  <>
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      disabled={isCheckingDiagnostics}
                      onClick={onRefreshDiagnostics}
                    >
                      <span>
                        {isCheckingDiagnostics
                          ? strings.diagnostics.refreshingButton
                          : strings.diagnostics.errors.retryButton}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      onClick={() => navigateTo(ROUTE_PATHS.settings)}
                    >
                      <SettingsIcon size={20} />
                      <span>{copy.connectionOpenSettings}</span>
                    </button>
                  </>
                }
              >
                <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
                  {strings.diagnostics.errors.codeLabel}:{" "}
                  <strong>{firstFailure.code}</strong>
                </p>
              </StatusBanner>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
