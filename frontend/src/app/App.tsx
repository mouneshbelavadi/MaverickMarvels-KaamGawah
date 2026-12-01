import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  deleteEvent,
  deleteOrder,
  fetchAuthSession,
  fetchCapabilities,
  fetchHealth,
  fetchOrderDetail,
  fetchOrders,
  fetchWorkspaceSummary,
  logoutWorkerProfile,
  resetDemoWorkspace,
  updateActivePreferences,
  type ApiClientError,
  type ApiResult,
  type AuthSessionResponse,
  type CapabilitiesResponse,
  type DeleteEventResponse,
  type DeleteOrderResponse,
  type DemoResetResponse,
  type HealthResponse,
  type OrderDetailResponse,
  type OrderHeader,
  type OrderReconciliationSummary,
  type OrderWithSummary,
  type WarningDTO,
  type WorkspaceSummaryResponse,
} from "../api/client";
import { AppShell } from "../components/AppShell";
import type { DraftSessionInput } from "../components/SharedDraftReview";
import { formatWorkTypeLabel, getPassbookCopy } from "../i18n/passbookCopy";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import {
  DEFAULT_LOCALE,
  getDocumentLang,
  isSupportedLocale,
  type SupportedLocale,
} from "../i18n/strings";
import { AlertTriangleIcon, CheckCircleIcon, InfoIcon } from "../components/Icons";
import { LoginScreen } from "../screens/LoginScreen";
import { SpeakHomeScreen } from "../screens/SpeakHomeScreen";
import { clearAllPendingAudioItems } from "../voice/pendingQueue";
import { clearAppShellCaches } from "../voice/swRegistration";

const BatchSwitcherModal = lazy(() =>
  import("../components/BatchSwitcherModal").then((m) => ({
    default: m.BatchSwitcherModal,
  })),
);
const SharedDraftReview = lazy(() =>
  import("../components/SharedDraftReview").then((m) => ({
    default: m.SharedDraftReview,
  })),
);
const WorkPassbookScreen = lazy(() =>
  import("../screens/WorkPassbookScreen").then((m) => ({
    default: m.WorkPassbookScreen,
  })),
);
const EarningsScreen = lazy(() =>
  import("../screens/EarningsScreen").then((m) => ({
    default: m.EarningsScreen,
  })),
);
const SettingsScreen = lazy(() =>
  import("../screens/SettingsScreen").then((m) => ({
    default: m.SettingsScreen,
  })),
);
import {
  buildWorkOrderPath,
  navigateTo,
  ROUTE_PATHS,
  useAppRoute,
  type PrimaryTab,
} from "./router";

const LOCALE_STORAGE_KEY = "kaamgawah.locale";
const ACTIVE_ORDER_STORAGE_KEY = "kaamgawah.active_order_id";

function readInitialLocale(): SupportedLocale {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALE;
  }
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored && isSupportedLocale(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted/private browser contexts.
  }
  return DEFAULT_LOCALE;
}

function persistLocale(locale: SupportedLocale): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage write errors when quota or privacy mode blocks localStorage.
  }
}

function readInitialActiveOrderId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const stored = window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    return stored && stored.trim().length > 0 ? stored.trim() : null;
  } catch {
    return null;
  }
}

function persistActiveOrderId(orderId: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (orderId) {
      window.localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, orderId);
    } else {
      window.localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors.
  }
}

function formatActiveBatchStripLabel(
  orderWithSummary: OrderWithSummary | null,
  locale: SupportedLocale,
): string | null {
  if (!orderWithSummary) {
    return null;
  }
  const copy = getPassbookCopy(locale);
  const workLabel = formatWorkTypeLabel(orderWithSummary.order.work_type, locale);
  const contractor = orderWithSummary.order.contractor_alias?.trim() || copy.common.notSet;
  return `${workLabel} · ${contractor} · ${orderWithSummary.summary.accepted_qty}/${orderWithSummary.order.assigned_qty} ${orderWithSummary.order.unit}`;
}

/**
 * Root application coordinator for KaamGawah — Bolti Passbook.
 *
 * Manages persisted UI locale (`<html lang>` synced), non-blocking diagnostics,
 * live SQLite-backed orders/order-detail/summary state, explicit active-batch
 * switching, and the reusable `SharedDraftReview` workflow across all 4 tabs.
 */
export function App() {
  const route = useAppRoute();
  const [locale, setLocale] = useState<SupportedLocale>(() => readInitialLocale());
  const [authSession, setAuthSession] = useState<AuthSessionResponse | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [healthResult, setHealthResult] =
    useState<ApiResult<HealthResponse> | null>(null);
  const [capabilitiesResult, setCapabilitiesResult] =
    useState<ApiResult<CapabilitiesResponse> | null>(null);
  const [isCheckingDiagnostics, setIsCheckingDiagnostics] = useState<boolean>(true);
  const [_lastCheckedUtc, setLastCheckedUtc] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderWithSummary[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(true);
  const [ordersError, setOrdersError] = useState<ApiClientError | null>(null);

  const [activeOrderId, setActiveOrderId] = useState<string | null>(() =>
    readInitialActiveOrderId(),
  );
  const [orderDetail, setOrderDetail] = useState<OrderDetailResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<ApiClientError | null>(null);

  const [period, setPeriod] = useState<"all" | "today" | "this_month" | "custom">("all");
  const [fromDateIst, setFromDateIst] = useState<string>("");
  const [toDateIst, setToDateIst] = useState<string>("");
  const [summaryResult, setSummaryResult] =
    useState<ApiResult<WorkspaceSummaryResponse> | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);

  const [draftSession, setDraftSession] = useState<DraftSessionInput | null>(null);
  const [isBatchSwitcherOpen, setIsBatchSwitcherOpen] = useState<boolean>(false);
  const [lastSavedBanner, setLastSavedBanner] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine !== false,
  );
  const [showConnectivityHint, setShowConnectivityHint] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const diagnosticsAbortRef = useRef<AbortController | null>(null);
  const ordersAbortRef = useRef<AbortController | null>(null);
  const detailAbortRef = useRef<AbortController | null>(null);
  const summaryAbortRef = useRef<AbortController | null>(null);
  const latestLocaleRef = useRef<SupportedLocale>(locale);
  const hasManualLocaleChangeRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = getDocumentLang(locale);
    }
    persistLocale(locale);
  }, [locale]);

  useEffect(() => {
    persistActiveOrderId(activeOrderId);
  }, [activeOrderId]);

  const refreshDiagnostics = useCallback((): void => {
    diagnosticsAbortRef.current?.abort();
    const controller = new AbortController();
    diagnosticsAbortRef.current = controller;
    setIsCheckingDiagnostics(true);

    void Promise.all([
      fetchHealth(controller.signal),
      fetchCapabilities(controller.signal),
    ]).then(([nextHealth, nextCapabilities]) => {
      if (
        controller.signal.aborted ||
        diagnosticsAbortRef.current !== controller
      ) {
        return;
      }
      if (
        (!nextHealth.ok && nextHealth.error.kind === "aborted") ||
        (!nextCapabilities.ok && nextCapabilities.error.kind === "aborted")
      ) {
        return;
      }
      setHealthResult(nextHealth);
      setCapabilitiesResult(nextCapabilities);
      setIsCheckingDiagnostics(false);
      setLastCheckedUtc(new Date().toISOString());
    });
  }, []);

  const refreshOrders = useCallback((): Promise<OrderWithSummary[]> => {
    ordersAbortRef.current?.abort();
    const controller = new AbortController();
    ordersAbortRef.current = controller;
    setIsLoadingOrders(true);
    setOrdersError(null);

    return fetchOrders({ status: "all", signal: controller.signal }).then((result) => {
      if (controller.signal.aborted || ordersAbortRef.current !== controller) {
        return [];
      }
      if (!result.ok && result.error.kind === "aborted") {
        return [];
      }
      setIsLoadingOrders(false);
      if (!result.ok) {
        setOrdersError(result.error);
        return [];
      }
      const nextOrders = result.data.orders;
      setOrders(nextOrders);
      setActiveOrderId((prev) => {
        if (prev && nextOrders.some((item) => item.order.id === prev)) {
          return prev;
        }
        const firstActive = nextOrders.find((item) => item.order.status === "active");
        return firstActive?.order.id ?? nextOrders[0]?.order.id ?? null;
      });
      return nextOrders;
    });
  }, []);

  const refreshSummary = useCallback(
    (
      targetPeriod = period,
      targetFrom = fromDateIst,
      targetTo = toDateIst,
    ): Promise<void> => {
      summaryAbortRef.current?.abort();
      const controller = new AbortController();
      summaryAbortRef.current = controller;
      setIsLoadingSummary(true);

      return fetchWorkspaceSummary({
        period: targetPeriod,
        fromDateIst: targetPeriod === "custom" && targetFrom ? targetFrom : undefined,
        toDateIst: targetPeriod === "custom" && targetTo ? targetTo : undefined,
        signal: controller.signal,
      }).then((result) => {
        if (controller.signal.aborted || summaryAbortRef.current !== controller) {
          return;
        }
        if (!result.ok && result.error.kind === "aborted") {
          return;
        }
        setSummaryResult(result);
        setIsLoadingSummary(false);
      });
    },
    [period, fromDateIst, toDateIst],
  );

  const selectedDetailOrderId = useMemo(() => {
    if (route.tab === "work" && route.orderId) {
      return route.orderId;
    }
    return activeOrderId;
  }, [route.tab, route.orderId, activeOrderId]);

  const refreshOrderDetail = useCallback((targetId: string | null): Promise<void> => {
    detailAbortRef.current?.abort();
    if (!targetId) {
      setOrderDetail(null);
      setDetailError(null);
      setIsLoadingDetail(false);
      return Promise.resolve();
    }
    const controller = new AbortController();
    detailAbortRef.current = controller;
    setIsLoadingDetail(true);
    setDetailError(null);

    return fetchOrderDetail(targetId, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted || detailAbortRef.current !== controller) {
        return;
      }
      if (!result.ok && result.error.kind === "aborted") {
        return;
      }
      setIsLoadingDetail(false);
      if (!result.ok) {
        setOrderDetail(null);
        setDetailError(result.error);
        return;
      }
      setOrderDetail(result.data);
      setDetailError(null);
    });
  }, []);

  const refreshWorkspace = useCallback(async (): Promise<void> => {
    const nextOrders = await refreshOrders();
    await refreshSummary(period, fromDateIst, toDateIst);
    const targetId =
      route.tab === "work" && route.orderId
        ? route.orderId
        : activeOrderId && nextOrders.some((item) => item.order.id === activeOrderId)
          ? activeOrderId
          : nextOrders[0]?.order.id ?? null;
    await refreshOrderDetail(targetId);
  }, [
    refreshOrders,
    refreshSummary,
    refreshOrderDetail,
    period,
    fromDateIst,
    toDateIst,
    route.tab,
    route.orderId,
    activeOrderId,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    async function bootstrapSession() {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("clear_local") === "1") {
          try {
            window.localStorage.clear();
          } catch {
            // Ignore private-storage restrictions.
          }
          await Promise.all([clearAllPendingAudioItems(), clearAppShellCaches()]);
          window.history.replaceState(null, "", "/");
        }
      }
      const res = await fetchAuthSession(undefined, controller.signal);
      if (controller.signal.aborted) {
        return;
      }
      if (res.ok) {
        setAuthSession(res.data);
        const prefLoc = res.data.active_profile?.preferred_locale;
        if (!hasManualLocaleChangeRef.current && prefLoc && isSupportedLocale(prefLoc)) {
          latestLocaleRef.current = prefLoc;
          setLocale(prefLoc);
        }
      }
      setIsLoadingAuth(false);
    }

    void bootstrapSession();
    refreshDiagnostics();
    void refreshOrders();
    return () => {
      controller.abort();
      diagnosticsAbortRef.current?.abort();
      ordersAbortRef.current?.abort();
      detailAbortRef.current?.abort();
      summaryAbortRef.current?.abort();
    };
  }, [refreshDiagnostics, refreshOrders]);

  useEffect(() => {
    void refreshSummary(period, fromDateIst, toDateIst);
  }, [period, fromDateIst, toDateIst, refreshSummary]);

  useEffect(() => {
    if (isLoadingOrders) {
      return;
    }
    const targetId = selectedDetailOrderId;
    if (!targetId) {
      void refreshOrderDetail(null);
      return;
    }
    const existsInOrders = orders.some((item) => item.order.id === targetId);
    if (!existsInOrders) {
      void refreshOrderDetail(null);
      return;
    }
    if (route.tab === "work" && route.orderId && route.orderId !== activeOrderId) {
      setActiveOrderId(route.orderId);
    }
    void refreshOrderDetail(targetId);
  }, [
    isLoadingOrders,
    route.tab,
    route.orderId,
    selectedDetailOrderId,
    activeOrderId,
    orders,
    refreshOrderDetail,
  ]);

  const activeOrder = useMemo(
    () => orders.find((item) => item.order.id === activeOrderId) ?? null,
    [orders, activeOrderId],
  );

  const activeBatchLabel = useMemo(
    () => formatActiveBatchStripLabel(activeOrder, locale),
    [activeOrder, locale],
  );
  const hasDemoOrders = useMemo(
    () => orders.some((item) => item.order.is_demo_seed),
    [orders],
  );
  const activeOrderEvents = useMemo(
    () =>
      orderDetail && activeOrder && orderDetail.order.id === activeOrder.order.id
        ? orderDetail.events
        : [],
    [orderDetail, activeOrder],
  );

  function handleNavigate(tab: PrimaryTab): void {
    navigateTo(ROUTE_PATHS[tab]);
  }

  function handleLocaleChange(nextLocale: SupportedLocale): void {
    hasManualLocaleChangeRef.current = true;
    latestLocaleRef.current = nextLocale;
    setLocale(nextLocale);
    setLastSavedBanner(null);
    if (authSession?.authenticated) {
      void updateActivePreferences({ preferred_locale: nextLocale }).then((res) => {
        if (latestLocaleRef.current !== nextLocale) {
          return;
        }
        if (res.ok) {
          setAuthSession(res.data);
        }
      });
    }
  }

  async function handleAuthenticated(
    session: AuthSessionResponse,
    _loadedDemo = false,
  ): Promise<void> {
    setAuthSession(session);
    const prefLoc = session.active_profile?.preferred_locale;
    if (prefLoc && isSupportedLocale(prefLoc)) {
      latestLocaleRef.current = prefLoc;
      setLocale(prefLoc);
    }
    await refreshWorkspace();
    navigateTo(ROUTE_PATHS.speak, { replace: true });
  }

  async function handleLogout(): Promise<void> {
    const res = await logoutWorkerProfile();
    if (res.ok) {
      setAuthSession(res.data);
    } else {
      setAuthSession((prev) =>
        prev ? { ...prev, authenticated: false, active_profile: null } : null,
      );
    }
    setDraftSession(null);
    setIsBatchSwitcherOpen(false);
    setLastSavedBanner(null);
    navigateTo(ROUTE_PATHS.speak, { replace: true });
  }

  function handleSelectOrder(orderId: string): void {
    setActiveOrderId(orderId);
    if (route.tab === "work") {
      navigateTo(buildWorkOrderPath(orderId));
    }
  }

  function handlePeriodChange(
    nextPeriod: "all" | "today" | "this_month" | "custom",
    nextFrom?: string,
    nextTo?: string,
  ): void {
    setPeriod(nextPeriod);
    if (nextFrom !== undefined) {
      setFromDateIst(nextFrom);
    }
    if (nextTo !== undefined) {
      setToDateIst(nextTo);
    }
  }

  async function handleResetDemo(
    seedMode: "empty" | "canonical_demo",
  ): Promise<ApiResult<DemoResetResponse>> {
    const result = await resetDemoWorkspace(seedMode);
    if (result.ok) {
      const nextSeededId = result.data.seeded_order_id;
      setActiveOrderId(nextSeededId);
      setOrderDetail(null);
      setLastSavedBanner(null);
      await refreshOrders();
      await refreshSummary(period, fromDateIst, toDateIst);
      await refreshOrderDetail(nextSeededId);
      if (route.tab === "work" && !nextSeededId) {
        navigateTo(ROUTE_PATHS.work);
      }
    }
    return result;
  }

  async function handleDeleteEvent(
    eventId: string,
    expectedOrderVersion: number,
  ): Promise<ApiResult<DeleteEventResponse>> {
    const result = await deleteEvent(eventId, expectedOrderVersion);
    if (result.ok) {
      setLastSavedBanner(getPassbookCopy(locale).common.savedBadge);
      await refreshOrders();
      await refreshSummary(period, fromDateIst, toDateIst);
      await refreshOrderDetail(result.data.order.id);
    }
    return result;
  }

  async function handleDeleteOrder(
    orderId: string,
    expectedOrderVersion: number,
  ): Promise<ApiResult<DeleteOrderResponse>> {
    const result = await deleteOrder(orderId, expectedOrderVersion);
    if (result.ok) {
      setLastSavedBanner(getPassbookCopy(locale).common.savedBadge);
      if (activeOrderId === orderId) {
        setActiveOrderId(null);
      }
      setOrderDetail(null);
      if (route.tab === "work") {
        navigateTo(ROUTE_PATHS.work);
      }
      await refreshWorkspace();
    }
    return result;
  }

  function handleDraftSaved(result: {
    order: OrderHeader;
    summary: OrderReconciliationSummary;
    warnings: WarningDTO[];
    message: string;
  }): void {
    setDraftSession(null);
    setActiveOrderId(result.order.id);
    setOrderDetail((prev) =>
      prev && prev.order.id === result.order.id
        ? { ...prev, order: result.order, summary: result.summary }
        : prev,
    );
    const warningSuffix =
      result.warnings.length > 0
        ? ` — ${result.warnings.map((w) => w.message).join(" ")}`
        : "";
    setLastSavedBanner(`${result.message}${warningSuffix}`);
    void refreshOrders().then(() => refreshOrderDetail(result.order.id));
    void refreshSummary(period, fromDateIst, toDateIst);
  }

  function renderActiveScreen() {
    switch (route.tab) {
      case "speak":
        return (
          <SpeakHomeScreen
            locale={locale}
            onLocaleChange={handleLocaleChange}
            onNavigateTab={handleNavigate}
            workerName={authSession?.active_profile?.name ?? null}
            healthResult={healthResult}
            capabilitiesResult={capabilitiesResult}
            isCheckingDiagnostics={isCheckingDiagnostics}
            onRefreshDiagnostics={refreshDiagnostics}
            orders={orders}
            activeOrder={activeOrder}
            recentEvents={activeOrderEvents}
            isLoadingOrders={isLoadingOrders}
            ordersError={ordersError}
            onOpenDraft={setDraftSession}
            onResetDemo={handleResetDemo}
            onSwitchBatch={() => setIsBatchSwitcherOpen(true)}
            onDraftSaved={handleDraftSaved}
            onRefreshWorkspace={refreshWorkspace}
          />
        );
      case "work":
        return (
          <WorkPassbookScreen
            locale={locale}
            orderId={route.orderId}
            orders={orders}
            activeOrderId={activeOrderId}
            orderDetail={orderDetail}
            isLoadingOrders={isLoadingOrders}
            isLoadingDetail={isLoadingDetail}
            ordersError={ordersError}
            detailError={detailError}
            onSelectOrder={handleSelectOrder}
            onRefresh={() => {
              void refreshWorkspace();
            }}
            onOpenDraft={setDraftSession}
            onResetDemo={handleResetDemo}
            onDeleteEvent={handleDeleteEvent}
            onDeleteOrder={handleDeleteOrder}
          />
        );
      case "earnings":
        return (
          <EarningsScreen
            locale={locale}
            summaryResult={summaryResult}
            isLoadingSummary={isLoadingSummary}
            period={period}
            fromDateIst={fromDateIst}
            toDateIst={toDateIst}
            onPeriodChange={handlePeriodChange}
            onRefreshSummary={() => {
              void refreshSummary(period, fromDateIst, toDateIst);
            }}
            orders={orders}
          />
        );
      case "settings":
        return (
          <SettingsScreen
            locale={locale}
            onLocaleChange={handleLocaleChange}
            workerProfile={authSession?.active_profile ?? null}
            capabilitiesResult={capabilitiesResult}
            onSessionUpdated={setAuthSession}
            onLogout={handleLogout}
            onResetDemo={handleResetDemo}
            onRefreshWorkspace={refreshWorkspace}
          />
        );
    }
  }

  const resilienceCopy = getResilienceCopy(locale);
  const passbookCopy = getPassbookCopy(locale);

  if (isLoadingAuth) {
    return (
      <div
        lang={getDocumentLang(locale)}
        translate="no"
        className="notranslate"
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "var(--kg-space-6)",
          backgroundColor: "var(--kg-bg)",
          color: "var(--kg-ink)",
        }}
      >
        <div
          className="kg-skeleton"
          role="status"
          aria-busy="true"
          style={{
            width: "100%",
            maxWidth: "28rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "var(--kg-space-4) var(--kg-space-5)",
            color: "var(--kg-ink-muted)",
            fontWeight: 600,
            textAlign: "center",
          }}
        >
          {passbookCopy.common.loading}
        </div>
      </div>
    );
  }

  if (authSession && !authSession.authenticated) {
    return (
      <LoginScreen
        locale={locale}
        onLocaleChange={handleLocaleChange}
        savedProfiles={authSession.saved_profiles}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const _unusedActiveBatchLabel = activeBatchLabel;
  void _unusedActiveBatchLabel;

  return (
    <div lang={getDocumentLang(locale)} translate="no" className="notranslate">
      <AppShell
        activeTab={route.tab}
        locale={locale}
        onLocaleChange={handleLocaleChange}
        onNavigate={handleNavigate}
        workerName={authSession?.active_profile?.name ?? null}
        workerProfile={authSession?.active_profile ?? null}
        onSessionUpdated={setAuthSession}
        onLogout={handleLogout}
        hasDemoOrders={hasDemoOrders}
        isModalOpen={draftSession !== null || isBatchSwitcherOpen}
        orders={orders}
        onOpenOrder={(id) => {
          handleSelectOrder(id);
          navigateTo(buildWorkOrderPath(id));
        }}
      >
        <div role="status" aria-live="polite" aria-atomic="true">
          {lastSavedBanner ? (
            <div className="kg-saved-banner" style={{ marginBottom: "var(--kg-space-4)" }}>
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
                onClick={() => setLastSavedBanner(null)}
              >
                <span>{passbookCopy.draftReview.dismissSuccessAction}</span>
              </button>
            </div>
          ) : null}
        </div>

        {!isOnline ? (
          <div className="kg-offline-banner" role="alert" style={{ marginBottom: "var(--kg-space-4)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--kg-space-2)" }}>
              <AlertTriangleIcon size={20} />
              <div>
                <strong>{resilienceCopy.connectivity.offlineTitle}</strong>
                <p className="kg-field-hint" style={{ color: "inherit" }}>
                  {resilienceCopy.connectivity.offlineBody}
                </p>
              </div>
            </div>
          </div>
        ) : showConnectivityHint ? (
          <div
            className="kg-card"
            role="status"
            style={{
              marginBottom: "var(--kg-space-4)",
              padding: "var(--kg-space-3) var(--kg-space-4)",
              display: "flex",
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--kg-space-2)",
            }}
          >
            <p className="kg-field-hint" style={{ flex: "1 1 16rem", color: "var(--kg-ink)" }}>
              <InfoIcon size={16} /> {resilienceCopy.connectivity.firstVisitStorageNote}
            </p>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={() => setShowConnectivityHint(false)}
            >
              <span>{passbookCopy.common.close}</span>
            </button>
          </div>
        ) : null}

        <Suspense
          fallback={
            <div className="kg-skeleton" role="status" aria-busy="true">
              {passbookCopy.common.loading}
            </div>
          }
        >
          {renderActiveScreen()}
        </Suspense>
      </AppShell>

      <Suspense fallback={null}>
        <BatchSwitcherModal
          isOpen={isBatchSwitcherOpen}
          locale={locale}
          orders={orders}
          activeOrderId={activeOrderId}
          onSelectOrder={(orderId) => {
            setIsBatchSwitcherOpen(false);
            handleSelectOrder(orderId);
          }}
          onCreateNewBatch={() => {
            setIsBatchSwitcherOpen(false);
            setDraftSession({ preset: "create_order" });
          }}
          onClose={() => setIsBatchSwitcherOpen(false)}
        />

        {draftSession ? (
          <SharedDraftReview
            locale={locale}
            orders={orders}
            activeOrder={activeOrder}
            session={draftSession}
            onSaved={handleDraftSaved}
            onRefreshWorkspace={refreshWorkspace}
            onCancel={() => setDraftSession(null)}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
