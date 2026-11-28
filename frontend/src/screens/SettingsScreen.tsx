import { useId, useState } from "react";
import type {
  ApiClientError,
  ApiResult,
  CapabilitiesResponse,
  DemoResetResponse,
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
import { getPassbookCopy } from "../i18n/passbookCopy";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import {
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type AppStrings,
  type SupportedLocale,
} from "../i18n/strings";
import { clearAllPendingAudioItems } from "../voice/pendingQueue";
import { clearAppShellCaches } from "../voice/swRegistration";

/** Props for the live Phase 3 `/settings` Settings, Demo Controls & Diagnostics screen. */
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
  /** Explicitly clears or re-seeds the synthetic demo workspace via `POST /api/demo/reset`. */
  onResetDemo: (
    seedMode: "empty" | "canonical_demo",
  ) => Promise<ApiResult<DemoResetResponse>>;
  /** Refreshes orders and summary after a successful workspace reset. */
  onRefreshWorkspace: () => Promise<void>;
}

interface SettingsCopy {
  pageHeading: string;
  languageCardHeading: string;
  coverageHeading: string;
  coveragePoints: readonly string[];
  lastCheckedLabel: string;
  privacyHeading: string;
  privacyPoints: readonly string[];
  demoConfirmAction: string;
  demoResettingLabel: string;
  demoSeedModeLabel: string;
  demoWorkspaceVersionLabel: string;
  demoErrorHeading: string;
  backToSpeakLabel: string;
}

const SETTINGS_COPY: Record<SupportedLocale, SettingsCopy> = {
  "en-IN": {
    pageHeading: "Settings, Demo Controls & Diagnostics",
    languageCardHeading: "Passbook Language & Honest Scope",
    coverageHeading: "Supported Languages & Device Speech",
    coveragePoints: [
      "Available passbook languages: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, and മലയാളം.",
      "Browser speech recognition (STT) and readback voices (TTS) depend on your phone or browser's installed language support and are checked live on this device.",
    ],
    lastCheckedLabel: "Last checked (UTC)",
    privacyHeading: "Local Storage, Privacy & Worker Ownership",
    privacyPoints: [
      "Records stay on your local passbook server (SQLite inside the container volume) with no employer login, no cloud telemetry, and zero bundled API keys.",
      "Shared-device privacy: KaamGawah never autoplays private financial balances when a page opens.",
      "This synthetic demo workspace is strictly non-legal personal record-keeping (\"according to your records\").",
    ],
    demoConfirmAction: "Confirm reset",
    demoResettingLabel: "Updating workspace...",
    demoSeedModeLabel: "Seed mode",
    demoWorkspaceVersionLabel: "Workspace version",
    demoErrorHeading: "Demo workspace reset failed",
    backToSpeakLabel: "Back to Speak home",
  },
  "hi-IN": {
    pageHeading: "सेटिंग्स, डेमो नियंत्रण और सिस्टम जांच",
    languageCardHeading: "पासबुक भाषा और ईमानदार भाषा सीमा",
    coverageHeading: "सक्रिय भाषाएँ और डिवाइस वॉइस",
    coveragePoints: [
      "उपलब्ध पासबुक भाषाएँ: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, और മലയാളം।",
      "ब्राउज़र में बोलकर लिखने (STT) और सुनने (TTS) की सुविधा आपके फ़ोन की भाषा सेटिंग्स पर निर्भर करती है।",
    ],
    lastCheckedLabel: "आखिरी जांच (UTC)",
    privacyHeading: "स्थानीय डेटा, गोपनीयता और कारीगर स्वामित्व",
    privacyPoints: [
      "आपका डेटा आपके स्थानीय सर्वर (कंटेनर वॉल्यूम में SQLite) में रहता है — कोई मालिक लॉगिन नहीं, कोई क्लाउड ट्रैकिंग नहीं और कोई API कुंजी नहीं।",
      "साझा फ़ोन गोपनीयता: पेज खुलने पर निजी कमाई या बैलेंस कभी अपने-आप बोलकर नहीं सुनाया जाता।",
      "यह सिंथेटिक डेमो मोड केवल 'आपके रिकॉर्ड के अनुसार' निजी हिसाब रखने के लिए है, कानूनी प्रमाण के लिए नहीं।",
    ],
    demoConfirmAction: "रीसेट की पुष्टि करें",
    demoResettingLabel: "कार्यक्षेत्र अपडेट हो रहा है...",
    demoSeedModeLabel: "सीड मोड",
    demoWorkspaceVersionLabel: "कार्यक्षेत्र संस्करण",
    demoErrorHeading: "डेमो कार्यक्षेत्र रीसेट विफल रहा",
    backToSpeakLabel: "बोलें होम पर लौटें",
  },
  "ta-IN": {
    pageHeading: "அமைப்புகள், மாதிரி கட்டுப்பாடுகள் & கணினி நிலை",
    languageCardHeading: "பாஸ்புக் மொழி மற்றும் நேர்மையான மொழி வரம்பு",
    coverageHeading: "கிடைக்கும் மொழிகள் & சாதன குரல் ஆதரவு",
    coveragePoints: [
      "பயன்பாட்டில் உள்ள மொழிகள்: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, மற்றும் മലയാളം.",
      "உலாவியில் பேசிப் பதிவு செய்வது (STT) மற்றும் ஒலி வாசிப்பு (TTS) உங்கள் கைபேசியின் மொழி அமைப்பைப் பொறுத்தது.",
    ],
    lastCheckedLabel: "கடைசியாகச் சரிபார்த்தது (UTC)",
    privacyHeading: "உள்ளூர் சேமிப்பு, தனியுரிமை & தொழிலாளர் உரிமை",
    privacyPoints: [
      "தகவல்கள் உங்கள் உள்ளூர் சேவையகத்தில் (SQLite) மட்டுமே இருக்கும் — முதலாளி உள்நுழைவு இல்லை, மேகக் கண்காணிப்பு இல்லை, API சாவிகள் இல்லை.",
      "பகிரப்பட்ட கைபேசி தனியுரிமை: பக்கம் திறக்கும்போது தனிப்பட்ட வருமானத் தொகைகள் தானாக வாசிக்கப்படாது.",
      "இந்த மாதிரி முறை 'உங்கள் பதிவுகளின்படி' தனிப்பட்ட குறிப்புக்காக மட்டுமே; சட்டச் சான்று அல்ல.",
    ],
    demoConfirmAction: "மீட்டமைப்பை உறுதிசெய்",
    demoResettingLabel: "பணியிடம் புதுப்பிக்கப்படுகிறது...",
    demoSeedModeLabel: "மாதிரி முறை (Seed mode)",
    demoWorkspaceVersionLabel: "பணியிடப் பதிப்பு",
    demoErrorHeading: "மாதிரி பணியிட மீட்டமைப்பு தோல்வியடைந்தது",
    backToSpeakLabel: "பேசு முகப்புக்குத் திரும்புக",
  },
  "te-IN": {
    pageHeading: "సెట్టింగ్స్ మరియు సమాచారం",
    languageCardHeading: "పాస్‌బుక్ భాష",
    coverageHeading: "అందుబాటులో ఉన్న భాషలు",
    coveragePoints: [
      "మద్దతు ఉన్న భాషలు: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, మరియు മലയാളം.",
      "వాయిస్ ఇన్పుట్ మీ పరికరంలోని భాషా సెట్టింగ్స్‌పై ఆధారపడి ఉంటుంది.",
    ],
    lastCheckedLabel: "చివరిగా తనిఖీ చేసిన సమయం (UTC)",
    privacyHeading: "స్థానిక నిల్వ మరియు గోప్యత",
    privacyPoints: [
      "రికార్డులు మీ స్థానిక సర్వర్‌లోనే ఉంటాయి. ఎలాంటి లాగిన్ లేదా క్లౌడ్ సింక్ అవసరం లేదు.",
      "గోప్యత కోసం వాయిస్ ఆటోమేటిక్‌గా ప్లే కాదు.",
      "ఈ డెమో వర్క్‌స్పేస్ వ్యక్తిగత రికార్డుల కోసమే.",
    ],
    demoConfirmAction: "రీసెట్ నిర్ధారించండి",
    demoResettingLabel: "అప్‌డేట్ చేస్తోంది...",
    demoSeedModeLabel: "సీడ్ మోడ్",
    demoWorkspaceVersionLabel: "వర్క్‌స్పేస్ వెర్షన్",
    demoErrorHeading: "రీసెట్ విఫలమైంది",
    backToSpeakLabel: "హోమ్‌కు తిరిగి వెళ్లండి",
  },
  "kn-IN": {
    pageHeading: "ಸೆಟ್ಟಿಂಗ್ಸ್ ಮತ್ತು ಮಾಹಿತಿ",
    languageCardHeading: "ಪಾಸ್‌ಬುಕ್ ಭಾಷೆ",
    coverageHeading: "ಲಭ್ಯವಿರುವ ಭಾಷೆಗಳು",
    coveragePoints: [
      "ಬೆಂಬಲಿತ ಭಾಷೆಗಳು: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, ಮತ್ತು മലയാളಂ.",
      "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ನಿಮ್ಮ ಸಾಧನದ ಭಾಷಾ ಸೆಟ್ಟಿಂಗ್ಸ್ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.",
    ],
    lastCheckedLabel: "ಕೊನೆಯ ಪರಿಶೀಲನೆ (UTC)",
    privacyHeading: "ಸ್ಥಳೀಯ ಸಂಗ್ರಹಣೆ ಮತ್ತು ಗೌಪ್ಯತೆ",
    privacyPoints: [
      "ದಾಖಲೆಗಳು ನಿಮ್ಮ ಸ್ಥಳೀಯ ಸರ್ವರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತವೆ. ಯಾವುದೇ ಕ್ಲೌಡ್ ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ.",
      "ಖಾಸಗಿತನಕ್ಕಾಗಿ ಧ್ವನಿ ತಾನಾಗಿಯೇ ಪ್ಲೇ ಆಗುವುದಿಲ್ಲ.",
      "ಈ ಡೆಮೊ ವರ್ಕ್‌ಸ್ಪೇಸ್ ವೈಯಕ್ತಿಕ ದಾಖಲೆಗಳಿಗಾಗಿ ಮಾತ್ರ.",
    ],
    demoConfirmAction: "ಮರುಹೊಂದಿಸುವಿಕೆ ದೃಢೀಕರಿಸಿ",
    demoResettingLabel: "ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...",
    demoSeedModeLabel: "ಸೀಡ್ ಮೋಡ್",
    demoWorkspaceVersionLabel: "ಆವೃತ್ತಿ",
    demoErrorHeading: "ಮರುಹೊಂದಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ",
    backToSpeakLabel: "ಮುಖಪುಟಕ್ಕೆ ಮರಳಿ",
  },
  "ml-IN": {
    pageHeading: "ക്രമീകരണങ്ങളും സിസ്റ്റം വിവരങ്ങളും",
    languageCardHeading: "പാസ്ബുക്ക് ഭാഷ",
    coverageHeading: "ലഭ്യമായ ഭാഷകൾ",
    coveragePoints: [
      "പിന്തുണയ്ക്കുന്ന ഭാഷകൾ: English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം.",
      "ശബ്ദ തിരിച്ചറിയൽ നിങ്ങളുടെ ഫോണിന്റെ ഭാഷാ ക്രമീകരണത്തെ ആശ്രയിച്ചിരിക്കുന്നു.",
    ],
    lastCheckedLabel: "അവസാനം പരിശോധിച്ച സമയം (UTC)",
    privacyHeading: "ലോക്കൽ സൂക്ഷിപ്പും സ്വകാര്യതയും",
    privacyPoints: [
      "വിവരങ്ങൾ നിങ്ങളുടെ ഫോണിലെ സെർവറിൽ മാത്രമേ ഉണ്ടാകൂ. ക്ലൗഡ് ലോഗിൻ ആവശ്യമില്ല.",
      "സ്വകാര്യതയ്ക്കായി ശബ്ദം തനിയെ പ്ലേ ചെയ്യില്ല.",
      "ഈ ഡെമോ വ്യക്തിഗത രേഖകൾക്ക് മാത്രമുള്ളതാണ്.",
    ],
    demoConfirmAction: "റീസെറ്റ് സ്ഥിരീകരിക്കുക",
    demoResettingLabel: "അപ്ഡേറ്റ് ചെയ്യുന്നു...",
    demoSeedModeLabel: "സീഡ് മോഡ്",
    demoWorkspaceVersionLabel: "പതിപ്പ്",
    demoErrorHeading: "റീസെറ്റ് പരാജയപ്പെട്ടു",
    backToSpeakLabel: "ഹോമിലേക്ക് മടങ്ങുക",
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
 * Live Phase 3 Settings, Synthetic Demo Controls, Language, Diagnostics & Privacy screen (`/settings`).
 *
 * Provides explicit inline-confirmed synthetic demo workspace reset controls
 * (`canonical_demo` / `empty`), honest 3-locale language switching, local privacy /
 * no-autoplay disclosures, and live `/api/health` and `/api/capabilities` diagnostics.
 */
export function SettingsScreen({
  locale,
  onLocaleChange,
  healthResult,
  capabilitiesResult,
  isCheckingDiagnostics,
  lastCheckedUtc,
  onRefreshDiagnostics,
  onResetDemo,
  onRefreshWorkspace,
}: SettingsScreenProps) {
  const pageHeadingId = useId();
  const demoHeadingId = useId();
  const langHeadingId = useId();
  const diagHeadingId = useId();
  const healthHeadingId = useId();
  const capabilitiesHeadingId = useId();
  const privacyHeadingId = useId();

  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const resilienceCopy = getResilienceCopy(locale);
  const copy = SETTINGS_COPY[locale];

  const [pendingSeedMode, setPendingSeedMode] = useState<
    "empty" | "canonical_demo" | null
  >(null);
  const [isResettingDemo, setIsResettingDemo] = useState<boolean>(false);
  const [resetSuccess, setResetSuccess] = useState<DemoResetResponse | null>(
    null,
  );
  const [resetError, setResetError] = useState<ApiClientError | null>(null);
  const [confirmClearLocal, setConfirmClearLocal] = useState<boolean>(false);
  const [clearedLocalNotice, setClearedLocalNotice] = useState<boolean>(false);

  async function handleClearLocalData(): Promise<void> {
    await Promise.all([clearAllPendingAudioItems(), clearAppShellCaches()]);
    setConfirmClearLocal(false);
    setClearedLocalNotice(true);
  }

  async function handleConfirmDemoReset(): Promise<void> {
    if (!pendingSeedMode || isResettingDemo) {
      return;
    }

    const modeToRun = pendingSeedMode;
    setIsResettingDemo(true);
    setResetError(null);

    try {
      const result = await onResetDemo(modeToRun);
      if (result.ok) {
        setResetSuccess(result.data);
        setPendingSeedMode(null);
        await onRefreshWorkspace();
      } else {
        setResetSuccess(null);
        setResetError(result.error);
      }
    } finally {
      setIsResettingDemo(false);
    }
  }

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
        <span className="kg-pill kg-pill--worker">
          <ShieldIcon size={20} />
          <span>{strings.brand.workerOwnedBadge}</span>
        </span>
      </div>

      {/* Prominent Synthetic Demo Workspace Controls */}
      <section className="kg-card kg-card--confirmed" aria-labelledby={demoHeadingId}>
        <div className="kg-section-header">
          <h2 id={demoHeadingId}>
            {passbookCopy.settings.syntheticDemoCard.heading}
          </h2>
          <span className="kg-pill kg-pill--caution">
            <AlertTriangleIcon size={20} />
            <span>{passbookCopy.common.demoBadge}</span>
          </span>
        </div>

        <p>{passbookCopy.settings.syntheticDemoCard.description}</p>

        <div className="kg-action-group">
          <button
            type="button"
            className="kg-btn kg-btn--primary"
            disabled={isResettingDemo}
            aria-busy={isResettingDemo && pendingSeedMode === "canonical_demo"}
            onClick={() => {
              setResetError(null);
              setPendingSeedMode("canonical_demo");
            }}
          >
            <span>
              {passbookCopy.settings.syntheticDemoCard.loadCanonicalDemoBtn}
            </span>
          </button>

          <button
            type="button"
            className="kg-btn kg-btn--danger"
            disabled={isResettingDemo}
            aria-busy={isResettingDemo && pendingSeedMode === "empty"}
            onClick={() => {
              setResetError(null);
              setPendingSeedMode("empty");
            }}
          >
            <span>
              {passbookCopy.settings.syntheticDemoCard.resetEmptyBtn}
            </span>
          </button>
        </div>

        {pendingSeedMode ? (
          <div
            className="kg-card kg-card--caution"
            role="region"
            aria-label={passbookCopy.settings.syntheticDemoCard.confirmResetMessage}
          >
            <p style={{ fontWeight: 700 }}>
              {pendingSeedMode === "canonical_demo"
                ? passbookCopy.settings.syntheticDemoCard.loadCanonicalDemoBtn
                : passbookCopy.settings.syntheticDemoCard.resetEmptyBtn}
            </p>
            <p>{passbookCopy.settings.syntheticDemoCard.confirmResetMessage}</p>
            <div className="kg-action-group">
              <button
                type="button"
                className={
                  pendingSeedMode === "empty"
                    ? "kg-btn kg-btn--danger"
                    : "kg-btn kg-btn--primary"
                }
                disabled={isResettingDemo}
                aria-busy={isResettingDemo}
                onClick={() => void handleConfirmDemoReset()}
              >
                <span>
                  {isResettingDemo
                    ? copy.demoResettingLabel
                    : copy.demoConfirmAction}
                </span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                disabled={isResettingDemo}
                onClick={() => setPendingSeedMode(null)}
              >
                <span>{passbookCopy.common.cancel}</span>
              </button>
            </div>
          </div>
        ) : null}

        {resetSuccess ? (
          <StatusBanner
            tone="ready"
            title={passbookCopy.settings.syntheticDemoCard.lastResetSuccess}
            locale={locale}
            role="status"
          >
            <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
              {copy.demoSeedModeLabel}:{" "}
              <strong className="kg-num">{resetSuccess.seed_mode}</strong>
              {" · "}
              {copy.demoWorkspaceVersionLabel}:{" "}
              <strong className="kg-num">{resetSuccess.workspace_version}</strong>
            </p>
          </StatusBanner>
        ) : null}

        {resetError ? (
          <StatusBanner
            tone="warning"
            statusLabel={strings.diagnostics.errors.title}
            title={copy.demoErrorHeading}
            body={resolveErrorMessage(resetError, strings)}
            locale={locale}
            role="alert"
          >
            <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
              {strings.diagnostics.errors.codeLabel}:{" "}
              <strong>{resetError.code}</strong>
              {resetError.request_id ? (
                <>
                  {" · "}
                  {strings.diagnostics.errors.requestIdLabel}:{" "}
                  <span className="kg-num">{resetError.request_id}</span>
                </>
              ) : null}
            </p>
          </StatusBanner>
        ) : null}
      </section>

      {/* Honest 3-Locale Language Switcher */}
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
          <p style={{ fontWeight: 700 }}>
            {passbookCopy.settings.languageCoverage.heading}
          </p>
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {passbookCopy.settings.languageCoverage.notice}
          </p>
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            <strong>{copy.coverageHeading}:</strong>{" "}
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
              <li
                key={point}
                className="kg-field-hint"
                style={{ color: "var(--kg-ink)" }}
              >
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Server Diagnostics (/api/health & /api/capabilities) */}
      <section className="kg-card" aria-labelledby={diagHeadingId}>
        <div className="kg-section-header">
          <div style={{ minWidth: 0, flex: "1 1 12rem" }}>
            <h2 id={diagHeadingId}>
              {passbookCopy.settings.diagnostics.heading}
            </h2>
            <p className="kg-field-hint">
              {passbookCopy.settings.diagnostics.subtitle}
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

      {/* Privacy & No-Autoplay Audio Notice */}
      <section className="kg-card" aria-labelledby={privacyHeadingId}>
        <div className="kg-section-header">
          <h2 id={privacyHeadingId}>{copy.privacyHeading}</h2>
          <span className="kg-pill kg-pill--worker">
            <ShieldIcon size={20} />
            <span>{strings.brand.workerOwnedBadge}</span>
          </span>
        </div>

        <StatusBanner
          tone="info"
          title={passbookCopy.settings.privacyNoAutoplay.heading}
          body={passbookCopy.settings.privacyNoAutoplay.notice}
          locale={locale}
        />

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

        <div className="kg-card" style={{ padding: "var(--kg-space-4)" }}>
          <h3>{resilienceCopy.privacyControls.retentionPolicyHeading}</h3>
          <p className="kg-field-help">
            {resilienceCopy.privacyControls.retentionPolicyDetails}
          </p>
          <p className="kg-field-help">
            {resilienceCopy.privacyControls.volumeLimitsNote}
          </p>

          {!confirmClearLocal ? (
            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={() => {
                  setClearedLocalNotice(false);
                  setConfirmClearLocal(true);
                }}
              >
                <span>{resilienceCopy.privacyControls.clearLocalCacheQueueBtn}</span>
              </button>
            </div>
          ) : (
            <div
              className="kg-card kg-card--caution"
              role="region"
              aria-label={resilienceCopy.privacyControls.clearLocalCacheQueueBtn}
            >
              <p>{resilienceCopy.privacyControls.confirmClearLocalMsg}</p>
              <div className="kg-action-group">
                <button
                  type="button"
                  className="kg-btn kg-btn--danger"
                  onClick={() => void handleClearLocalData()}
                >
                  <span>{copy.demoConfirmAction}</span>
                </button>
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => setConfirmClearLocal(false)}
                >
                  <span>{passbookCopy.common.cancel}</span>
                </button>
              </div>
            </div>
          )}

          {clearedLocalNotice ? (
            <StatusBanner
              tone="ready"
              title={resilienceCopy.privacyControls.clearedLocalSuccess}
              locale={locale}
              role="status"
            />
          ) : null}
        </div>
      </section>

      <div className="kg-action-group">
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          onClick={() => navigateTo(ROUTE_PATHS.speak)}
        >
          <span>{copy.backToSpeakLabel}</span>
        </button>
      </div>
    </div>
  );
}
