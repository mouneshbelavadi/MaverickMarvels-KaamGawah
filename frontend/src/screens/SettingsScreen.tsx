import { useEffect, useId, useState, type FormEvent } from "react";
import {
  updateActivePreferences,
  type ApiClientError,
  type ApiResult,
  type AuthSessionResponse,
  type CapabilitiesResponse,
  type DemoResetResponse,
  type WorkerProfileDTO,
} from "../api/client";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  LanguageIcon,
  LogOutIcon,
  SettingsIcon,
  ShieldIcon,
  VolumeIcon,
} from "../components/Icons";
import { StatusBanner } from "../components/StatusBanner";
import { WorkTypePicker } from "../components/WorkTypePicker";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import { getPassbookCopy } from "../i18n/passbookCopy";
import { getVoiceCopy } from "../i18n/voiceCopy";
import {
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "../i18n/strings";
import { probeVoiceCapabilities } from "../voice/capabilities";
import { clearAllPendingAudioItems } from "../voice/pendingQueue";
import {
  cancelActiveRecognitionSessions,
  speakLocalizedText,
  stopAllSpeechSynthesis,
} from "../voice/speechAdapter";
import { clearAppShellCaches } from "../voice/swRegistration";

/** Props for the clean worker-facing Settings screen (`/settings`). */
export interface SettingsScreenProps {
  locale: SupportedLocale;
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  workerProfile: WorkerProfileDTO | null;
  capabilitiesResult?: ApiResult<CapabilitiesResponse> | null;
  onSessionUpdated: (session: AuthSessionResponse) => void;
  onLogout: () => Promise<void> | void;
  onResetDemo: (
    seedMode: "empty" | "canonical_demo",
  ) => Promise<ApiResult<DemoResetResponse>>;
  onRefreshWorkspace: () => Promise<void>;
}

interface SettingsLocalSectionCopy {
  privacyRecordsHeading: string;
  accountHeading: string;
  dangerZoneLabel: string;
}

const SETTINGS_SECTION_COPY: Record<SupportedLocale, SettingsLocalSectionCopy> = {
  "en-IN": {
    privacyRecordsHeading: "Privacy & Local Records",
    accountHeading: "Account",
    dangerZoneLabel: "Delete test or personal data",
  },
  "hi-IN": {
    privacyRecordsHeading: "गोपनीयता और स्थानीय रिकॉर्ड",
    accountHeading: "खाता (Account)",
    dangerZoneLabel: "टेस्ट या निजी डेटा हटाएँ",
  },
  "ta-IN": {
    privacyRecordsHeading: "தனியுரிமை & உள்ளூர் பதிவுகள்",
    accountHeading: "கணக்கு (Account)",
    dangerZoneLabel: "சோதனை அல்லது தனிப்பட்ட தரவை நீக்கு",
  },
  "te-IN": {
    privacyRecordsHeading: "గోప్యత & స్థానిక రికార్డులు",
    accountHeading: "ఖాతా (Account)",
    dangerZoneLabel: "డేటా తొలగించండి",
  },
  "kn-IN": {
    privacyRecordsHeading: "ಗೌಪ್ಯತೆ ಮತ್ತು ಸ್ಥಳೀಯ ದಾಖಲೆಗಳು",
    accountHeading: "ಖಾತೆ (Account)",
    dangerZoneLabel: "ಡೇಟಾ ಅಳಿಸಿ",
  },
  "ml-IN": {
    privacyRecordsHeading: "സ്വകാര്യതയും പ്രാദേശിക രേഖകളും",
    accountHeading: "അക്കൗണ്ട് (Account)",
    dangerZoneLabel: "ഡാറ്റ മായ്ക്കുക",
  },
};

export function SettingsScreen({
  locale,
  onLocaleChange,
  workerProfile,
  capabilitiesResult = null,
  onSessionUpdated,
  onLogout,
  onResetDemo,
  onRefreshWorkspace,
}: SettingsScreenProps) {
  const pageHeadingId = useId();
  const profileHeadingId = useId();
  const langHeadingId = useId();
  const dataHeadingId = useId();
  const accountHeadingId = useId();

  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const voiceCopy = getVoiceCopy(locale);
  const authChat = getAuthAndChatCopy(locale);
  const simple = authChat.simpleSettings;
  const loginCopy = authChat.login;
  const chatCopy = authChat.chat;
  const sectionCopy = SETTINGS_SECTION_COPY[locale];
  const voiceCapabilities = probeVoiceCapabilities(locale);

  const [prefWorkType, setPrefWorkType] = useState<string>(
    workerProfile?.default_work_type || "stitching",
  );
  const [prefRateRupees, setPrefRateRupees] = useState<string>(
    workerProfile?.default_rate_paise
      ? String(workerProfile.default_rate_paise / 100)
      : "",
  );
  const [prefContractor, setPrefContractor] = useState<string>(
    workerProfile?.default_contractor || "",
  );
  const [isSavingPrefs, setIsSavingPrefs] = useState<boolean>(false);
  const [prefsSavedBanner, setPrefsSavedBanner] = useState<boolean>(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  const [pendingResetMode, setPendingResetMode] = useState<
    "empty" | "canonical_demo" | null
  >(null);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<ApiClientError | null>(null);
  const [isSpeakingGuide, setIsSpeakingGuide] = useState<boolean>(false);
  const [speechHelpNotice, setSpeechHelpNotice] = useState<string | null>(null);

  useEffect(() => {
    setPrefWorkType(workerProfile?.default_work_type || "stitching");
    setPrefRateRupees(
      workerProfile?.default_rate_paise
        ? String(workerProfile.default_rate_paise / 100)
        : "",
    );
    setPrefContractor(workerProfile?.default_contractor || "");
  }, [
    workerProfile?.id,
    workerProfile?.default_work_type,
    workerProfile?.default_rate_paise,
    workerProfile?.default_contractor,
  ]);

  const workerInitial = workerProfile?.name.trim()
    ? Array.from(workerProfile.name.trim())[0].toUpperCase()
    : "W";

  async function handleSavePreferences(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (isSavingPrefs || !workerProfile) return;
    setPrefsError(null);
    setPrefsSavedBanner(false);

    let ratePaise: number | null = null;
    if (prefRateRupees.trim()) {
      const parsed = Number(prefRateRupees.trim());
      const rounded = Math.round(parsed * 100);
      if (!Number.isFinite(parsed) || parsed <= 0 || rounded <= 0) {
        setPrefsError(authChat.profileModal.rateInvalidError);
        return;
      }
      ratePaise = rounded;
    }

    setIsSavingPrefs(true);
    const res = await updateActivePreferences({
      preferred_locale: locale,
      default_work_type: prefWorkType.trim() || null,
      default_unit: "pair",
      default_rate_paise: ratePaise,
      default_contractor: prefContractor.trim() || null,
    });
    setIsSavingPrefs(false);

    if (!res.ok) {
      setPrefsError(res.error.message);
      return;
    }
    onSessionUpdated(res.data);
    setPrefsSavedBanner(true);
  }

  async function handleConfirmReset(): Promise<void> {
    if (!pendingResetMode || isResetting) return;
    const mode = pendingResetMode;
    setIsResetting(true);
    setResetError(null);
    setResetMessage(null);

    try {
      const res = await onResetDemo(mode);
      if (mode === "empty") {
        await Promise.all([clearAllPendingAudioItems(), clearAppShellCaches()]);
      }
      if (!res.ok) {
        setResetError(res.error);
        return;
      }
      setPendingResetMode(null);
      if (mode === "empty") {
        await onLogout();
      } else {
        await onRefreshWorkspace();
        setResetMessage(passbookCopy.settings.syntheticDemoCard.lastResetSuccess);
      }
    } finally {
      setIsResetting(false);
    }
  }

  function handleHearHelp(): void {
    setSpeechHelpNotice(null);
    if (isSpeakingGuide) {
      stopAllSpeechSynthesis();
      setIsSpeakingGuide(false);
      return;
    }
    const res = speakLocalizedText({
      text: chatCopy.spokenAppHelp,
      locale,
      muted: false,
      onBeforeSpeak: cancelActiveRecognitionSessions,
      onStart: () => setIsSpeakingGuide(true),
      onEnd: () => setIsSpeakingGuide(false),
      onError: () => {
        setIsSpeakingGuide(false);
        setSpeechHelpNotice(voiceCopy.ttsVoiceMissingNote);
      },
    });
    if (!res.started) {
      setIsSpeakingGuide(false);
      if (res.reason === "voice_unavailable_for_locale" || res.reason === "unsupported") {
        setSpeechHelpNotice(voiceCopy.ttsVoiceMissingNote);
      }
    }
  }

  return (
    <div className="kg-section kg-settings-screen">
      <div className="kg-settings-header">
        <h1 id={pageHeadingId} className="kg-settings-title">
          {strings.nav.tabs.settings}
        </h1>
        <button
          type="button"
          className="kg-btn kg-btn--secondary kg-settings-back-btn"
          onClick={() => navigateTo(ROUTE_PATHS.speak)}
        >
          <ArrowLeftIcon size={18} />
          <span>{passbookCopy.common.backToPassbook}</span>
        </button>
      </div>

      <div
        className={
          workerProfile
            ? "kg-settings-grid kg-settings-grid--with-profile"
            : "kg-settings-grid"
        }
      >
        {/* 1. Language & Voice Help */}
        <section
          className="kg-card kg-settings-card kg-settings-card--lang"
          aria-labelledby={langHeadingId}
        >
          <div className="kg-settings-card-header">
            <div className="kg-settings-title-group">
              <span className="kg-settings-icon" aria-hidden="true">
                <LanguageIcon size={18} />
              </span>
              <h2 id={langHeadingId}>{strings.languageSwitcher.label}</h2>
            </div>
          </div>

          <div className="kg-settings-row">
            <div className="kg-lang-group" role="group" aria-label="Language">
              {SUPPORTED_LOCALES.map((code) => {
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
                    <span>{LOCALE_METADATA[code].nativeLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="kg-settings-row kg-settings-row--divided">
            <div className="kg-settings-row-head">
              <span className="kg-settings-row-icon" aria-hidden="true">
                <VolumeIcon size={18} />
              </span>
              <p className="kg-field-label">{simple.helpHeading}</p>
            </div>
            <p className="kg-settings-desc">{chatCopy.spokenAppHelp}</p>
            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={handleHearHelp}
              >
                <VolumeIcon size={18} />
                <span>
                  {isSpeakingGuide ? loginCopy.stopInstructionsBtn : chatCopy.hearAppHelpBtn}
                </span>
              </button>
            </div>
            {speechHelpNotice || !voiceCapabilities.ttsVoiceAvailableForLocale ? (
              <p className="kg-field-hint kg-settings-status-note" role="status">
                {speechHelpNotice ?? voiceCopy.ttsVoiceMissingNote}
              </p>
            ) : null}
          </div>

          <div className="kg-settings-row kg-settings-row--divided kg-settings-row--subtle">
            <p className="kg-field-hint kg-settings-status-note">
              {!voiceCapabilities.isSecureContext
                ? voiceCopy.micUnavailableInsecure
                : !voiceCapabilities.sttSupported
                  ? voiceCopy.micUnsupportedBrowser
                  : voiceCopy.micReadyLabel}
            </p>
            {capabilitiesResult?.ok ? (
              <p className="kg-field-hint kg-settings-cap-line">
                {strings.diagnostics.labels.speechProvider}:{" "}
                <span>{capabilitiesResult.data.speech_provider}</span> ·{" "}
                {strings.diagnostics.labels.uploadStt}:{" "}
                <span>
                  {capabilitiesResult.data.upload_stt_configured
                    ? strings.diagnostics.values.configured
                    : strings.diagnostics.values.notConfiguredKeyNotSet}
                </span>{" "}
                · {strings.diagnostics.labels.llmParser}:{" "}
                <span>
                  {capabilitiesResult.data.llm_parser_configured
                    ? strings.diagnostics.values.configured
                    : strings.diagnostics.values.notConfiguredKeyNotSet}
                </span>
              </p>
            ) : null}
          </div>
        </section>

        {/* 2. Your Profile & Work Defaults */}
        {workerProfile ? (
          <section
            className="kg-card kg-settings-card kg-settings-card--profile"
            aria-labelledby={profileHeadingId}
          >
            <div className="kg-settings-card-header">
              <div className="kg-settings-title-group">
                <span className="kg-settings-icon" aria-hidden="true">
                  <SettingsIcon size={18} />
                </span>
                <h2 id={profileHeadingId}>{simple.profileHeading}</h2>
              </div>
              <span className="kg-pill kg-settings-worker-pill">
                <span className="kg-avatar-dot" aria-hidden="true">
                  {workerInitial}
                </span>
                <span>{workerProfile.name}</span>
              </span>
            </div>

            <form
              className="kg-settings-form"
              onSubmit={(e) => void handleSavePreferences(e)}
              noValidate
            >
              <div className="kg-settings-row">
                <p className="kg-settings-desc">{simple.preferencesHint}</p>
                <WorkTypePicker
                  value={prefWorkType}
                  onChange={setPrefWorkType}
                  locale={locale}
                  label={loginCopy.usualWorkLabel}
                  idPrefix="kg-settings-work-type"
                  onBeforeAudioAction={() => {
                    if (isSpeakingGuide) {
                      stopAllSpeechSynthesis();
                      setIsSpeakingGuide(false);
                    }
                  }}
                />
              </div>

              <div className="kg-settings-row kg-settings-row--divided">
                <div className="kg-form-grid">
                  <div className="kg-field">
                    <label className="kg-field-label" htmlFor="kg-pref-rate">
                      {loginCopy.usualRateLabel}
                    </label>
                    <input
                      id="kg-pref-rate"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      className="kg-input"
                      value={prefRateRupees}
                      onChange={(e) => setPrefRateRupees(e.target.value)}
                      placeholder={loginCopy.usualRatePlaceholder}
                    />
                  </div>

                  <div className="kg-field">
                    <label className="kg-field-label" htmlFor="kg-pref-ctr">
                      {loginCopy.usualContractorLabel}
                    </label>
                    <input
                      id="kg-pref-ctr"
                      type="text"
                      className="kg-input"
                      value={prefContractor}
                      onChange={(e) => setPrefContractor(e.target.value)}
                      placeholder={loginCopy.usualContractorPlaceholder}
                    />
                  </div>
                </div>
              </div>

              <div className="kg-settings-row kg-settings-row--divided kg-settings-form-footer">
                {prefsError ? (
                  <p className="kg-field-error" role="alert">
                    {prefsError}
                  </p>
                ) : null}
                {prefsSavedBanner ? (
                  <StatusBanner
                    tone="ready"
                    title={simple.savedPreferencesMsg}
                    locale={locale}
                    role="status"
                  />
                ) : null}

                <div className="kg-action-group">
                  <button
                    type="submit"
                    className="kg-btn kg-btn--primary"
                    disabled={isSavingPrefs}
                  >
                    <CheckCircleIcon size={18} />
                    <span>
                      {isSavingPrefs
                        ? simple.savingPreferencesBtn
                        : simple.savePreferencesBtn}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </section>
        ) : null}

        {/* 3. Privacy & Local Records */}
        <section
          className="kg-card kg-settings-card kg-settings-card--privacy"
          aria-labelledby={dataHeadingId}
        >
          <div className="kg-settings-card-header">
            <div className="kg-settings-title-group">
              <span className="kg-settings-icon" aria-hidden="true">
                <ShieldIcon size={18} />
              </span>
              <h2 id={dataHeadingId}>{sectionCopy.privacyRecordsHeading}</h2>
            </div>
          </div>

          <div className="kg-settings-row">
            <p className="kg-settings-desc">{simple.dataHint}</p>

            <div className="kg-action-group">
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                disabled={isResetting}
                onClick={() => {
                  setResetError(null);
                  setResetMessage(null);
                  setPendingResetMode("canonical_demo");
                }}
              >
                <span>{simple.loadSampleBtn}</span>
              </button>
            </div>

            {pendingResetMode === "canonical_demo" ? (
              <div
                className="kg-card kg-card--caution kg-settings-confirm-box"
                role="region"
                aria-label={simple.loadSampleBtn}
              >
                <p>{simple.clearAllConfirm}</p>
                <div className="kg-action-group">
                  <button
                    type="button"
                    className="kg-btn kg-btn--primary"
                    disabled={isResetting}
                    onClick={() => void handleConfirmReset()}
                  >
                    <span>{passbookCopy.common.confirmSave}</span>
                  </button>
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    disabled={isResetting}
                    onClick={() => setPendingResetMode(null)}
                  >
                    <span>{passbookCopy.common.cancel}</span>
                  </button>
                </div>
              </div>
            ) : null}

            {resetMessage ? (
              <StatusBanner
                tone="ready"
                title={resetMessage}
                locale={locale}
                role="status"
              />
            ) : null}
            {resetError && pendingResetMode !== "empty" ? (
              <StatusBanner
                tone="warning"
                title={resetError.message}
                locale={locale}
                role="alert"
              />
            ) : null}
          </div>
        </section>

        {/* 4. Account & Danger Zone */}
        <section
          className="kg-card kg-settings-card kg-settings-card--account"
          aria-labelledby={accountHeadingId}
        >
          <div className="kg-settings-card-header">
            <div className="kg-settings-title-group">
              <span className="kg-settings-icon" aria-hidden="true">
                <SettingsIcon size={18} />
              </span>
              <h2 id={accountHeadingId}>{sectionCopy.accountHeading}</h2>
            </div>
          </div>

          {workerProfile ? (
            <div className="kg-settings-row kg-settings-account-row">
              <div className="kg-settings-account-identity">
                <span
                  className="kg-avatar-dot kg-settings-account-avatar"
                  aria-hidden="true"
                >
                  {workerInitial}
                </span>
                <div className="kg-summary-row-label">
                  <span className="kg-field-hint">{simple.signedInAsLabel}: </span>
                  <strong>{workerProfile.name}</strong>
                  {workerProfile.phone ? (
                    <span className="kg-field-hint kg-num">
                      {" "}
                      · {workerProfile.phone}
                    </span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={() => void onLogout()}
              >
                <LogOutIcon size={18} />
                <span>{simple.switchAccountBtn}</span>
              </button>
            </div>
          ) : null}

          <div
            className={
              workerProfile
                ? "kg-settings-row kg-settings-row--divided kg-settings-danger-row"
                : "kg-settings-row kg-settings-danger-row"
            }
          >
            <div className="kg-settings-danger-zone">
              <div className="kg-settings-danger-header">
                <div className="kg-settings-danger-copy">
                  <AlertTriangleIcon size={18} />
                  <p className="kg-settings-danger-title">
                    {sectionCopy.dangerZoneLabel}
                  </p>
                </div>
                <button
                  type="button"
                  className="kg-btn kg-btn--danger kg-settings-danger-cta"
                  disabled={isResetting}
                  onClick={() => {
                    setResetError(null);
                    setResetMessage(null);
                    setPendingResetMode("empty");
                  }}
                >
                  <span>{simple.clearAllBtn}</span>
                </button>
              </div>

              {pendingResetMode === "empty" ? (
                <div
                  className="kg-card kg-card--caution kg-settings-confirm-box"
                  role="region"
                  aria-label={sectionCopy.dangerZoneLabel}
                >
                  <p>{simple.clearAllConfirm}</p>
                  <div className="kg-action-group">
                    <button
                      type="button"
                      className="kg-btn kg-btn--danger"
                      disabled={isResetting}
                      onClick={() => void handleConfirmReset()}
                    >
                      <span>{passbookCopy.common.confirmSave}</span>
                    </button>
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      disabled={isResetting}
                      onClick={() => setPendingResetMode(null)}
                    >
                      <span>{passbookCopy.common.cancel}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {resetError && pendingResetMode === "empty" ? (
                <StatusBanner
                  tone="warning"
                  title={resetError.message}
                  locale={locale}
                  role="alert"
                />
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
