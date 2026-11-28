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
  InfoIcon,
  LanguageIcon,
  SettingsIcon,
  ShieldIcon,
} from "../components/Icons";
import { StatusBanner } from "../components/StatusBanner";
import {
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type AppStrings,
  type SupportedLocale,
} from "../i18n/strings";

/** Props for the `/settings` Settings, Language, Diagnostics & Privacy screen. */
export interface SettingsScreenProps {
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
  /** UTC timestamp of the last completed diagnostics check, if any. */
  lastCheckedUtc: string | null;
  /** Re-fetches `/api/health` and `/api/capabilities` on demand. */
  onRefreshDiagnostics: () => void;
}

interface SettingsCopy {
  pageHeading: string;
  languageCardHeading: string;
  coverageHeading: string;
  coveragePoints: readonly string[];
  lastCheckedLabel: string;
  privacyHeading: string;
  privacyPoints: readonly string[];
  upcomingHeading: string;
}

const SETTINGS_COPY: Record<SupportedLocale, SettingsCopy> = {
  "en-IN": {
    pageHeading: "Settings, Language & Diagnostics",
    languageCardHeading: "Passbook Language & Honest Scope",
    coverageHeading: "Separate capability tracking (no fake 6-language claim)",
    coveragePoints: [
      "Active UI shell locales: English (en-IN), Hindi / Hinglish (hi-IN, unreviewed draft), and Tamil (ta-IN, provisional & unreviewed; kn-IN swap option retained before Phase 3/4 lock).",
      "Deferred locales: Telugu (te-IN) and Marathi (mr-IN) remain deferred and are not advertised as active.",
      "UI text availability does not guarantee browser speech recognition (STT) or speech synthesis (TTS) voices on every phone; speech coverage is checked separately at runtime in Phase 4.",
    ],
    lastCheckedLabel: "Last checked (UTC)",
    privacyHeading: "Local Storage, Privacy & Worker Ownership",
    privacyPoints: [
      "Records stay on your local passbook server (SQLite inside the container volume) with no employer login, no cloud telemetry, and zero bundled API keys.",
      "Shared-device privacy: KaamGawah never autoplays private financial balances when a page opens.",
      "This synthetic demo workspace is strictly non-legal personal record-keeping (\"according to your records\").",
    ],
    upcomingHeading: "Controls Arriving in Phases 2–5",
  },
  "hi-IN": {
    pageHeading: "सेटिंग्स, भाषा और सिस्टम जांच",
    languageCardHeading: "पासबुक भाषा और ईमानदार भाषा सीमा",
    coverageHeading: "अलग-अलग क्षमता जांच (कोई नकली 6-भाषा दावा नहीं)",
    coveragePoints: [
      "सक्रिय UI भाषाएँ: English (en-IN), हिन्दी / Hinglish (hi-IN, स्पीकर समीक्षा बाकी), और तमिल (ta-IN, अस्थायी व समीक्षा बाकी; Phase 3/4 लॉक से पहले kn-IN विकल्प खुला है)।",
      "स्थगित भाषाएँ: तेलुगु (te-IN) और मराठी (mr-IN) अभी स्थगित हैं और सक्रिय नहीं दिखाई जातीं।",
      "UI अनुवाद होने का अर्थ यह नहीं है कि हर फ़ोन में ब्राउज़र वॉइस पहचान (STT) या आवाज़ (TTS) मौजूद हो; Phase 4 में ब्राउज़र आवाज़ जांच अलग से होगी।",
    ],
    lastCheckedLabel: "आखिरी जांच (UTC)",
    privacyHeading: "स्थानीय डेटा, गोपनीयता और कारीगर स्वामित्व",
    privacyPoints: [
      "आपका डेटा आपके स्थानीय सर्वर (कंटेनर वॉल्यूम में SQLite) में रहता है — कोई मालिक लॉगिन नहीं, कोई क्लाउड ट्रैकिंग नहीं और कोई API कुंजी नहीं।",
      "साझा फ़ोन गोपनीयता: पेज खुलने पर निजी कमाई या बैलेंस कभी अपने-आप बोलकर नहीं सुनाया जाता।",
      "यह सिंथेटिक डेमो मोड केवल 'आपके रिकॉर्ड के अनुसार' निजी हिसाब रखने के लिए है, कानूनी प्रमाण के लिए नहीं।",
    ],
    upcomingHeading: "Phase 2–5 में आने वाले नियंत्रण",
  },
  "ta-IN": {
    pageHeading: "அமைப்புகள், மொழி & கணினி நிலை",
    languageCardHeading: "பாஸ்புக் மொழி மற்றும் நேர்மையான மொழி வரம்பு",
    coverageHeading: "தனித்தனி திறன் நிலை (போலி 6-மொழி கூற்று இல்லை)",
    coveragePoints: [
      "செயலில் உள்ள UI மொழிகள்: English (en-IN), हिन्दी / Hinglish (hi-IN, சரிபார்ப்பு நிலுவை), மற்றும் தமிழ் (ta-IN, தற்காலிகம் & சரிபார்ப்பு நிலுவை; Phase 3/4-க்கு முன் kn-IN மாற்று வாய்ப்பு உள்ளது).",
      "ஒத்திவைக்கப்பட்ட மொழிகள்: தெலுங்கு (te-IN) மற்றும் மராத்தி (mr-IN) ஒத்திவைக்கப்பட்டுள்ளன.",
      "UI உரை இருப்பது எல்லா கைபேசிகளிலும் உலாவி பேச்சு அறிதல் (STT) அல்லது குரல் வாசிப்பு (TTS) இயங்கும் என்பதற்கு உத்தரவாதம் அல்ல; Phase 4-இல் தனித்தனியே சரிபார்க்கப்படும்.",
    ],
    lastCheckedLabel: "கடைசியாகச் சரிபார்த்தது (UTC)",
    privacyHeading: "உள்ளூர் சேமிப்பு, தனியுரிமை & தொழிலாளர் உரிமை",
    privacyPoints: [
      "தகவல்கள் உங்கள் உள்ளூர் சேவையகத்தில் (SQLite) மட்டுமே இருக்கும் — முதலாளி உள்நுழைவு இல்லை, மேகக் கண்காணிப்பு இல்லை, API சாவிகள் இல்லை.",
      "பகிரப்பட்ட கைபேசி தனியுரிமை: பக்கம் திறக்கும்போது தனிப்பட்ட வருமானத் தொகைகள் தானாக வாசிக்கப்படாது.",
      "இந்த மாதிரி முறை 'உங்கள் பதிவுகளின்படி' தனிப்பட்ட குறிப்புக்காக மட்டுமே; சட்டச் சான்று அல்ல.",
    ],
    upcomingHeading: "Phase 2–5-இல் வரும் கட்டுப்பாடுகள்",
  },
};

function resolveErrorMessage(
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

interface DiagnosticRowProps {
  label: string;
  value: string;
}

function DiagnosticRow({ label, value }: DiagnosticRowProps) {
  return (
    <div className="kg-summary-row">
      <dt className="kg-summary-row-label">{label}</dt>
      <dd
        className="kg-num"
        style={{
          fontWeight: 600,
          overflowWrap: "anywhere",
          minWidth: 0,
          maxWidth: "100%",
        }}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * Settings, Language, Live Diagnostics & Privacy screen (`/settings`).
 *
 * Provides accessible locale switching, live `/api/health` and `/api/capabilities`
 * diagnostic cards with an explicit Refresh action (displaying zero secrets),
 * honest language-coverage notes, and local-privacy explanations.
 */
export function SettingsScreen({
  locale,
  onLocaleChange,
  healthResult,
  capabilitiesResult,
  isCheckingDiagnostics,
  lastCheckedUtc,
  onRefreshDiagnostics,
}: SettingsScreenProps) {
  const pageHeadingId = useId();
  const langHeadingId = useId();
  const diagHeadingId = useId();
  const healthHeadingId = useId();
  const capabilitiesHeadingId = useId();
  const privacyHeadingId = useId();

  const strings = getStrings(locale);
  const copy = SETTINGS_COPY[locale];

  function renderErrorCard(error: ApiClientError, heading: string) {
    return (
      <StatusBanner
        tone="warning"
        statusLabel={strings.diagnostics.errors.title}
        title={heading}
        body={resolveErrorMessage(error, strings)}
        locale={locale}
        role="alert"
        actions={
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
        }
      >
        <div className="kg-section">
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {strings.diagnostics.errors.codeLabel}:{" "}
            <strong>{error.code}</strong>
          </p>
          {error.request_id ? (
            <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
              {strings.diagnostics.errors.requestIdLabel}:{" "}
              <span className="kg-num">{error.request_id}</span>
            </p>
          ) : null}
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {error.retryable
              ? strings.diagnostics.errors.retryableHint
              : strings.diagnostics.errors.nonRetryableHint}
          </p>
        </div>
      </StatusBanner>
    );
  }

  return (
    <div className="kg-section">
      <div className="kg-section-header">
        <h1 id={pageHeadingId}>{copy.pageHeading}</h1>
        <span className="kg-pill kg-pill--caution">
          <AlertTriangleIcon size={20} />
          <span>{strings.unavailable.phaseBadgePrefix}</span>
        </span>
      </div>

      <section className="kg-card" aria-labelledby={langHeadingId}>
        <div className="kg-section-header">
          <h2 id={langHeadingId}>{copy.languageCardHeading}</h2>
          <span className="kg-pill kg-pill--info">
            <LanguageIcon size={20} />
            <span>{strings.languageSwitcher.label}</span>
          </span>
        </div>

        <div
          className="kg-lang-group"
          role="group"
          aria-label={strings.languageSwitcher.ariaLabel}
        >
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
          <strong>{LOCALE_METADATA[locale].statusTag}:</strong>{" "}
          {LOCALE_METADATA[locale].disclosureNote}
        </p>

        <div className="kg-card kg-card--conditional">
          <p style={{ fontWeight: 700 }}>{copy.coverageHeading}</p>
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {strings.languageSwitcher.scopeNote}
          </p>
          <ul
            style={{
              paddingInlineStart: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "var(--kg-space-1)",
            }}
          >
            {copy.coveragePoints.map((point) => (
              <li key={point} className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="kg-card" aria-labelledby={diagHeadingId}>
        <div className="kg-section-header">
          <div style={{ minWidth: 0, flex: "1 1 12rem" }}>
            <h2 id={diagHeadingId}>{strings.diagnostics.sectionTitle}</h2>
            <p className="kg-field-hint">
              {strings.diagnostics.sectionSubtitle}
            </p>
          </div>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            disabled={isCheckingDiagnostics}
            aria-busy={isCheckingDiagnostics}
            onClick={onRefreshDiagnostics}
          >
            <SettingsIcon size={20} />
            <span>
              {isCheckingDiagnostics
                ? strings.diagnostics.refreshingButton
                : strings.diagnostics.refreshButton}
            </span>
          </button>
        </div>

        {lastCheckedUtc ? (
          <p className="kg-field-hint">
            {copy.lastCheckedLabel}:{" "}
            <span className="kg-num">{lastCheckedUtc}</span>
          </p>
        ) : null}

        {isCheckingDiagnostics && !healthResult && !capabilitiesResult ? (
          <div
            className="kg-skeleton"
            aria-busy="true"
            style={{ padding: "var(--kg-space-4)" }}
          >
            <p>{strings.diagnostics.loadingLabel}</p>
          </div>
        ) : (
          <div className="kg-section">
            <section
              className="kg-card kg-card--confirmed"
              aria-labelledby={healthHeadingId}
            >
              <div className="kg-section-header">
                <h3 id={healthHeadingId}>
                  {strings.diagnostics.healthHeading}
                </h3>
                {healthResult?.ok ? (
                  <span className="kg-pill kg-pill--confirmed">
                    <CheckCircleIcon size={20} />
                    <span>{strings.diagnostics.values.healthy}</span>
                  </span>
                ) : null}
              </div>

              {healthResult?.ok ? (
                <dl>
                  <DiagnosticRow
                    label={strings.diagnostics.labels.status}
                    value={healthResult.data.status}
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.database}
                    value={healthResult.data.database}
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.schemaVersion}
                    value={String(healthResult.data.schema_version)}
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.demoMode}
                    value={
                      healthResult.data.demo_mode
                        ? strings.diagnostics.values.yes
                        : strings.diagnostics.values.no
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.timestampUtc}
                    value={healthResult.data.timestamp_utc}
                  />
                </dl>
              ) : healthResult ? (
                renderErrorCard(
                  healthResult.error,
                  strings.diagnostics.healthHeading,
                )
              ) : null}
            </section>

            <section className="kg-card" aria-labelledby={capabilitiesHeadingId}>
              <div className="kg-section-header">
                <h3 id={capabilitiesHeadingId}>
                  {strings.diagnostics.capabilitiesHeading}
                </h3>
                {capabilitiesResult?.ok ? (
                  <span className="kg-pill kg-pill--info">
                    <InfoIcon size={20} />
                    <span>
                      {capabilitiesResult.data.keyless_mode
                        ? strings.diagnostics.labels.keylessMode
                        : capabilitiesResult.data.speech_provider}
                    </span>
                  </span>
                ) : null}
              </div>

              {capabilitiesResult?.ok ? (
                <dl>
                  <DiagnosticRow
                    label={strings.diagnostics.labels.keylessMode}
                    value={
                      capabilitiesResult.data.keyless_mode
                        ? `${strings.diagnostics.values.yes} (${strings.diagnostics.values.enabled})`
                        : strings.diagnostics.values.no
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.speechProvider}
                    value={capabilitiesResult.data.speech_provider}
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.uploadStt}
                    value={
                      capabilitiesResult.data.upload_stt_configured
                        ? strings.diagnostics.values.configured
                        : strings.diagnostics.values.notConfiguredKeyNotSet
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.llmParser}
                    value={
                      capabilitiesResult.data.llm_parser_configured
                        ? strings.diagnostics.values.configured
                        : strings.diagnostics.values.notConfiguredKeyNotSet
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.uiLocales}
                    value={
                      capabilitiesResult.data.ui_locales.length > 0
                        ? capabilitiesResult.data.ui_locales.join(", ")
                        : strings.diagnostics.values.noneReported
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.parserLocales}
                    value={
                      capabilitiesResult.data.parser_locales.length > 0
                        ? capabilitiesResult.data.parser_locales.join(", ")
                        : strings.diagnostics.values.noneReported
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.supportedUnits}
                    value={
                      capabilitiesResult.data.supported_units.length > 0
                        ? capabilitiesResult.data.supported_units.join(", ")
                        : strings.diagnostics.values.noneReported
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.singleDeliveryBoundary}
                    value={
                      capabilitiesResult.data.features
                        .single_delivery_plus_correction
                        ? strings.diagnostics.values.supported
                        : strings.diagnostics.values.deferred
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.reworkLifecycle}
                    value={
                      capabilitiesResult.data.features
                        .rework_resubmission_lifecycle
                        ? strings.diagnostics.values.supported
                        : strings.diagnostics.values.deferred
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.contractorAck}
                    value={
                      capabilitiesResult.data.features
                        .contractor_verified_acknowledgment
                        ? strings.diagnostics.values.supported
                        : strings.diagnostics.values.deferred
                    }
                  />
                  <DiagnosticRow
                    label={strings.diagnostics.labels.capabilityNote}
                    value={capabilitiesResult.data.note}
                  />
                </dl>
              ) : capabilitiesResult ? (
                renderErrorCard(
                  capabilitiesResult.error,
                  strings.diagnostics.capabilitiesHeading,
                )
              ) : null}
            </section>
          </div>
        )}
      </section>

      <section className="kg-card" aria-labelledby={privacyHeadingId}>
        <div className="kg-section-header">
          <h2 id={privacyHeadingId}>{copy.privacyHeading}</h2>
          <span className="kg-pill kg-pill--worker">
            <ShieldIcon size={20} />
            <span>{strings.brand.workerOwnedBadge}</span>
          </span>
        </div>

        <ul
          style={{
            paddingInlineStart: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "var(--kg-space-2)",
          }}
        >
          {copy.privacyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <StatusBanner
          tone="info"
          title={copy.upcomingHeading}
          body={strings.unavailable.settingsControlsNote}
          locale={locale}
        />
      </section>

      <div className="kg-action-group">
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          onClick={() => navigateTo(ROUTE_PATHS.speak)}
        >
          <span>{strings.unavailable.backToSpeakLabel}</span>
        </button>
      </div>
    </div>
  );
}
