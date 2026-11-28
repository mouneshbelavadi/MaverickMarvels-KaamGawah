/**
 * Minimal PWA service-worker registration and cache clearing helpers.
 *
 * App-shell caching keeps static assets available cleanly without caching
 * financial API mutations or claiming offline transcription capability.
 */

export interface ServiceWorkerStatus {
  supported: boolean;
  registered: boolean;
}

/**
 * Registers `/sw.js` in secure browser contexts without blocking UI mount.
 */
export async function registerAppShellWorker(): Promise<ServiceWorkerStatus> {
  if (
    typeof window === "undefined" ||
    !window.isSecureContext ||
    !("serviceWorker" in navigator)
  ) {
    return { supported: false, registered: false };
  }

  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return { supported: true, registered: true };
  } catch {
    return { supported: true, registered: false };
  }
}

/**
 * Clears versioned `kaamgawah-shell-*` CacheStorage entries cleanly for privacy resets.
 */
export async function clearAppShellCaches(): Promise<number> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return 0;
  }
  try {
    const keys = await window.caches.keys();
    const targetKeys = keys.filter((key) => key.startsWith("kaamgawah-shell-"));
    await Promise.all(targetKeys.map((key) => window.caches.delete(key)));
    return targetKeys.length;
  } catch {
    return 0;
  }
}

