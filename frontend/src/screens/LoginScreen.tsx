import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  loginWorkerProfile,
  registerWorkerProfile,
  resetDemoWorkspace,
  type AuthSessionResponse,
  type WorkerProfileDTO,
} from "../api/client";
import { formatWorkTypeLabel, getPassbookCopy } from "../i18n/passbookCopy";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import { getVoiceCopy } from "../i18n/voiceCopy";
import {
  BRAND_NAME,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  getDocumentLang,
  getStrings,
  type SupportedLocale,
} from "../i18n/strings";
import {
  CheckCircleIcon,
  KaamGawahLogoMark,
  LanguageIcon,
  MicIcon,
  VolumeIcon,
} from "../components/Icons";
import { probeVoiceCapabilities } from "../voice/capabilities";
import {
  cancelActiveRecognitionSessions,
  isSpeechSynthesisActive,
  speakLocalizedText,
  startBrowserRecognitionSession,
  stopAllSpeechSynthesis,
  type SpeechCaptureController,
  type VoiceAdapterErrorCode,
} from "../voice/speechAdapter";

export interface LoginScreenProps {
  locale: SupportedLocale;
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  savedProfiles: readonly WorkerProfileDTO[];
  onAuthenticated: (
    session: AuthSessionResponse,
    loadedDemo?: boolean,
  ) => Promise<void> | void;
}

function cleanSpokenPersonName(rawTranscript: string): string {
  return rawTranscript
    .replace(
      /^(my name is|i am|mera naam|mera name|naam|ennoda peyar|naan|naa peru|nanna hesaru|ente peru)\s+/i,
      "",
    )
    .replace(/\s+(hai|hoon|hu|ahe|undhi|ide|aanu)$/i, "")
    .trim();
}

function normalizeNumericDigits(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, "").slice(0, maxLen);
}

/**
 * Wispr Flow Warm-Paper & Forest Teal Welcome / Local Passbook Profile Selector.
 *
 * Offers instant 6-language toggle, spoken onboarding instructions (never autoplaying),
 * 1-tap saved profile selection with optional PIN unlock, voice-dictated name entry,
 * and one-tap Sample Account.
 */
export function LoginScreen({
  locale,
  onLocaleChange,
  savedProfiles,
  onAuthenticated,
}: LoginScreenProps) {
  const headingId = useId();
  const nameInputId = useId();
  const phoneInputId = useId();
  const pinInputId = useId();
  const quickPinInputId = useId();

  const copy = getAuthAndChatCopy(locale).login;
  const passbookCopy = getPassbookCopy(locale);
  const strings = getStrings(locale);

  const [mode, setMode] = useState<"register" | "signin">(
    savedProfiles.length > 0 ? "signin" : "register",
  );
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [showPinDigits, setShowPinDigits] = useState<boolean>(false);

  const [selectedProfileForPin, setSelectedProfileForPin] =
    useState<WorkerProfileDTO | null>(null);
  const [profilePinInput, setProfilePinInput] = useState<string>("");

  const [isSpeakingGuide, setIsSpeakingGuide] = useState<boolean>(false);
  const [guideCaption, setGuideCaption] = useState<string | null>(null);
  const [isListeningName, setIsListeningName] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLoadingSample, setIsLoadingSample] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nameCaptureRef = useRef<SpeechCaptureController | null>(null);

  useEffect(() => {
    return () => {
      nameCaptureRef.current?.cancel();
      nameCaptureRef.current = null;
      stopAllSpeechSynthesis();
    };
  }, []);

  function formatVoiceNameError(code: VoiceAdapterErrorCode): string {
    const voiceCopy = getVoiceCopy(locale);
    switch (code) {
      case "insecure_context":
        return voiceCopy.micUnavailableInsecure;
      case "unsupported":
        return voiceCopy.micUnsupportedBrowser;
      case "language_not_supported":
        return voiceCopy.micLanguageUnsupported;
      case "not_allowed":
        return voiceCopy.micDeniedRecovery;
      case "audio_capture":
        return voiceCopy.micHardwareUnavailable;
      case "network":
        return voiceCopy.micNetworkError;
      case "aborted":
        return voiceCopy.micInterruptedMessage;
      case "no_speech":
        return voiceCopy.noSpeechMessage;
      default:
        return copy.voiceNameErrorFallback;
    }
  }

  function handleHearInstructions(): void {
    const voiceCopy = getVoiceCopy(locale);
    if (nameCaptureRef.current) {
      nameCaptureRef.current.cancel();
      nameCaptureRef.current = null;
      setIsListeningName(false);
    }
    cancelActiveRecognitionSessions();
    if (isSpeakingGuide) {
      stopAllSpeechSynthesis();
      setIsSpeakingGuide(false);
      return;
    }
    const result = speakLocalizedText({
      text: copy.spokenInstructions,
      locale,
      muted: false,
      onBeforeSpeak: () => {
        nameCaptureRef.current?.cancel();
        nameCaptureRef.current = null;
        setIsListeningName(false);
      },
      onStart: () => setIsSpeakingGuide(true),
      onEnd: () => setIsSpeakingGuide(false),
      onError: () => setIsSpeakingGuide(false),
    });
    if (!result.started) {
      setIsSpeakingGuide(false);
      setGuideCaption(`${copy.spokenInstructions} (${voiceCopy.ttsVoiceMissingNote})`);
    } else {
      setGuideCaption(copy.spokenInstructions);
    }
  }

  function handleSpeakName(): void {
    if (isListeningName) {
      nameCaptureRef.current?.stop();
      nameCaptureRef.current = null;
      setIsListeningName(false);
      return;
    }
    stopAllSpeechSynthesis();
    setIsSpeakingGuide(false);
    setErrorMessage(null);

    const caps = probeVoiceCapabilities(locale);
    if (!caps.isSecureContext) {
      setErrorMessage(formatVoiceNameError("insecure_context"));
      return;
    }
    if (!caps.sttSupported) {
      setErrorMessage(formatVoiceNameError("unsupported"));
      return;
    }

    const started = startBrowserRecognitionSession({
      locale,
      onStart: () => setIsListeningName(true),
      onResult: (update) => {
        if (isSpeechSynthesisActive()) {
          return;
        }
        const cleaned = cleanSpokenPersonName(update.transcript);
        if (cleaned) {
          setName(cleaned);
        }
        if (update.isFinal) {
          setIsListeningName(false);
          nameCaptureRef.current = null;
        }
      },
      onEnd: () => {
        setIsListeningName(false);
        nameCaptureRef.current = null;
      },
      onError: (code) => {
        setIsListeningName(false);
        nameCaptureRef.current = null;
        setErrorMessage(formatVoiceNameError(code));
      },
    });
    if (started.started) {
      nameCaptureRef.current = started.controller;
    } else {
      setIsListeningName(false);
      setErrorMessage(formatVoiceNameError(started.reason));
    }
  }

  async function handleQuickProfileTap(profile: WorkerProfileDTO): Promise<void> {
    setErrorMessage(null);
    if (profile.has_pin) {
      setSelectedProfileForPin(profile);
      setProfilePinInput("");
      return;
    }
    setIsSubmitting(true);
    const res = await loginWorkerProfile({ profile_id: profile.id });
    setIsSubmitting(false);
    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }
    await onAuthenticated(res.data);
  }

  async function handleQuickProfilePinSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!selectedProfileForPin || isSubmitting) return;
    setErrorMessage(null);
    const cleanQuickPin = normalizeNumericDigits(profilePinInput, 6);
    if (cleanQuickPin.length < 4) {
      setErrorMessage(copy.pinRequiredPrompt);
      return;
    }
    setIsSubmitting(true);
    const res = await loginWorkerProfile({
      profile_id: selectedProfileForPin.id,
      pin: cleanQuickPin,
    });
    setIsSubmitting(false);
    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }
    setSelectedProfileForPin(null);
    await onAuthenticated(res.data);
  }

  async function handleFormSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const cleanPin = normalizeNumericDigits(pin, 6);

    if (pin.trim().length > 0 && cleanPin.length < 4) {
      setErrorMessage("Optional PIN must be 4 digits (or leave it empty).");
      return;
    }

    if (mode === "signin") {
      if (!trimmedName && !trimmedPhone) {
        setErrorMessage(copy.namePlaceholder);
        return;
      }
      setIsSubmitting(true);
      const res = await loginWorkerProfile({
        name: trimmedName || null,
        phone: trimmedPhone || null,
        pin: cleanPin || null,
      });
      setIsSubmitting(false);
      if (!res.ok) {
        setErrorMessage(res.error.message);
        return;
      }
      await onAuthenticated(res.data);
      return;
    }

    if (!trimmedName) {
      setErrorMessage(copy.namePlaceholder);
      return;
    }

    setIsSubmitting(true);
    const res = await registerWorkerProfile({
      name: trimmedName,
      phone: trimmedPhone || null,
      pin: cleanPin || null,
      preferred_locale: locale,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }
    await onAuthenticated(res.data);
  }

  async function handleExploreSample(): Promise<void> {
    if (isLoadingSample || isSubmitting) return;
    setErrorMessage(null);
    setIsLoadingSample(true);

    const resetRes = await resetDemoWorkspace("canonical_demo");
    if (!resetRes.ok) {
      setIsLoadingSample(false);
      setErrorMessage(resetRes.error.message);
      return;
    }

    const existing = savedProfiles.find((p) => p.name.toLowerCase() === "lakshmi");
    const authRes =
      existing && !existing.has_pin
        ? await loginWorkerProfile({ profile_id: existing.id })
        : await registerWorkerProfile({
          name: "Lakshmi",
          preferred_locale: locale,
          default_work_type: "stitching",
          default_unit: "pair",
          default_rate_paise: 1800,
          default_contractor: "Ramesh",
        });

    setIsLoadingSample(false);
    if (!authRes.ok) {
      setErrorMessage(authRes.error.message);
      return;
    }
    await onAuthenticated(authRes.data, true);
  }

  return (
    <div
      className="kg-login-page notranslate"
      lang={getDocumentLang(locale)}
      translate="no"
    >
      <div className="kg-login-shell">
        <section className="kg-login-hero" aria-label={BRAND_NAME}>
          <div className="kg-login-hero-top">
            <div className="kg-login-crest">
              <span className="kg-login-crest-icon" aria-hidden="true">
                <KaamGawahLogoMark size={44} tone="onDark" />
              </span>
              <div className="kg-login-brand-copy">
                <span className="kg-login-brand-name" translate="no">
                  {BRAND_NAME}
                </span>
                <span className="kg-login-brand-tagline">
                  {strings.brand.tagline}
                </span>
              </div>
            </div>

            <h1 id={headingId} className="kg-login-hero-title">
              {copy.heading}
            </h1>
            <p className="kg-login-hero-sub">{copy.subtitle}</p>
          </div>

          <div className="kg-login-voice-card">
            <button
              type="button"
              aria-pressed={isSpeakingGuide}
              className={
                isSpeakingGuide
                  ? "kg-btn kg-login-voice-btn kg-login-voice-btn--active kg-btn--full"
                  : "kg-btn kg-login-voice-btn kg-btn--full"
              }
              onClick={handleHearInstructions}
            >
              <VolumeIcon size={22} />
              <span>
                {isSpeakingGuide ? copy.stopInstructionsBtn : copy.hearInstructionsBtn}
              </span>
            </button>
            {guideCaption ? (
              <p className="kg-login-guide-caption">{guideCaption}</p>
            ) : null}
          </div>

          <div className="kg-login-hero-footer">
            <button
              type="button"
              className="kg-btn kg-login-sample-btn kg-btn--full"
              disabled={isSubmitting || isLoadingSample}
              onClick={() => void handleExploreSample()}
            >
              <LanguageIcon size={18} />
              <span>
                {isLoadingSample ? copy.sampleCreatingLabel : copy.exploreSampleBtn}
              </span>
            </button>
          </div>
        </section>

        <main className="kg-login-panel" aria-labelledby={headingId}>
          <div
            className="kg-lang-group"
            role="group"
            aria-label={strings.languageSwitcher.ariaLabel}
          >
            {SUPPORTED_LOCALES.map((code) => {
              const isSelected = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  translate="no"
                  aria-pressed={isSelected}
                  className={
                    isSelected
                      ? "kg-lang-btn kg-lang-btn--active notranslate"
                      : "kg-lang-btn notranslate"
                  }
                  onClick={() => onLocaleChange(code)}
                >
                  <span>{LOCALE_METADATA[code].nativeLabel}</span>
                </button>
              );
            })}
          </div>

          {savedProfiles.length > 0 ? (
            <section className="kg-section-compact kg-login-profiles">
              <p className="kg-field-label">{copy.savedProfilesHeading}</p>
              <div className="kg-lang-group">
                {savedProfiles.map((profile) => {
                  const isPinSelected = selectedProfileForPin?.id === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      aria-pressed={selectedProfileForPin ? isPinSelected : undefined}
                      className={
                        isPinSelected
                          ? "kg-btn kg-login-profile-btn kg-login-profile-btn--selected"
                          : "kg-btn kg-login-profile-btn"
                      }
                      disabled={isSubmitting}
                      onClick={() => void handleQuickProfileTap(profile)}
                    >
                      <span className="kg-avatar-dot" aria-hidden="true">
                        {profile.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span>
                        {profile.name}
                        {profile.default_work_type
                          ? ` · ${formatWorkTypeLabel(profile.default_work_type, locale)}`
                          : ""}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedProfileForPin ? (
                <form
                  className="kg-card kg-login-quick-pin"
                  autoComplete="off"
                  onSubmit={(e) => void handleQuickProfilePinSubmit(e)}
                >
                  <label className="kg-field-label" htmlFor={quickPinInputId}>
                    {selectedProfileForPin.name} — {copy.pinRequiredPrompt}
                  </label>
                  <div className="kg-action-group">
                    <input
                      id={quickPinInputId}
                      type="tel"
                      name="kg_quick_pin_unlock"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={6}
                      className="kg-input kg-pin-masked kg-login-quick-pin-input"
                      value={profilePinInput}
                      onChange={(e) =>
                        setProfilePinInput(normalizeNumericDigits(e.target.value, 6))
                      }
                      placeholder={copy.pinPlaceholder}
                    />
                    <button
                      type="submit"
                      className="kg-btn kg-btn--primary"
                      disabled={isSubmitting}
                    >
                      <span>{copy.submitSignInBtn}</span>
                    </button>
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      onClick={() => setSelectedProfileForPin(null)}
                    >
                      <span>{passbookCopy.common.cancel}</span>
                    </button>
                  </div>
                </form>
              ) : null}
            </section>
          ) : null}

          <div className="kg-segmented-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={
                mode === "register"
                  ? "kg-segmented-tab kg-segmented-tab--active"
                  : "kg-segmented-tab"
              }
              onClick={() => {
                setMode("register");
                setErrorMessage(null);
              }}
            >
              <span>{copy.tabRegister}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={
                mode === "signin"
                  ? "kg-segmented-tab kg-segmented-tab--active"
                  : "kg-segmented-tab"
              }
              onClick={() => {
                setMode("signin");
                setErrorMessage(null);
              }}
            >
              <span>{copy.tabSignIn}</span>
            </button>
          </div>

          <form
            className="kg-section kg-login-form"
            autoComplete="off"
            onSubmit={(e) => void handleFormSubmit(e)}
            noValidate
          >
            <div className="kg-field">
              <label className="kg-field-label" htmlFor={nameInputId}>
                {copy.nameLabel}
              </label>
              <div className="kg-input-with-action">
                <input
                  id={nameInputId}
                  name="kg_worker_name"
                  type="text"
                  className="kg-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  autoComplete="off"
                />
                <button
                  type="button"
                  aria-pressed={isListeningName}
                  className={
                    isListeningName
                      ? "kg-btn kg-login-speak-btn kg-login-speak-btn--listening"
                      : "kg-btn kg-btn--secondary kg-login-speak-btn"
                  }
                  onClick={handleSpeakName}
                >
                  <MicIcon size={18} />
                  <span>{isListeningName ? copy.listeningNameBtn : copy.speakNameBtn}</span>
                </button>
              </div>
            </div>

            <div className="kg-form-grid">
              <div className="kg-field">
                <label className="kg-field-label" htmlFor={phoneInputId}>
                  {copy.phoneLabel}
                </label>
                <input
                  id={phoneInputId}
                  name="kg_worker_phone"
                  type="tel"
                  inputMode="tel"
                  className="kg-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  autoComplete="off"
                />
              </div>

              <div className="kg-field">
                <label className="kg-field-label" htmlFor={pinInputId}>
                  {copy.pinLabel}
                </label>
                <div className="kg-input-with-action">
                  <input
                    id={pinInputId}
                    name="kg_worker_pin_code"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    className={
                      showPinDigits ? "kg-input" : "kg-input kg-pin-masked"
                    }
                    value={pin}
                    onChange={(e) => setPin(normalizeNumericDigits(e.target.value, 4))}
                    placeholder={copy.pinPlaceholder}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    aria-pressed={showPinDigits}
                    onClick={() => setShowPinDigits((prev) => !prev)}
                  >
                    <span>{showPinDigits ? "Hide" : "Show"}</span>
                  </button>
                </div>
              </div>
            </div>

            {errorMessage ? (
              <div className="kg-banner kg-banner--danger" role="alert">
                <p className="kg-field-error">{errorMessage}</p>
              </div>
            ) : null}

            <button
              type="submit"
              className="kg-btn kg-btn--primary kg-btn--full kg-login-submit-btn"
              disabled={isSubmitting || isLoadingSample}
            >
              <CheckCircleIcon size={20} />
              <span>{mode === "register" ? copy.submitRegisterBtn : copy.submitSignInBtn}</span>
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}
