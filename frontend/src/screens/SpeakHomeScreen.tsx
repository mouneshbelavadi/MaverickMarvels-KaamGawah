import { useId } from "react";
import type {
  ApiClientError,
  ApiResult,
  CapabilitiesResponse,
  HealthResponse,
} from "../api/client";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  LanguageIcon,
  MicIcon,
  SettingsIcon,
  ShieldIcon,
} from "../components/Icons";
import { PassbookEmptyCard } from "../components/PassbookEmptyCard";
import { StatusBanner } from "../components/StatusBanner";
import {
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type AppStrings,
  type SupportedLocale,
} from "../i18n/strings";

/** Props for the root `/` Speak Home screen. */
export interface SpeakHomeScreenProps {
  /** Active display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Updates the selected UI locale and syncs `<html lang>`. */
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  /** Latest `/api/health` check result, or `null` before the first response. */
  healthResult: ApiResult<HealthResponse> | null;
  /** Latest `/api/capabilities` check result, or `null` before the first response. */
  capabilitiesResult: ApiResult<CapabilitiesResponse> | null;
  /** True while `/api/health` and `/api/capabilities` checks are in flight. */
  isCheckingDiagnostics: boolean;
  /** Re-runs `/api/health` and `/api/capabilities` checks on demand. */
  onRefreshDiagnostics: () => void;
}

interface SpeakCopy {
  greetingEyebrow: string;
  greetingHeading: string;
  greetingSubtext: string;
  welcomeLanguageHeading: string;
  disclosureBullet1: string;
  disclosureBullet2: string;
  voicePrivacyNote: string;
  ledgerSavingNote: string;
  connectionCardHeading: string;
  connectionReadyTitle: string;
  connectionReadyBody: string;
  connectionErrorTitle: string;
  connectionOpenSettings: string;
}

const SPEAK_COPY: Record<SupportedLocale, SpeakCopy> = {
  "en-IN": {
    greetingEyebrow: "Welcome to your passbook",
    greetingHeading: "Namaste — Keep your piecework clear in your own words",
    greetingSubtext:
      "Every piece counts. Every rupee matters. Choose your preferred language below to inspect the empty passbook and verify server readiness.",
    welcomeLanguageHeading: "Choose your passbook language",
    disclosureBullet1: "No employer login, no AI account, and no API keys needed.",
    disclosureBullet2:
      "Zero real worker records or fabricated balances are stored here.",
    voicePrivacyNote:
      "Private audio never autoplays on load. Voice capture and spoken playback will stay strictly user-triggered once added in Phase 4.",
    ledgerSavingNote:
      "Ledger event creation and explicit Confirm / Correct / Cancel saving arrive in Phases 2–3.",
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
      "हर पीस की गिनती, हर रुपये का हिसाब। नीचे अपनी भाषा चुनें, खाली पासबुक देखें और सर्वर कनेक्शन की स्थिति जांचें।",
    welcomeLanguageHeading: "अपनी पासबुक भाषा चुनें",
    disclosureBullet1:
      "कोई मालिक लॉगिन, AI खाता या API कुंजी की जरूरत नहीं है।",
    disclosureBullet2:
      "यहाँ कोई असली कारीगर डेटा या नकली कमाई नहीं दिखाई जाती।",
    voicePrivacyNote:
      "पेज खुलने पर कभी अपने-आप ऑडियो नहीं चलता। Phase 4 में जुड़ने पर भी माइक और आवाज़ केवल आपके बटन दबाने पर चलेंगे।",
    ledgerSavingNote:
      "लेजर में एंट्री बनाना और 'पुष्टि / सुधार / रद्द' करके सेव करना Phase 2–3 में जुड़ेगा।",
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
      "ஒவ்வொரு எண்ணிக்கையும் முக்கியம். ஒவ்வொரு ரூபாயும் முக்கியம். கீழே மொழியைத் தேர்ந்தெடுத்து காலி பாஸ்புக்கையும் சேவையகத் தயார்நிலையையும் சரிபார்க்கவும்.",
    welcomeLanguageHeading: "உங்கள் பாஸ்புக் மொழியைத் தேர்ந்தெடுக்கவும்",
    disclosureBullet1:
      "முதலாளி உள்நுழைவு, AI கணக்கு அல்லது API சாவி எதுவும் தேவையில்லை.",
    disclosureBullet2:
      "உண்மையான தொழிலாளர் தரவோ போலியான வருமானமோ இங்கு சேமிக்கப்படவில்லை.",
    voicePrivacyNote:
      "பக்கம் திறக்கும்போது தானியங்கி ஒலி எப்போதும் இயங்காது. Phase 4-இல் சேர்க்கப்பட்ட பிறகும் உங்கள் விருப்பப்படி மட்டுமே குரல் இயங்கும்.",
    ledgerSavingNote:
      "கணக்குப் பதிவு மற்றும் உறுதிசெய்தல் / திருத்துதல் / ரத்து செய்தல் Phase 2–3-இல் வரும்.",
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

/**
 * Root `/` landing workspace (`SpeakHomeScreen`) for KaamGawah — Bolti Passbook.
 *
 * Presents a calm branded welcome with language choice buttons, synthetic-demo
 * and worker-ownership disclosures, the `PassbookEmptyCard`, an honest
 * unavailable voice/ledger card (never faking mic capture or autoplay audio),
 * and live connection readiness status.
 */
export function SpeakHomeScreen({
  locale,
  onLocaleChange,
  healthResult,
  capabilitiesResult,
  isCheckingDiagnostics,
  onRefreshDiagnostics,
}: SpeakHomeScreenProps) {
  const greetingHeadingId = useId();
  const micHeadingId = useId();
  const micNoteId = useId();
  const connectionHeadingId = useId();

  const strings = getStrings(locale);
  const copy = SPEAK_COPY[locale];
  const activeLocaleMeta = LOCALE_METADATA[locale];

  const firstFailure =
    healthResult && !healthResult.ok
      ? healthResult.error
      : capabilitiesResult && !capabilitiesResult.ok
        ? capabilitiesResult.error
        : null;

  const bothReady = Boolean(healthResult?.ok && capabilitiesResult?.ok);

  return (
    <div className="kg-section">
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
          <PassbookEmptyCard
            locale={locale}
            headingLevel="h2"
            onPrimaryAction={() => navigateTo(ROUTE_PATHS.work)}
            onSecondaryAction={() => navigateTo(ROUTE_PATHS.settings)}
          />
        </div>

        <div className="kg-section">
          <section className="kg-card" aria-labelledby={micHeadingId}>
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

            <h2 id={micHeadingId}>{strings.unavailable.microphoneHeading}</h2>
            <p>{strings.unavailable.microphoneBody}</p>

            <button
              type="button"
              className="kg-btn kg-btn--speak"
              disabled
              aria-describedby={micNoteId}
            >
              <MicIcon size={24} />
              <span>{strings.unavailable.microphoneButtonLabel}</span>
            </button>

            <div id={micNoteId} className="kg-section">
              <p className="kg-field-hint">{copy.ledgerSavingNote}</p>
              <p className="kg-field-hint">{copy.voicePrivacyNote}</p>
            </div>

            <div className="kg-card kg-card--conditional">
              <p style={{ fontWeight: 700 }}>
                {strings.unavailable.ledgerHeading}
              </p>
              <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
                {strings.unavailable.ledgerBody}
              </p>
            </div>
          </section>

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
