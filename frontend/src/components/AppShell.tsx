import {
  useId,
  type ChangeEvent,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from "react";
import { navigateTo, ROUTE_PATHS, type PrimaryTab } from "../app/router";
import {
  getDocumentLang,
  getStrings,
  isSupportedLocale,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "../i18n/strings";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import {
  LanguageIcon,
  LogOutIcon,
  MicIcon,
  PassbookIcon,
  RupeeWalletIcon,
  SettingsIcon,
  ShieldIcon,
  type IconProps,
} from "./Icons";

/** Props for the responsive accessible `AppShell` layout frame. */
export interface AppShellProps {
  /** Currently active primary destination (`speak`, `work`, `earnings`, `settings`). */
  activeTab: PrimaryTab;
  /** Currently selected UI language (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Callback triggered when the user changes the display language. */
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  /** Optional navigation callback; defaults to History API `navigateTo(ROUTE_PATHS[tab])`. */
  onNavigate?: (tab: PrimaryTab) => void;
  /** Active batch summary shown in the persistent top strip; `null` renders empty state. */
  activeBatchLabel?: string | null;
  /** Optional callback to open batch selection when multiple batches exist. */
  onSwitchBatch?: () => void;
  /** Signed-in worker display name shown calmly in header. */
  workerName?: string | null;
  /** Logs the current worker out cleanly and returns to the Login screen. */
  onLogout?: () => Promise<void> | void;
  /** Hides fixed mobile bottom nav while an overlay modal is open so controls stay unobscured. */
  isModalOpen?: boolean;
  /** Active screen content rendered inside `<main id="main-content">`. */
  children: ReactNode;
}

interface NavItemSpec {
  tab: PrimaryTab;
  Icon: ComponentType<IconProps>;
}

const PRIMARY_NAV_ITEMS: readonly NavItemSpec[] = [
  { tab: "speak", Icon: MicIcon },
  { tab: "work", Icon: PassbookIcon },
  { tab: "earnings", Icon: RupeeWalletIcon },
  { tab: "settings", Icon: SettingsIcon },
] as const;

interface BrandLockupProps {
  title: string;
  tagline: string;
  className?: string;
}

function BrandLockup({ title, tagline, className }: BrandLockupProps) {
  const classes = className ? `kg-brand ${className}` : "kg-brand";
  return (
    <div className={classes}>
      <span className="kg-brand-mark" aria-hidden="true">
        <PassbookIcon size={20} />
      </span>
      <div className="kg-brand-text">
        <span className="kg-brand-title">{title}</span>
        <span className="kg-brand-tagline">{tagline}</span>
      </div>
    </div>
  );
}

/**
 * Accessible mobile-first & desktop-rail application shell for KaamGawah — Bolti Passbook.
 *
 * Includes a skip link (`#main-content`), branded header with synthetic-demo disclosure,
 * compact language selector (`en-IN` / `hi-IN` / `ta-IN`), persistent Active Batch strip,
 * single-level primary navigation (`<= 4` items with `aria-current="page"`), and `<main>`.
 */
export function AppShell({
  activeTab,
  locale,
  onLocaleChange,
  onNavigate,
  activeBatchLabel = null,
  onSwitchBatch,
  workerName = null,
  onLogout,
  isModalOpen = false,
  children,
}: AppShellProps) {
  const langSelectId = useId();
  const strings = getStrings(locale);
  const logoutLabel = getAuthAndChatCopy(locale).simpleSettings.logoutShortBtn;
  const trimmedBatchLabel =
    activeBatchLabel && activeBatchLabel.trim().length > 0
      ? activeBatchLabel.trim()
      : null;

  const shellClassName = isModalOpen
    ? "kg-shell kg-shell--modal-open"
    : "kg-shell";

  function handleLanguageChange(event: ChangeEvent<HTMLSelectElement>): void {
    const nextValue = event.target.value;
    if (isSupportedLocale(nextValue)) {
      onLocaleChange(nextValue);
    }
  }

  function handleNavClick(
    event: MouseEvent<HTMLAnchorElement>,
    tab: PrimaryTab,
    href: string,
  ): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    if (onNavigate) {
      onNavigate(tab);
    } else {
      navigateTo(href);
    }
  }

  function renderNavList(variant: "rail" | "bottom") {
    const listClass =
      variant === "bottom" ? "kg-bottom-nav-list" : "kg-rail-nav-list";

    return (
      <ul className={listClass}>
        {PRIMARY_NAV_ITEMS.map(({ tab, Icon }) => {
          const isActive = activeTab === tab;
          const href = ROUTE_PATHS[tab];
          const label = strings.nav.tabs[tab];
          const hint = strings.nav.tabHints[tab];

          return (
            <li
              key={tab}
              className={variant === "bottom" ? "kg-bottom-nav-item" : undefined}
            >
              <a
                href={href}
                className={
                  isActive ? "kg-nav-link kg-nav-link--active" : "kg-nav-link"
                }
                aria-current={isActive ? "page" : undefined}
                title={hint}
                onClick={(event) => handleNavClick(event, tab, href)}
              >
                <Icon size={20} />
                <span>{label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div
      className={shellClassName}
      lang={getDocumentLang(locale)}
      aria-hidden={isModalOpen || undefined}
      {...(isModalOpen ? { inert: true } : {})}
    >
      <a className="kg-skip-link" href="#main-content">
        {strings.skipToMain}
      </a>

      <aside className="kg-rail" aria-label={strings.brand.name}>
        <BrandLockup
          title={strings.brand.name}
          tagline={strings.brand.tagline}
        />

        <nav aria-label={strings.nav.ariaLabel}>{renderNavList("rail")}</nav>

        <div className="kg-rail-footer">
          {onLogout ? (
            <button
              type="button"
              className="kg-btn kg-btn--secondary kg-btn--full"
              onClick={() => void onLogout()}
            >
              <LogOutIcon size={18} />
              <span>{logoutLabel}</span>
            </button>
          ) : null}
          <span className="kg-pill kg-pill--worker">
            <ShieldIcon size={20} />
            <span>{strings.brand.workerOwnedBadge}</span>
          </span>
          <span className="kg-field-hint">{strings.brand.shortSubtitle}</span>
        </div>
      </aside>

      <div className="kg-workspace">
        <header className="kg-topbar">
          <div className="kg-topbar-row">
            <BrandLockup
              title={strings.brand.name}
              tagline={strings.brand.tagline}
              className="kg-topbar-brand"
            />

            <div className="kg-topbar-controls">
              {workerName ? (
                <span className="kg-pill kg-pill--info">
                  <span className="kg-avatar-dot" aria-hidden="true">
                    {workerName.slice(0, 1).toUpperCase()}
                  </span>
                  <span>{workerName}</span>
                </span>
              ) : null}

              <div className="kg-lang-switcher">
                <label className="kg-lang-label" htmlFor={langSelectId}>
                  <LanguageIcon size={18} />
                  <span className="kg-sr-only">{strings.languageSwitcher.label}</span>
                </label>
                <select
                  id={langSelectId}
                  className="kg-lang-select"
                  value={locale}
                  aria-label={strings.languageSwitcher.ariaLabel}
                  onChange={handleLanguageChange}
                >
                  {SUPPORTED_LOCALES.map((code) => (
                    <option key={code} value={code} lang={code}>
                      {LOCALE_METADATA[code].nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

              {onLogout ? (
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => void onLogout()}
                >
                  <LogOutIcon size={18} />
                  <span>{logoutLabel}</span>
                </button>
              ) : null}
            </div>
          </div>

          <div className="kg-batch-strip">
            <div className="kg-batch-strip-inner">
              <div className="kg-batch-strip-meta">
                <span className="kg-batch-strip-kicker">
                  {strings.activeBatch.label}:
                </span>
                <span
                  className={
                    trimmedBatchLabel
                      ? "kg-batch-strip-name"
                      : "kg-batch-strip-empty"
                  }
                >
                  {trimmedBatchLabel ?? strings.activeBatch.emptyLabel}
                </span>
              </div>

              {onSwitchBatch ? (
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={onSwitchBatch}
                >
                  {strings.activeBatch.switchActionLabel}
                </button>
              ) : null}
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="kg-main">
          {children}
        </main>
      </div>

      <nav className="kg-bottom-nav" aria-label={strings.nav.ariaLabel}>
        {renderNavList("bottom")}
      </nav>
    </div>
  );
}
