import { useEffect, useState } from "react";

/** Four primary destinations defined in `docs/design-system.md` section 4.1. */
export type PrimaryTab = "speak" | "work" | "earnings" | "settings";

/** Parsed SPA route state for KaamGawah History API navigation. */
export interface AppRoute {
  tab: PrimaryTab;
  pathname: string;
  orderId: string | null;
  isFallback: boolean;
}

/** Optional navigation behavior flags for `navigateTo`. */
export interface NavigateOptions {
  replace?: boolean;
}

/** Canonical top-level path constants for primary tabs. */
export const ROUTE_PATHS: Record<PrimaryTab, string> = {
  speak: "/",
  work: "/work",
  earnings: "/earnings",
  settings: "/settings",
};

const routeListeners = new Set<() => void>();

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function normalizePathname(rawPathname: string): string {
  const pathOnly = rawPathname.split(/[?#]/, 1)[0] ?? "/";
  const trimmed = pathOnly.trim();
  if (trimmed.length === 0) {
    return "/";
  }
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

function getCurrentPathname(): string {
  if (typeof window === "undefined") {
    return "/";
  }
  return window.location.pathname;
}

function routesEqual(left: AppRoute, right: AppRoute): boolean {
  return (
    left.tab === right.tab &&
    left.pathname === right.pathname &&
    left.orderId === right.orderId &&
    left.isFallback === right.isFallback
  );
}

function notifyRouteListeners(): void {
  routeListeners.forEach((listener) => {
    listener();
  });
}

/** Builds a canonical `/work/:id` route path for a batch order identifier. */
export function buildWorkOrderPath(orderId: string): string {
  return `/work/${encodeURIComponent(orderId.trim())}`;
}

/**
 * Parses a client pathname into a supported `AppRoute`.
 *
 * Supports `/`, `/work`, `/work/:id`, `/earnings`, and `/settings`, falling
 * back cleanly to the `"speak"` landing view for unrecognized SPA paths.
 */
export function parseRoute(pathname: string): AppRoute {
  const normalized = normalizePathname(pathname);

  if (normalized === "/") {
    return { tab: "speak", pathname: "/", orderId: null, isFallback: false };
  }
  if (normalized === "/work") {
    return { tab: "work", pathname: "/work", orderId: null, isFallback: false };
  }
  if (normalized === "/earnings") {
    return { tab: "earnings", pathname: "/earnings", orderId: null, isFallback: false };
  }
  if (normalized === "/settings") {
    return { tab: "settings", pathname: "/settings", orderId: null, isFallback: false };
  }

  if (normalized.startsWith("/work/")) {
    const rawSegment = normalized.slice("/work/".length);
    if (rawSegment.length > 0 && !rawSegment.includes("/")) {
      const orderId = safeDecodeSegment(rawSegment).trim();
      if (orderId.length > 0) {
        return {
          tab: "work",
          pathname: buildWorkOrderPath(orderId),
          orderId,
          isFallback: false,
        };
      }
    }
  }

  return { tab: "speak", pathname: "/", orderId: null, isFallback: true };
}

/**
 * Navigates to an in-app path via History API without triggering a full reload.
 *
 * Rejects cross-origin targets and notifies subscribed `useAppRoute()` hooks.
 */
export function navigateTo(path: string, options?: NavigateOptions): void {
  if (typeof window === "undefined") {
    return;
  }

  const trimmed = path.trim();
  const candidate = trimmed.length === 0 ? "/" : trimmed.startsWith("/") ? trimmed : `/${trimmed}`;

  let targetUrl: URL;
  try {
    targetUrl = new URL(candidate, window.location.origin);
  } catch {
    return;
  }

  if (targetUrl.origin !== window.location.origin) {
    return;
  }

  const nextRelativeUrl = `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`;
  const currentRelativeUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextRelativeUrl !== currentRelativeUrl) {
    if (options?.replace) {
      window.history.replaceState(null, "", nextRelativeUrl);
    } else {
      window.history.pushState(null, "", nextRelativeUrl);
    }
  }

  notifyRouteListeners();
}

/**
 * React hook returning the active parsed `AppRoute`, synced with `popstate`
 * browser navigation and programmatic `navigateTo` calls.
 */
export function useAppRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(getCurrentPathname()),
  );

  useEffect(() => {
    const syncRoute = (): void => {
      const next = parseRoute(getCurrentPathname());
      setRoute((prev) => (routesEqual(prev, next) ? prev : next));
    };

    syncRoute();

    window.addEventListener("popstate", syncRoute);
    routeListeners.add(syncRoute);

    return () => {
      window.removeEventListener("popstate", syncRoute);
      routeListeners.delete(syncRoute);
    };
  }, []);

  return route;
}
