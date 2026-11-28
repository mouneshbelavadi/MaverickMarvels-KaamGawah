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
import {
  BRAND_NAME,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  getDocumentLang,
  type SupportedLocale,
} from "../i18n/strings";
import {
  CheckCircleIcon,
  LanguageIcon,
  MicIcon,
  VolumeIcon,
} from "../components/Icons";
import {
  probeVoiceCapabilities,
} from "../voice/capabilities";
import {
  speakLocalizedText,
  startBrowserRecognitionSession,
  stopAllSpeechSynthesis,
  type SpeechCaptureController,
} from "../voice/speechAdapter";

export interface LoginScreenProps {
  locale: SupportedLocale;
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  savedProfiles: readonly WorkerProfileDTO[];
  onAuthenticated: (session: AuthSessionResponse, loadedDemo?: boolean) => Promise<void> | void;
}

const WORK_PRESETS = ["stitching", "hemming", "packing", "beading"] as const;
const RATE_PRESETS = [15, 18, 20, 25] as const;

function cleanSpokenPersonName(rawTranscript: string): string {
  return rawTranscript
    .replace(/^(my name is|i am|mera naam|mera name|naam|ennoda peyar|naan|naa peru|nanna hesaru|ente peru)\s+/i, "")
    .replace(/\s+(hai|hoon|hu|ahe|undhi|ide|aanu)$/i, "")
    .trim();
}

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
  const rateInputId = useId();
  const contractorInputId = useId();

  const copy = getAuthAndChatCopy(locale).login;
  const passbookCopy = getPassbookCopy(locale);

  const [mode, setMode] = useState<"register" | "signin">(
    savedProfiles.length > 0 ? "signin" : "register",
  );
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [showPrefs, setShowPrefs] = useState<boolean>(false);
  const [usualWork, setUsualWork] = useState<string>("stitching");
  const [usualRateRupees, setUsualRateRupees] = useState<string>("18");
  const [usualContractor, setUsualContractor] = useState<string>("");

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

  function handleHearInstructions(): void {
    if (isSpeakingGuide) {
      stopAllSpeechSynthesis();
      setIsSpeakingGuide(false);
      return;
    }
    setGuideCaption(copy.spokenInstructions);
    const result = speakLocalizedText({
      text: copy.spokenInstructions,
      locale,
      muted: false,
      onStart: () => setIsSpeakingGuide(true),
      onEnd: () => setIsSpeakingGuide(false),
      onError: () => setIsSpeakingGuide(false),
    });
    if (!result.started) {
      setIsSpeakingGuide(false);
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
    if (!caps.sttSupported || !caps.isSecureContext) {
      setErrorMessage(copy.voiceNameErrorFallback);
      return;
    }

    const started = startBrowserRecognitionSession({
      locale,
      onStart: () => setIsListeningName(true),
      onResult: (update) => {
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
      onError: () => {
        setIsListeningName(false);
        nameCaptureRef.current = null;
        setErrorMessage(copy.voiceNameErrorFallback);
      },
    });
    if (started.started) {
      nameCaptureRef.current = started.controller;
    } else {
      setIsListeningName(false);
      setErrorMessage(copy.voiceNameErrorFallback);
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
    setIsSubmitting(true);
    const res = await loginWorkerProfile({
      profile_id: selectedProfileForPin.id,
      pin: profilePinInput.trim(),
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
    const trimmedPin = pin.trim();

    if (mode === "signin") {
      if (!trimmedName && !trimmedPhone) {
        setErrorMessage(copy.namePlaceholder);
        return;
      }
      setIsSubmitting(true);
      const res = await loginWorkerProfile({
        name: trimmedName || null,
        phone: trimmedPhone || null,
        pin: trimmedPin || null,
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

    let ratePaise: number | null = null;
    if (showPrefs && usualRateRupees.trim()) {
      const numeric = Number(usualRateRupees.trim());
      if (Number.isFinite(numeric) && numeric > 0) {
        ratePaise = Math.round(numeric * 100);
      }
    }

    setIsSubmitting(true);
    const res = await registerWorkerProfile({
      name: trimmedName,
      phone: trimmedPhone || null,
      pin: trimmedPin || null,
      preferred_locale: locale,
      default_work_type: showPrefs ? usualWork : null,
      default_unit: showPrefs ? "pair" : null,
      default_rate_paise: ratePaise,
      default_contractor: showPrefs && usualContractor.trim() ? usualContractor.trim() : null,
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

    // Sign into existing Lakshmi or register a fresh Lakshmi profile cleanly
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
    <div className="kg-login-page" lang={getDocumentLang(locale)}>
      <div className="kg-login-container">
        {/* Clean Brand Header & 6-Language Selector */}
        <header className="kg-login-header">
          <div className="kg-brand">
            <span className="kg-brand-mark" aria-hidden="true">
              KG
            </span>
            <div className="kg-brand-text">
              <span className="kg-brand-title">{BRAND_NAME}</span>
              <span className="kg-brand-tagline">{copy.subtitle}</span>
            </div>
          </div>

          <div
            className="kg-lang-group"
            role="group"
            aria-label={passbookCopy.common.activeBatchStripLabel}
          >
            {SUPPORTED_LOCALES.map((code) => {
              const isSelected = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-pressed={isSelected}
                  className={isSelected ? "kg-lang-btn kg-lang-btn--active" : "kg-lang-btn"}
                  onClick={() => onLocaleChange(code)}
                >
                  <span>{LOCALE_METADATA[code].nativeLabel}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Simple Card */}
        <main className="kg-card kg-login-card" aria-labelledby={headingId}>
          <h1 id={headingId}>{copy.heading}</h1>

          {/* Prominent Voice Instructions Button for low/non-literate users */}
          <div className="kg-login-voice-box">
            <button
              type="button"
              className="kg-btn kg-btn--secondary kg-btn--full"
              onClick={handleHearInstructions}
            >
              <VolumeIcon size={20} />
              <span>
                {isSpeakingGuide ? copy.stopInstructionsBtn : copy.hearInstructionsBtn}
              </span>
            </button>
            {guideCaption ? (
              <p className="kg-field-hint" style={{ color: "var(--kg-ink)", marginTop: "var(--kg-space-2)" }}>
                {guideCaption}
              </p>
            ) : null}
          </div>

          {/* 1-Tap Saved Account Chips if registered previously */}
          {savedProfiles.length > 0 ? (
            <section className="kg-section">
              <p className="kg-field-label">{copy.savedProfilesHeading}</p>
              <div className="kg-lang-group">
                {savedProfiles.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    className="kg-btn kg-btn--primary"
                    disabled={isSubmitting}
                    onClick={() => void handleQuickProfileTap(profile)}
                  >
                    <span className="kg-avatar-dot" aria-hidden="true">
                      {profile.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span>{profile.name}</span>
                  </button>
                ))}
              </div>

              {selectedProfileForPin ? (
                <form className="kg-card" onSubmit={(e) => void handleQuickProfilePinSubmit(e)}>
                  <p className="kg-field-label">
                    {selectedProfileForPin.name} — {copy.pinRequiredPrompt}
                  </p>
                  <div className="kg-action-group">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      className="kg-input"
                      value={profilePinInput}
                      onChange={(e) => setProfilePinInput(e.target.value)}
                      placeholder={copy.pinPlaceholder}
                      style={{ maxWidth: "10rem" }}
                    />
                    <button type="submit" className="kg-btn kg-btn--primary" disabled={isSubmitting}>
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

          {/* Clean Register / Sign In Mode Switcher */}
          <div className="kg-filter-row" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "kg-filter-chip kg-filter-chip--active" : "kg-filter-chip"}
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
              className={mode === "signin" ? "kg-filter-chip kg-filter-chip--active" : "kg-filter-chip"}
              onClick={() => {
                setMode("signin");
                setErrorMessage(null);
              }}
            >
              <span>{copy.tabSignIn}</span>
            </button>
          </div>

          <form className="kg-section" onSubmit={(e) => void handleFormSubmit(e)} noValidate>
            <div className="kg-field">
              <label className="kg-field-label" htmlFor={nameInputId}>
                {copy.nameLabel}
              </label>
              <div style={{ display: "flex", gap: "var(--kg-space-2)", alignItems: "stretch" }}>
                <input
                  id={nameInputId}
                  type="text"
                  className="kg-input"
                  style={{ flex: 1 }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  autoComplete="name"
                />
                <button
                  type="button"
                  className={isListeningName ? "kg-btn kg-btn--primary" : "kg-btn kg-btn--secondary"}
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
                  type="tel"
                  inputMode="tel"
                  className="kg-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  autoComplete="tel"
                />
              </div>

              <div className="kg-field">
                <label className="kg-field-label" htmlFor={pinInputId}>
                  {copy.pinLabel}
                </label>
                <input
                  id={pinInputId}
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  className="kg-input"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder={copy.pinPlaceholder}
                />
              </div>
            </div>

            {mode === "register" ? (
              <div className="kg-section" style={{ gap: "var(--kg-space-2)" }}>
                <label className="kg-checkbox-row">
                  <input
                    type="checkbox"
                    checked={showPrefs}
                    onChange={(e) => setShowPrefs(e.target.checked)}
                  />
                  <span>{copy.preferencesToggleLabel}</span>
                </label>

                {showPrefs ? (
                  <div className="kg-card" style={{ padding: "var(--kg-space-3)" }}>
                    <p className="kg-field-label">{copy.usualWorkLabel}</p>
                    <div className="kg-filter-row" style={{ marginBottom: "var(--kg-space-2)" }}>
                      {WORK_PRESETS.map((wt) => (
                        <button
                          key={wt}
                          type="button"
                          className={
                            usualWork === wt ? "kg-filter-chip kg-filter-chip--active" : "kg-filter-chip"
                          }
                          onClick={() => setUsualWork(wt)}
                        >
                          <span>{formatWorkTypeLabel(wt, locale)}</span>
                        </button>
                      ))}
                    </div>

                    <div className="kg-form-grid">
                      <div className="kg-field">
                        <label className="kg-field-label" htmlFor={rateInputId}>
                          {copy.usualRateLabel}
                        </label>
                        <div className="kg-filter-row" style={{ marginBottom: "0.35rem" }}>
                          {RATE_PRESETS.map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={
                                usualRateRupees === String(r)
                                  ? "kg-filter-chip kg-filter-chip--active"
                                  : "kg-filter-chip"
                              }
                              onClick={() => setUsualRateRupees(String(r))}
                            >
                              <span>₹{r}</span>
                            </button>
                          ))}
                        </div>
                        <input
                          id={rateInputId}
                          type="number"
                          inputMode="decimal"
                          min="1"
                          className="kg-input"
                          value={usualRateRupees}
                          onChange={(e) => setUsualRateRupees(e.target.value)}
                          placeholder={copy.usualRatePlaceholder}
                        />
                      </div>

                      <div className="kg-field">
                        <label className="kg-field-label" htmlFor={contractorInputId}>
                          {copy.usualContractorLabel}
                        </label>
                        <input
                          id={contractorInputId}
                          type="text"
                          className="kg-input"
                          value={usualContractor}
                          onChange={(e) => setUsualContractor(e.target.value)}
                          placeholder={copy.usualContractorPlaceholder}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {errorMessage ? (
              <p className="kg-field-error" role="alert">
                {errorMessage}
              </p>
            ) : null}

            <div className="kg-action-group">
              <button
                type="submit"
                className="kg-btn kg-btn--primary kg-btn--full"
                disabled={isSubmitting || isLoadingSample}
              >
                <CheckCircleIcon size={20} />
                <span>{mode === "register" ? copy.submitRegisterBtn : copy.submitSignInBtn}</span>
              </button>

              <button
                type="button"
                className="kg-btn kg-btn--secondary kg-btn--full"
                disabled={isSubmitting || isLoadingSample}
                onClick={() => void handleExploreSample()}
              >
                <LanguageIcon size={18} />
                <span>{isLoadingSample ? copy.sampleCreatingLabel : copy.exploreSampleBtn}</span>
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
