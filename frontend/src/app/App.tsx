import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchCapabilities,
  fetchHealth,
  type ApiResult,
  type CapabilitiesResponse,
  type HealthResponse,
} from "../api/client";
import { AppShell } from "../components/AppShell";
import {
  DEFAULT_LOCALE,
  getDocumentLang,
  isSupportedLocale,
  type SupportedLocale,
} from "../i18n/strings";
import { EarningsScreen } from "../screens/EarningsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { SpeakHomeScreen } from "../screens/SpeakHomeScreen";
import { WorkPassbookScreen } from "../screens/WorkPassbookScreen";
import { navigateTo, ROUTE_PATHS, useAppRoute, type PrimaryTab } from "./router";

const LOCALE_STORAGE_KEY = "kaamgawah.locale";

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

/**
 * Root application coordinator for the KaamGawah M1 Foundation shell.
 *
 * Manages persisted UI locale (`<html lang>` synced), non-blocking `/api/health`
 * and `/api/capabilities` checks with `AbortController` cleanup, and SPA routing
 * across `Speak`, `Work`, `Earnings`, and `Settings`.
 */
export function App() {
  const route = useAppRoute();
  const [locale, setLocale] = useState<SupportedLocale>(() => readInitialLocale());
  const [healthResult, setHealthResult] =
    useState<ApiResult<HealthResponse> | null>(null);
  const [capabilitiesResult, setCapabilitiesResult] =
    useState<ApiResult<CapabilitiesResponse> | null>(null);
  const [isCheckingDiagnostics, setIsCheckingDiagnostics] = useState<boolean>(true);
  const [lastCheckedUtc, setLastCheckedUtc] = useState<string | null>(null);

  const activeRequestControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = getDocumentLang(locale);
    }
    persistLocale(locale);
  }, [locale]);

  const refreshDiagnostics = useCallback((): void => {
    activeRequestControllerRef.current?.abort();

    const controller = new AbortController();
    activeRequestControllerRef.current = controller;
    setIsCheckingDiagnostics(true);

    void Promise.all([
      fetchHealth(controller.signal),
      fetchCapabilities(controller.signal),
    ]).then(([nextHealth, nextCapabilities]) => {
      if (
        controller.signal.aborted ||
        activeRequestControllerRef.current !== controller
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

  useEffect(() => {
    refreshDiagnostics();
    return () => {
      activeRequestControllerRef.current?.abort();
      activeRequestControllerRef.current = null;
    };
  }, [refreshDiagnostics]);

  function handleNavigate(tab: PrimaryTab): void {
    navigateTo(ROUTE_PATHS[tab]);
  }

  function renderActiveScreen() {
    switch (route.tab) {
      case "speak":
        return (
          <SpeakHomeScreen
            locale={locale}
            onLocaleChange={setLocale}
            healthResult={healthResult}
            capabilitiesResult={capabilitiesResult}
            isCheckingDiagnostics={isCheckingDiagnostics}
            onRefreshDiagnostics={refreshDiagnostics}
          />
        );
      case "work":
        return (
          <WorkPassbookScreen locale={locale} orderId={route.orderId} />
        );
      case "earnings":
        return <EarningsScreen locale={locale} />;
      case "settings":
        return (
          <SettingsScreen
            locale={locale}
            onLocaleChange={setLocale}
            healthResult={healthResult}
            capabilitiesResult={capabilitiesResult}
            isCheckingDiagnostics={isCheckingDiagnostics}
            lastCheckedUtc={lastCheckedUtc}
            onRefreshDiagnostics={refreshDiagnostics}
          />
        );
    }
  }

  return (
    <AppShell
      activeTab={route.tab}
      locale={locale}
      onLocaleChange={setLocale}
      onNavigate={handleNavigate}
      activeBatchLabel={null}
    >
      {renderActiveScreen()}
    </AppShell>
  );
}
