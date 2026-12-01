import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  updateActivePreferences,
  type AuthSessionResponse,
  type WorkerProfileDTO,
} from "../api/client";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import { getPassbookCopy } from "../i18n/passbookCopy";
import {
  getDocumentLang,
  getStrings,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "../i18n/strings";
import { useModalFocus } from "../utils/useModalFocus";
import {
  CheckCircleIcon,
  LanguageIcon,
  LogOutIcon,
  SettingsIcon,
} from "./Icons";
import { StatusBanner } from "./StatusBanner";

/** Props for the top-right circular avatar `ProfileAccountModal` dialog. */
export interface ProfileAccountModalProps {
  /** Controls whether the modal dialog is open and listening for Escape/focus trap. */
  isOpen: boolean;
  /** Currently active UI locale. */
  locale: SupportedLocale;
  /** Switches the active UI locale immediately. */
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  /** Active signed-in worker profile DTO, or `null` when unavailable. */
  workerProfile: WorkerProfileDTO | null;
  /** Optional fallback display name when `workerProfile` is omitted. */
  workerNameFallback?: string | null;
  /** Updates the parent `AuthSessionResponse` after saving profile edits. */
  onSessionUpdated?: (session: AuthSessionResponse) => void;
  /** Closes the modal and opens the full `/settings` screen. */
  onOpenSettings: () => void;
  /** Logs the current worker out cleanly. */
  onLogout?: () => Promise<void> | void;
  /** Dismisses the modal dialog. */
  onClose: () => void;
}

/**
 * Accessible Profile, Language & Account modal opened from the top-right
 * circular initial avatar (`kg-avatar-trigger`).
 */
export function ProfileAccountModal({
  isOpen,
  locale,
  onLocaleChange,
  workerProfile,
  workerNameFallback = null,
  onSessionUpdated,
  onOpenSettings,
  onLogout,
  onClose,
}: ProfileAccountModalProps) {
  const titleId = useId();
  const profileHeadingId = useId();
  const langHeadingId = useId();
  const nameInputId = useId();
  const phoneInputId = useId();
  const rateInputId = useId();
  const contractorInputId = useId();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);
  const lastProfileIdRef = useRef<string | null>(null);

  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const copy = getAuthAndChatCopy(locale);
  const modalCopy = copy.profileModal;
  const loginCopy = copy.login;

  const [nameInput, setNameInput] = useState<string>("");
  const [phoneInput, setPhoneInput] = useState<string>("");
  const [rateInput, setRateInput] = useState<string>("");
  const [contractorInput, setContractorInput] = useState<string>("");
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useModalFocus({
    isOpen,
    containerRef: dialogRef,
    onClose,
    canDismiss: !isLoggingOut,
  });

  useEffect(() => {
    const profileId = workerProfile?.id ?? null;
    const justOpened = isOpen && !wasOpenRef.current;
    const profileSwitched = isOpen && profileId !== lastProfileIdRef.current;

    if (justOpened || profileSwitched) {
      setNameInput(workerProfile?.name ?? workerNameFallback ?? "");
      setPhoneInput(workerProfile?.phone ?? "");
      setRateInput(
        workerProfile?.default_rate_paise
          ? String(workerProfile.default_rate_paise / 100)
          : "",
      );
      setContractorInput(workerProfile?.default_contractor ?? "");
      setSaveError(null);
      setSavedNotice(false);
    }

    wasOpenRef.current = isOpen;
    lastProfileIdRef.current = profileId;
  }, [
    isOpen,
    workerProfile?.id,
    workerProfile?.name,
    workerProfile?.phone,
    workerProfile?.default_rate_paise,
    workerProfile?.default_contractor,
    workerNameFallback,
  ]);

  if (!isOpen) {
    return null;
  }

  const trimmedDisplayName = (
    workerProfile?.name ??
    workerNameFallback ??
    ""
  ).trim();
  const displayName = trimmedDisplayName || modalCopy.defaultWorkerName;
  const avatarInitial = trimmedDisplayName
    ? Array.from(trimmedDisplayName)[0].toUpperCase()
    : "W";

  async function handleSaveProfile(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (isSaving || !workerProfile) {
      return;
    }

    setSaveError(null);
    setSavedNotice(false);

    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setSaveError(modalCopy.nameRequiredError);
      return;
    }

    let ratePaise: number | null = null;
    if (rateInput.trim()) {
      const parsed = Number(rateInput.trim());
      const rounded = Math.round(parsed * 100);
      if (!Number.isFinite(parsed) || parsed <= 0 || rounded <= 0) {
        setSaveError(modalCopy.rateInvalidError);
        return;
      }
      ratePaise = rounded;
    }

    setIsSaving(true);
    try {
      const res = await updateActivePreferences({
        name: trimmedName,
        phone: phoneInput.trim() || null,
        preferred_locale: locale,
        default_rate_paise: ratePaise,
        default_contractor: contractorInput.trim() || null,
      });
      if (!res.ok) {
        setSaveError(res.error.message);
        return;
      }
      onSessionUpdated?.(res.data);
      setSavedNotice(true);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogoutClick(): Promise<void> {
    if (!onLogout || isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      onClose();
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div
      className="kg-modal-backdrop"
      lang={getDocumentLang(locale)}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLoggingOut) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="kg-modal-dialog notranslate"
        translate="no"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="kg-modal-header" style={{ alignItems: "center" }}>
          <h2
            id={titleId}
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 400,
              fontSize: "1.75rem",
              lineHeight: 1.2,
              letterSpacing: "-0.01em",
              color: "var(--text-primary)",
            }}
          >
            {modalCopy.modalTitle}
          </h2>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
            aria-label={passbookCopy.common.close}
          >
            <span>{passbookCopy.common.close}</span>
          </button>
        </div>

        <div className="kg-modal-body">
          <div
            className="kg-profile-modal-identity"
            style={{
              flex: "0 0 auto",
              padding: "0.875rem 1rem",
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-card)",
            }}
          >
            <span
              className="kg-avatar-badge-lg"
              aria-hidden="true"
              style={{
                width: "3.5rem",
                height: "3.5rem",
                backgroundColor: "var(--active)",
                color: "var(--text-primary)",
                border: "2px solid var(--teal-pale)",
                fontFamily: "var(--font-primary)",
                fontSize: "1.375rem",
                fontWeight: 600,
              }}
            >
              {avatarInitial}
            </span>
            <div className="kg-profile-modal-identity-text">
              <p
                style={{
                  fontFamily: "var(--font-primary)",
                  fontSize: "1.0625rem",
                  fontWeight: 600,
                  lineHeight: 1.3,
                  color: "var(--text-primary)",
                  overflowWrap: "break-word",
                }}
              >
                {displayName}
              </p>
              {workerProfile?.phone ? (
                <p
                  className="kg-field-hint kg-num"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {workerProfile.phone}
                </p>
              ) : null}
            </div>
          </div>

          <section
            className="kg-profile-modal-section"
            aria-labelledby={profileHeadingId}
            style={{
              padding: "var(--card-padding, 1.25rem)",
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-card)",
              gap: "0.875rem",
            }}
          >
            <div>
              <h3
                id={profileHeadingId}
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 400,
                  fontSize: "1.5rem",
                  lineHeight: 1.2,
                  color: "var(--text-primary)",
                }}
              >
                {modalCopy.completeProfileHeading}
              </h3>
              <p
                className="kg-field-hint"
                style={{
                  color: "var(--text-secondary)",
                  marginTop: "0.25rem",
                }}
              >
                {modalCopy.completeProfileSubtitle}
              </p>
            </div>

            <form
              className="kg-section-compact"
              style={{ gap: "0.875rem" }}
              autoComplete="off"
              onSubmit={(event) => void handleSaveProfile(event)}
              noValidate
            >
              <div className="kg-form-grid">
                <div className="kg-field">
                  <label className="kg-field-label" htmlFor={nameInputId}>
                    {loginCopy.nameLabel}
                  </label>
                  <input
                    id={nameInputId}
                    name="kg_profile_name"
                    type="text"
                    maxLength={80}
                    autoComplete="off"
                    className="kg-input"
                    value={nameInput}
                    onChange={(event) => {
                      setNameInput(event.target.value);
                      setSavedNotice(false);
                    }}
                    placeholder={loginCopy.namePlaceholder}
                    aria-invalid={Boolean(saveError && !nameInput.trim()) || undefined}
                  />
                </div>

                <div className="kg-field">
                  <label className="kg-field-label" htmlFor={phoneInputId}>
                    {loginCopy.phoneLabel}
                  </label>
                  <input
                    id={phoneInputId}
                    name="kg_profile_phone"
                    type="tel"
                    inputMode="tel"
                    maxLength={24}
                    autoComplete="off"
                    className="kg-input"
                    value={phoneInput}
                    onChange={(event) => {
                      setPhoneInput(event.target.value);
                      setSavedNotice(false);
                    }}
                    placeholder={loginCopy.phonePlaceholder}
                  />
                </div>

                <div className="kg-field">
                  <label className="kg-field-label" htmlFor={rateInputId}>
                    {loginCopy.usualRateLabel}
                  </label>
                  <input
                    id={rateInputId}
                    name="kg_profile_rate"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    autoComplete="off"
                    className="kg-input"
                    value={rateInput}
                    onChange={(event) => {
                      setRateInput(event.target.value);
                      setSavedNotice(false);
                    }}
                    placeholder={loginCopy.usualRatePlaceholder}
                  />
                </div>

                <div className="kg-field">
                  <label className="kg-field-label" htmlFor={contractorInputId}>
                    {loginCopy.usualContractorLabel}
                  </label>
                  <input
                    id={contractorInputId}
                    name="kg_profile_contractor"
                    type="text"
                    maxLength={60}
                    autoComplete="off"
                    className="kg-input"
                    value={contractorInput}
                    onChange={(event) => {
                      setContractorInput(event.target.value);
                      setSavedNotice(false);
                    }}
                    placeholder={loginCopy.usualContractorPlaceholder}
                  />
                </div>
              </div>

              {saveError ? (
                <p className="kg-field-error" role="alert">
                  {saveError}
                </p>
              ) : null}

              {savedNotice ? (
                <StatusBanner
                  tone="ready"
                  title={modalCopy.savedProfileMsg}
                  locale={locale}
                  role="status"
                />
              ) : null}

              <div className="kg-action-group" style={{ marginTop: "0.25rem" }}>
                <button
                  type="submit"
                  className="kg-btn kg-btn--primary"
                  disabled={isSaving || !workerProfile}
                >
                  <CheckCircleIcon size={18} />
                  <span>
                    {isSaving ? modalCopy.savingProfileBtn : modalCopy.saveProfileBtn}
                  </span>
                </button>
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                >
                  <SettingsIcon size={18} />
                  <span>{modalCopy.openFullSettingsBtn}</span>
                </button>
              </div>
            </form>
          </section>

          <section
            className="kg-profile-modal-section"
            aria-labelledby={langHeadingId}
          >
            <div className="kg-profile-modal-lang-heading">
              <span
                aria-hidden="true"
                style={{
                  display: "inline-flex",
                  color: "var(--voice-primary)",
                }}
              >
                <LanguageIcon size={18} />
              </span>
              <h3
                id={langHeadingId}
                style={{
                  fontFamily: "var(--font-primary)",
                  fontWeight: 600,
                  fontSize: "1rem",
                  lineHeight: 1.35,
                  color: "var(--text-primary)",
                }}
              >
                {strings.languageSwitcher.label}
              </h3>
            </div>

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
          </section>
        </div>

        <div
          className="kg-modal-footer kg-profile-modal-footer"
          style={onLogout ? undefined : { justifyContent: "flex-end" }}
        >
          {onLogout ? (
            <button
              type="button"
              className="kg-btn kg-btn--danger"
              disabled={isLoggingOut}
              onClick={() => void handleLogoutClick()}
            >
              <LogOutIcon size={18} />
              <span>{copy.simpleSettings.logoutShortBtn}</span>
            </button>
          ) : null}

          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
          >
            <span>{passbookCopy.common.close}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
