/**
 * Bounded IndexedDB pending audio queue for KaamGawah — Bolti Passbook.
 *
 * Queued items represent strictly pending raw input (never confirmed work or
 * earned money). Persistence requires explicit worker consent, enforces a
 * 5 MiB payload ceiling and 7-day retention window, and uses in-memory
 * tombstones to prevent deleted items from resurrecting during in-flight
 * upload retries.
 */

import type { SupportedLocale } from "../i18n/strings.ts";
import { MAX_AUDIO_BYTES } from "./audioRecorder.ts";

/** Number of days pending offline audio items are retained before purge. */
export const PENDING_RETENTION_DAYS = 7;

/** IndexedDB database name for offline pending audio queue. */
export const PENDING_DB_NAME = "kaamgawah_pending_v1";

/** IndexedDB object store name for pending audio records. */
export const PENDING_STORE_NAME = "pending_audio";

const PENDING_DB_VERSION = 1;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Processing lifecycle state for a queued pending audio capture. */
export type PendingAudioItemState =
  | "pending_offline"
  | "ready_for_retry"
  | "uploading"
  | "manual_transcript_required"
  | "failed";

/**
 * Pending offline voice input item stored in IndexedDB.
 * Contains strictly pending capture metadata/audio — never money or earnings.
 */
export interface PendingAudioItem {
  id: string;
  locale: SupportedLocale;
  orderId: string | null;
  orderLabel: string | null;
  captureDateIst: string;
  createdAtUtc: string;
  expiresAtUtc: string;
  mimeType: string;
  durationMs: number;
  byteSize: number;
  audioBlob: Blob | null;
  transcriptDraft: string;
  state: PendingAudioItemState;
  retryCount: number;
  lastError: string | null;
  consentedToPersist: boolean;
}

/** Updatable fields for an existing pending audio queue item. */
export type PendingAudioItemPatch = Partial<
  Omit<PendingAudioItem, "id" | "createdAtUtc">
>;

/** Normalized error codes emitted by pending queue operations. */
export type PendingQueueErrorCode =
  | "indexeddb_unavailable"
  | "consent_required"
  | "payload_too_large"
  | "invalid_item"
  | "quota_exceeded"
  | "storage_error";

/** Browser storage quota snapshot reported by `navigator.storage.estimate`. */
export interface StorageQuotaEstimate {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  remainingBytes: number | null;
  percentUsed: number | null;
}

/** Typed error raised by IndexedDB pending queue helpers. */
export class PendingQueueError extends Error {
  readonly code: PendingQueueErrorCode;

  constructor(code: PendingQueueErrorCode, message: string) {
    super(message);
    this.name = "PendingQueueError";
    this.code = code;
  }
}

/**
 * In-memory tombstone set tracking IDs deleted by the worker or purged for
 * retention, preventing in-flight uploads from resurrecting deleted entries.
 */
const deletedIds = new Set<string>();

/**
 * Returns `true` if `id` was deleted or purged during the current session.
 */
export function isPendingItemDeleted(id: string): boolean {
  return deletedIds.has(id);
}

/**
 * Computes an ISO-8601 UTC expiry timestamp `retentionDays` after `createdAtUtc`.
 */
export function computePendingExpiryUtc(
  createdAtUtc: string,
  retentionDays: number = PENDING_RETENTION_DAYS,
): string {
  const baseMs = Date.parse(createdAtUtc);
  const startMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  return new Date(startMs + retentionDays * MS_PER_DAY).toISOString();
}

/**
 * Normalizes IndexedDB and validation exceptions into `PendingQueueError`.
 */
export function normalizePendingQueueError(error: unknown): PendingQueueError {
  if (error instanceof PendingQueueError) {
    return error;
  }

  const name =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name ?? "")
      : "";
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : "";

  if (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED"
  ) {
    return new PendingQueueError(
      "quota_exceeded",
      message ||
        "Browser offline storage is full. Please delete old recordings or enter text manually.",
    );
  }

  return new PendingQueueError(
    "storage_error",
    message || "Unable to access local offline queue storage.",
  );
}

/**
 * Queries `navigator.storage?.estimate?.()` to report best-effort browser
 * storage availability without throwing when unsupported.
 */
export async function estimateStorageQuota(): Promise<StorageQuotaEstimate> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== "function"
  ) {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      remainingBytes: null,
      percentUsed: null,
    };
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usageBytes =
      typeof estimate.usage === "number" && Number.isFinite(estimate.usage)
        ? Math.max(0, estimate.usage)
        : null;
    const quotaBytes =
      typeof estimate.quota === "number" && Number.isFinite(estimate.quota)
        ? Math.max(0, estimate.quota)
        : null;
    const remainingBytes =
      usageBytes !== null && quotaBytes !== null
        ? Math.max(0, quotaBytes - usageBytes)
        : null;
    const percentUsed =
      usageBytes !== null && quotaBytes !== null && quotaBytes > 0
        ? Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10)
        : null;

    return {
      supported: true,
      usageBytes,
      quotaBytes,
      remainingBytes,
      percentUsed,
    };
  } catch {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      remainingBytes: null,
      percentUsed: null,
    };
  }
}

function assertItemPersistable(item: PendingAudioItem): void {
  if (!item.consentedToPersist) {
    throw new PendingQueueError(
      "consent_required",
      "Worker consent is required before storing pending audio locally.",
    );
  }

  if (
    !item.id ||
    !Number.isFinite(item.byteSize) ||
    item.byteSize < 0 ||
    !Number.isFinite(item.durationMs) ||
    item.durationMs < 0
  ) {
    throw new PendingQueueError(
      "invalid_item",
      "Pending audio item is missing valid identifiers or size metadata.",
    );
  }

  if (
    item.byteSize > MAX_AUDIO_BYTES ||
    (item.audioBlob !== null && item.audioBlob.size > MAX_AUDIO_BYTES)
  ) {
    throw new PendingQueueError(
      "payload_too_large",
      "Audio clip exceeds the 5 MiB offline queue limit.",
    );
  }
}

function isItemExpired(item: PendingAudioItem, nowMs: number): boolean {
  const expiresMs = Date.parse(item.expiresAtUtc);
  if (Number.isFinite(expiresMs) && expiresMs <= nowMs) {
    return true;
  }

  const createdMs = Date.parse(item.createdAtUtc);
  if (!Number.isFinite(createdMs)) {
    return true;
  }

  return createdMs + PENDING_RETENTION_DAYS * MS_PER_DAY <= nowMs;
}

function openPendingDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new PendingQueueError(
        "indexeddb_unavailable",
        "Offline IndexedDB storage is not available in this browser.",
      ),
    );
  }

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(PENDING_DB_NAME, PENDING_DB_VERSION);
    } catch (error) {
      reject(normalizePendingQueueError(error));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PENDING_STORE_NAME)) {
        const store = db.createObjectStore(PENDING_STORE_NAME, {
          keyPath: "id",
        });
        store.createIndex("createdAtUtc", "createdAtUtc", { unique: false });
        store.createIndex("expiresAtUtc", "expiresAtUtc", { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
      };
      resolve(db);
    };

    request.onerror = () => {
      reject(normalizePendingQueueError(request.error));
    };

    request.onblocked = () => {
      reject(
        new PendingQueueError(
          "storage_error",
          "Offline storage is temporarily blocked by another open tab.",
        ),
      );
    };
  });
}

async function withStoreTransaction<T>(
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => Promise<T> | T,
): Promise<T> {
  const db = await openPendingDatabase();
  try {
    const tx = db.transaction(PENDING_STORE_NAME, mode);
    const store = tx.objectStore(PENDING_STORE_NAME);
    const txDone = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(normalizePendingQueueError(tx.error));
      tx.onabort = () => reject(normalizePendingQueueError(tx.error));
    });

    const result = await executor(store);
    await txDone;
    return result;
  } catch (error) {
    throw normalizePendingQueueError(error);
  } finally {
    db.close();
  }
}

function wrapRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(normalizePendingQueueError(request.error));
  });
}

/**
 * Persists a consent-gated pending audio item into IndexedDB.
 * Rejects if consent was not granted or `byteSize` exceeds 5 MiB.
 */
export async function savePendingAudioItem(
  item: PendingAudioItem,
): Promise<PendingAudioItem> {
  assertItemPersistable(item);

  const normalizedItem: PendingAudioItem = {
    ...item,
    expiresAtUtc:
      item.expiresAtUtc || computePendingExpiryUtc(item.createdAtUtc),
  };

  await withStoreTransaction("readwrite", async (store) => {
    await wrapRequest(store.put(normalizedItem));
  });

  return normalizedItem;
}

/**
 * Lists active pending audio items from IndexedDB, automatically purging any
 * items expired past `PENDING_RETENTION_DAYS` (7 days) or marked deleted.
 */
export async function listPendingAudioItems(): Promise<PendingAudioItem[]> {
  const nowMs = Date.now();

  const activeItems = await withStoreTransaction("readwrite", async (store) => {
    const allItems = await wrapRequest(
      store.getAll() as IDBRequest<PendingAudioItem[]>,
    );
    const retained: PendingAudioItem[] = [];

    for (const item of allItems) {
      if (deletedIds.has(item.id)) {
        await wrapRequest(store.delete(item.id));
        continue;
      }

      if (isItemExpired(item, nowMs)) {
        deletedIds.add(item.id);
        await wrapRequest(store.delete(item.id));
        continue;
      }

      retained.push(item);
    }

    return retained;
  });

  return activeItems.sort((a, b) =>
    b.createdAtUtc.localeCompare(a.createdAtUtc),
  );
}

/**
 * Updates an existing pending audio item in IndexedDB.
 * Returns `null` if `id` does not exist or was deleted while an upload was
 * in flight, preventing deleted-item resurrection.
 */
export async function updatePendingAudioItem(
  id: string,
  patch: PendingAudioItemPatch,
): Promise<PendingAudioItem | null> {
  if (deletedIds.has(id)) {
    return null;
  }

  const result = await withStoreTransaction("readwrite", async (store) => {
    if (deletedIds.has(id)) {
      return null;
    }

    const existing = await wrapRequest(
      store.get(id) as IDBRequest<PendingAudioItem | undefined>,
    );

    if (!existing || deletedIds.has(id)) {
      return null;
    }

    const updated: PendingAudioItem = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAtUtc: existing.createdAtUtc,
    };

    assertItemPersistable(updated);

    if (deletedIds.has(id)) {
      return null;
    }

    await wrapRequest(store.put(updated));
    return updated;
  });

  return deletedIds.has(id) ? null : result;
}

/**
 * Marks `id` in the in-memory tombstone set immediately and deletes it from
 * IndexedDB so any concurrent in-flight upload cannot re-insert it.
 */
export async function deletePendingAudioItem(id: string): Promise<void> {
  deletedIds.add(id);

  await withStoreTransaction("readwrite", async (store) => {
    await wrapRequest(store.delete(id));
  });
}

/**
 * Tombstones all existing queued IDs and clears the entire IndexedDB store.
 */
export async function clearAllPendingAudioItems(): Promise<void> {
  await withStoreTransaction("readwrite", async (store) => {
    const keys = await wrapRequest(store.getAllKeys());
    for (const key of keys) {
      if (typeof key === "string") {
        deletedIds.add(key);
      }
    }
    await wrapRequest(store.clear());
  });
}
