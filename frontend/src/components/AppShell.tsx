import {
  useMemo,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from "react";
import type {
  AuthSessionResponse,
  OrderWithSummary,
  WorkerProfileDTO,
} from "../api/client";
import { navigateTo, ROUTE_PATHS, type PrimaryTab } from "../app/router";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import {
  getDocumentLang,
  getStrings,
  type SupportedLocale,
} from "../i18n/strings";
import {
  BellIcon,
  KaamGawahLogoMark,
  MicIcon,
  PassbookIcon,
  RupeeWalletIcon,
  SettingsIcon,
  ShieldIcon,
  type IconProps,
} from "./Icons";
import { deriveOrderAlerts, NotificationsModal } from "./NotificationsModal";
import { ProfileAccountModal } from "./ProfileAccountModal";

/** Props for the responsive "Speaking Work Journal" `AppShell`. */
export interface AppShellProps {
  /** Currently active primary destination (`speak`, `work`, `earnings`, `settings`). */
  activeTab: PrimaryTab;
  /** Currently selected UI language. */
  locale: SupportedLocale;
  /** Callback triggered when the user changes the display language. */
  onLocaleChange: (nextLocale: SupportedLocale) => void;
  /** Optional navigation callback; defaults to History API `navigateTo(ROUTE_PATHS[tab])`. */
  onNavigate?: (tab: PrimaryTab) => void;
  /** Signed-in worker display name used for the top-right circular avatar initial. */
  workerName?: string | null;
  /** Active signed-in worker profile DTO shown and editable inside `ProfileAccountModal`. */
  workerProfile?: WorkerProfileDTO | null;
  /** Updates parent session state when worker edits profile inside `ProfileAccountModal`. */
  onSessionUpdated?: (session: AuthSessionResponse) => void;
  /** Logs the current worker out cleanly and returns to the Login screen. */
  onLogout?: () => Promise<void> | void;
  /** Retained optional for backward compatibility; demo badges are no longer rendered in shell chrome. */
  hasDemoOrders?: boolean;
  /** Hides fixed mobile bottom nav while an external modal/bottom-sheet is open. */
  isModalOpen?: boolean;
  /** Workspace orders used strictly to derive live passbook notifications for the topbar bell. */
  orders?: readonly OrderWithSummary[];
  /** Invoked when the worker selects an alert inside `NotificationsModal`. */
  onOpenOrder?: (orderId: string) => void;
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
        <KaamGawahLogoMark size={38} />
      </span>
      <div className="kg-brand-text">
        <span className="kg-brand-title" translate="no">
          {title}
        </span>
        <span className="kg-brand-tagline">{tagline}</span>
      </div>
    </div>
  );
}

/**
 * Accessible "Speaking Work Journal" App Shell (`AppShell`).
 *
 * - Desktop (`>= 900px`): 224px left navigation rail (`#F5F4F0`) + clean topbar + main canvas
 * - Mobile (`< 900px`): compact topbar + 4 labeled bottom tabs (`64px`) with safe-area padding
 * - Topbar right: notification Bell (`button.kg-notif-trigger`) + circular initial avatar (`button.kg-avatar-trigger`)
 */
export function AppShell({
  activeTab,
  locale,
  onLocaleChange,
  onNavigate,
  workerName = null,
  workerProfile = null,
  onSessionUpdated,
  onLogout,
  hasDemoOrders: _hasDemoOrders = false,
  isModalOpen = false,
  orders = [],
  onOpenOrder,
  children,
}: AppShellProps) {
  void _hasDemoOrders;
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);

  const strings = getStrings(locale);
  const authCopy = getAuthAndChatCopy(locale);

  const alerts = useMemo(
    () => deriveOrderAlerts(orders, locale),
    [orders, locale],
  );

  const resolvedWorkerName = (workerProfile?.name ?? workerName ?? "").trim();
  const avatarInitial = resolvedWorkerName
    ? Array.from(resolvedWorkerName)[0].toUpperCase()
    : "W";
  const avatarAriaLabel = resolvedWorkerName
    ? `${resolvedWorkerName} — ${authCopy.profileModal.avatarButtonAriaLabel}`
    : authCopy.profileModal.avatarButtonAriaLabel;
  const bellAriaLabel =
    alerts.length > 0
      ? `${authCopy.notifications.bellAriaLabel} (${alerts.length})`
      : authCopy.notifications.bellAriaLabel;

  const effectiveModalOpen =
    isModalOpen || isProfileModalOpen || isNotificationsOpen;
  const shellClassName = effectiveModalOpen
    ? "kg-shell kg-shell--modal-open notranslate"
    : "kg-shell notranslate";

  function handleNavigateToTab(tab: PrimaryTab): void {
    if (onNavigate) {
      onNavigate(tab);
    } else {
      navigateTo(ROUTE_PATHS[tab]);
    }
  }

  function handleNavClick(
    event: MouseEvent<HTMLAnchorElement>,
    tab: PrimaryTab,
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
    handleNavigateToTab(tab);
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
                onClick={(event) => handleNavClick(event, tab)}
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
    <>
      <div
        className={shellClassName}
        lang={getDocumentLang(locale)}
        translate="no"
        aria-hidden={effectiveModalOpen || undefined}
        {...(effectiveModalOpen ? { inert: true } : {})}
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
            <div
              className="kg-rail-worker-card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--kg-space-2)",
                padding: "var(--kg-space-3)",
                borderRadius: "var(--kg-radius-md)",
                backgroundColor: "var(--lavender-soft, var(--kg-badge-info-bg))",
                border: "1px solid var(--lavender, var(--kg-border))",
                color: "var(--kg-ink)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--kg-space-2)",
                  fontSize: "var(--kg-text-sm)",
                  fontWeight: 700,
                  color: "var(--kg-primary-soft-ink)",
                }}
              >
                <ShieldIcon size={16} />
                <span>{strings.brand.workerOwnedBadge}</span>
              </div>
              <p
                className="kg-field-hint"
                style={{
                  fontSize: "var(--kg-text-sm)",
                  lineHeight: 1.35,
                  color: "var(--kg-ink-muted)",
                }}
              >
                {strings.brand.tagline}
              </p>
            </div>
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
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary kg-notif-trigger"
                  aria-label={bellAriaLabel}
                  aria-haspopup="dialog"
                  aria-expanded={isNotificationsOpen}
                  title={authCopy.notifications.modalTitle}
                  onClick={() => {
                    setIsProfileModalOpen(false);
                    setIsNotificationsOpen(true);
                  }}
                  style={{
                    position: "relative",
                    width: "var(--kg-tap-min)",
                    height: "var(--kg-tap-min)",
                    padding: 0,
                    borderRadius: "var(--kg-radius-pill)",
                  }}
                >
                  <BellIcon size={20} />
                  {alerts.length > 0 ? (
                    <span
                      className="kg-notif-dot kg-num"
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: "-0.15rem",
                        right: "-0.15rem",
                        minWidth: "1.25rem",
                        height: "1.25rem",
                        paddingInline: "0.3rem",
                        borderRadius: "var(--kg-radius-pill)",
                        backgroundColor: "var(--danger)",
                        color: "var(--primary-text)",
                        border: "2px solid var(--kg-surface)",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        lineHeight: 1,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {alerts.length > 99 ? "99+" : alerts.length}
                    </span>
                  ) : null}
                </button>

                <button
                  type="button"
                  className="kg-avatar-trigger"
                  aria-label={avatarAriaLabel}
                  aria-haspopup="dialog"
                  aria-expanded={isProfileModalOpen}
                  title={resolvedWorkerName || authCopy.profileModal.modalTitle}
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                >
                  <span aria-hidden="true">{avatarInitial}</span>
                </button>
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

      <NotificationsModal
        isOpen={isNotificationsOpen}
        locale={locale}
        orders={orders}
        alerts={alerts}
        onOpenOrder={onOpenOrder}
        onClose={() => setIsNotificationsOpen(false)}
      />

      <ProfileAccountModal
        isOpen={isProfileModalOpen}
        locale={locale}
        onLocaleChange={onLocaleChange}
        workerProfile={workerProfile}
        workerNameFallback={workerName}
        onSessionUpdated={onSessionUpdated}
        onOpenSettings={() => {
          setIsProfileModalOpen(false);
          handleNavigateToTab("settings");
        }}
        onLogout={onLogout}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  );
}
