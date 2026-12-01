import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  hasNetworkConnection,
  parseVoiceDraft,
  transcribeVoiceAudio,
  type ApiClientError,
  type ConfirmedOperation,
  type OrderWithSummary,
  type VoiceParseResponse,
} from "../api/client";
import { formatWorkTypeLabel, getPassbookCopy } from "../i18n/passbookCopy";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import { getStrings, type SupportedLocale } from "../i18n/strings";
import { formatIstDateLabel } from "../utils/format";
import {
  startAudioBlobCapture,
  type AudioCaptureResult,
  type AudioCaptureSession,
  type AudioConstraintDisclosure,
} from "../voice/audioRecorder";
import {
  computePendingExpiryUtc,
  deletePendingAudioItem,
  estimateStorageQuota,
  listPendingAudioItems,
  savePendingAudioItem,
  updatePendingAudioItem,
  type PendingAudioItem,
  type StorageQuotaEstimate,
} from "../voice/pendingQueue";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  MicIcon,
  ShieldIcon,
} from "./Icons";
import type { DraftFlowPreset, DraftSessionInput } from "./SharedDraftReview";
import { StatusBanner } from "./StatusBanner";

const CONFIRMED_OP_KINDS = new Set<ConfirmedOperation["kind"]>([
  "order_created",
  "progress_added",
  "delivery_classified",
  "payment_received",
  "payment_refunded",
  "expense_recorded",
  "work_time_recorded",
  "discrepancy_noted",
]);

const VOICE_CTA_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  backgroundColor: "var(--voice-primary)",
  color: "var(--primary-text)",
  borderColor: "var(--voice-primary)",
  borderRadius: "var(--radius-button)",
  fontFamily: "var(--font-primary)",
  fontWeight: 600,
};

const SECONDARY_BTN_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  backgroundColor: "var(--surface)",
  color: "var(--text-primary)",
  borderColor: "var(--kg-border-strong)",
  borderRadius: "var(--radius-button)",
  fontFamily: "var(--font-primary)",
};

const NEUTRAL_BTN_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  backgroundColor: "var(--secondary)",
  color: "var(--text-primary)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius-button)",
  fontFamily: "var(--font-primary)",
};

const DANGER_BTN_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  backgroundColor: "var(--danger-bg)",
  color: "var(--danger)",
  borderColor: "var(--kg-danger-border)",
  borderRadius: "var(--radius-button)",
  fontFamily: "var(--font-primary)",
  fontWeight: 600,
};

const DISABLED_BTN_STYLE: CSSProperties = {
  minHeight: "3rem",
  minWidth: "3rem",
  backgroundColor: "var(--secondary)",
  color: "var(--text-muted)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius-button)",
  fontFamily: "var(--font-primary)",
  cursor: "not-allowed",
};

const PENDING_PILL_STYLE: CSSProperties = {
  backgroundColor: "var(--warning-bg)",
  color: "var(--warning)",
  borderColor: "var(--kg-caution-border)",
  borderStyle: "dashed",
  fontFamily: "var(--font-primary)",
  fontWeight: 600,
};

function extractConfirmedOps(
  rawOps: Array<ConfirmedOperation | Record<string, unknown>> | undefined,
): ConfirmedOperation[] {
  if (!rawOps) {
    return [];
  }
  return rawOps.filter(
    (op): op is ConfirmedOperation =>
      typeof op === "object" &&
      op !== null &&
      "kind" in op &&
      typeof op.kind === "string" &&
      CONFIRMED_OP_KINDS.has(op.kind as ConfirmedOperation["kind"]),
  );
}

function intentToDraftPreset(
  intent: VoiceParseResponse["intent"],
  ops: ConfirmedOperation[],
): DraftFlowPreset {
  const firstKind = ops[0]?.kind;
  if (intent === "create_order" || firstKind === "order_created") {
    return "create_order";
  }
  if (intent === "record_delivery" || firstKind === "delivery_classified") {
    return "delivery_classified";
  }
  if (intent === "record_payment" || firstKind === "payment_received") {
    return "payment_received";
  }
  if (intent === "record_refund" || firstKind === "payment_refunded") {
    return "payment_refunded";
  }
  if (intent === "record_expense" || firstKind === "expense_recorded") {
    return "expense_recorded";
  }
  if (intent === "record_work_time" || firstKind === "work_time_recorded") {
    return "work_time_recorded";
  }
  if (intent === "note_discrepancy" || firstKind === "discrepancy_noted") {
    return "discrepancy_noted";
  }
  return "progress_expense_bundle";
}

function getTodayIstDateString(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface PendingQueuePanelProps {
  locale: SupportedLocale;
  orders: readonly OrderWithSummary[];
  activeOrder: OrderWithSummary | null;
  onOpenDraft: (session: DraftSessionInput) => void;
  onUseTranscriptForRedictation?: (transcript: string) => void;
}

/**
 * Visible IndexedDB Pending Audio Queue & Bounded Blob Recorder.
 *
 * Strictly labeled as Pending Input (NEVER saved earnings), asks explicit consent
 * before storing raw audio blobs, disallows duplicate in-flight upload triggers,
 * protects against delete-during-upload resurrection, and degrades honestly when
 * keyless browser mode has no server upload STT key (`503 PROVIDER_UNAVAILABLE`).
 */
export function PendingQueuePanel({
  locale,
  orders,
  activeOrder,
  onOpenDraft,
  onUseTranscriptForRedictation,
}: PendingQueuePanelProps) {
  const headingId = useId();
  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const copy = getResilienceCopy(locale);

  const [items, setItems] = useState<PendingAudioItem[]>([]);
  const [isRecordingClip, setIsRecordingClip] = useState<boolean>(false);
  const [recorderDisclosure, setRecorderDisclosure] =
    useState<AudioConstraintDisclosure | null>(null);
  const [pendingConsentCapture, setPendingConsentCapture] =
    useState<AudioCaptureResult | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [quotaInfo, setQuotaInfo] = useState<StorageQuotaEstimate | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const [typingId, setTypingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeUploadIds, setActiveUploadIds] = useState<Record<string, boolean>>({});
  const [queueNotice, setQueueNotice] = useState<string | null>(null);

  const captureSessionRef = useRef<AudioCaptureSession | null>(null);
  const uploadAbortMapRef = useRef<Map<string, AbortController>>(new Map());
  const inFlightUploadIdsRef = useRef<Set<string>>(new Set());

  async function reloadQueue(): Promise<void> {
    try {
      const [loaded, estimate] = await Promise.all([
        listPendingAudioItems(),
        estimateStorageQuota(),
      ]);
      setItems(loaded);
      setQuotaInfo(estimate);
    } catch {
      // Keep UI usable even if private browsing blocks IndexedDB.
    }
  }

  useEffect(() => {
    void reloadQueue();
    return () => {
      captureSessionRef.current?.cancel();
      captureSessionRef.current = null;
      uploadAbortMapRef.current.forEach((ctrl) => ctrl.abort());
      uploadAbortMapRef.current.clear();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (playingUrl) {
        URL.revokeObjectURL(playingUrl);
      }
    };
  }, [playingUrl]);

  function closePlaybackUrl(): void {
    if (playingUrl) {
      URL.revokeObjectURL(playingUrl);
    }
    setPlayingId(null);
    setPlayingUrl(null);
  }

  async function handleStartClipRecord(): Promise<void> {
    setRecorderError(null);
    setQueueNotice(null);
    setPendingConsentCapture(null);
    closePlaybackUrl();

    try {
      const session = await startAudioBlobCapture({
        onLimitReached: (_reason, limitedResult) => {
          setIsRecordingClip(false);
          captureSessionRef.current = null;
          setQueueNotice(copy.recorder.limitReachedNote);
          if (limitedResult) {
            setPendingConsentCapture(limitedResult);
          }
        },
        onError: (code, message) => {
          setIsRecordingClip(false);
          captureSessionRef.current = null;
          if (code === "not_allowed") {
            setRecorderError(copy.recorder.micPermissionDenied);
          } else if (code === "unsupported" || code === "insecure_context") {
            setRecorderError(copy.recorder.recorderUnsupported);
          } else if (code !== "aborted") {
            setRecorderError(message);
          }
        },
      });

      captureSessionRef.current = session;
      setRecorderDisclosure(session.constraints);
      setIsRecordingClip(true);
    } catch (err) {
      const recErr = err as { code?: string; message?: string };
      if (recErr.code === "not_allowed") {
        setRecorderError(copy.recorder.micPermissionDenied);
      } else if (recErr.code === "unsupported" || recErr.code === "insecure_context") {
        setRecorderError(copy.recorder.recorderUnsupported);
      } else {
        setRecorderError(recErr.message || copy.recorder.recorderUnsupported);
      }
    }
  }

  async function handleStopClipRecord(): Promise<void> {
    const session = captureSessionRef.current;
    captureSessionRef.current = null;
    setIsRecordingClip(false);
    if (!session) {
      return;
    }
    try {
      const result = await session.stop();
      if (result) {
        setPendingConsentCapture(result);
      }
    } catch (err) {
      setRecorderError(
        err instanceof Error ? err.message : copy.recorder.recorderUnsupported,
      );
    }
  }

  function handleCancelClipRecord(): void {
    captureSessionRef.current?.cancel();
    captureSessionRef.current = null;
    setIsRecordingClip(false);
    setPendingConsentCapture(null);
  }

  async function handleSaveWithConsent(): Promise<void> {
    if (!pendingConsentCapture) {
      return;
    }
    const nowIso = new Date().toISOString();
    const orderLabel = activeOrder
      ? `${formatWorkTypeLabel(activeOrder.order.work_type, locale)} · ${activeOrder.order.contractor_alias || passbookCopy.common.notSet}`
      : null;

    const item: PendingAudioItem = {
      id: `pend_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      locale,
      orderId: activeOrder?.order.id ?? null,
      orderLabel,
      captureDateIst: getTodayIstDateString(),
      createdAtUtc: nowIso,
      expiresAtUtc: computePendingExpiryUtc(nowIso),
      mimeType: pendingConsentCapture.mimeType,
      durationMs: pendingConsentCapture.durationMs,
      byteSize: pendingConsentCapture.byteSize,
      audioBlob: pendingConsentCapture.blob,
      transcriptDraft: "",
      state: hasNetworkConnection() ? "ready_for_retry" : "pending_offline",
      retryCount: 0,
      lastError: null,
      consentedToPersist: true,
    };

    try {
      await savePendingAudioItem(item);
      setPendingConsentCapture(null);
      await reloadQueue();
    } catch (err) {
      setRecorderError(
        err instanceof Error ? err.message : copy.recorder.recorderUnsupported,
      );
    }
  }

  function handlePlayClip(item: PendingAudioItem): void {
    if (playingId === item.id) {
      closePlaybackUrl();
      return;
    }
    if (!item.audioBlob) {
      return;
    }
    closePlaybackUrl();
    const url = URL.createObjectURL(item.audioBlob);
    setPlayingId(item.id);
    setPlayingUrl(url);
  }

  async function handleDeleteClip(id: string): Promise<void> {
    if (playingId === id) {
      closePlaybackUrl();
    }
    const activeAbort = uploadAbortMapRef.current.get(id);
    if (activeAbort) {
      activeAbort.abort();
      uploadAbortMapRef.current.delete(id);
    }
    inFlightUploadIdsRef.current.delete(id);
    setActiveUploadIds((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setConfirmDeleteId(null);
    await deletePendingAudioItem(id);
    await reloadQueue();
  }

  async function handleRetryTranscribe(item: PendingAudioItem): Promise<void> {
    if (!item.audioBlob) {
      setTypingId(item.id);
      return;
    }
    // Duplicate-trigger guard so clicking Retry repeatedly never launches duplicate uploads.
    if (inFlightUploadIdsRef.current.has(item.id)) {
      setQueueNotice(copy.pendingQueue.duplicatePreventedNote);
      return;
    }

    inFlightUploadIdsRef.current.add(item.id);
    setActiveUploadIds((prev) => ({ ...prev, [item.id]: true }));
    setQueueNotice(null);

    const controller = new AbortController();
    uploadAbortMapRef.current.set(item.id, controller);

    await updatePendingAudioItem(item.id, {
      state: "uploading",
      lastError: null,
    });
    await reloadQueue();

    const result = await transcribeVoiceAudio({
      audioBlob: item.audioBlob,
      locale: item.locale,
      orderId: item.orderId,
      signal: controller.signal,
    });

    uploadAbortMapRef.current.delete(item.id);
    inFlightUploadIdsRef.current.delete(item.id);
    setActiveUploadIds((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    if (!result.ok) {
      const err: ApiClientError = result.error;
      if (err.kind === "aborted") {
        await reloadQueue();
        return;
      }

      const isKeylessProvider =
        err.code === "PROVIDER_UNAVAILABLE" &&
        err.details.reason === "not_configured";
      const nextState = isKeylessProvider
        ? "manual_transcript_required"
        : err.kind === "offline"
          ? "pending_offline"
          : "failed";
      const message = isKeylessProvider
        ? copy.pendingQueue.keylessUploadLimitationNotice
        : err.message || strings.diagnostics.errors.apiFallback;

      // Safe if item was deleted while uploading: updatePendingAudioItem ignores deleted IDs cleanly!
      await updatePendingAudioItem(item.id, {
        state: nextState,
        retryCount: item.retryCount + 1,
        lastError: message,
      });
      if (isKeylessProvider) {
        setTypingId(item.id);
      }
      await reloadQueue();
      return;
    }

    // Real upload STT succeeded -> transition into Draft Review against live order context!
    await handleParseRecoveredTranscript(item, result.data.transcript);
  }

  async function handleParseRecoveredTranscript(
    item: PendingAudioItem,
    transcriptText: string,
  ): Promise<void> {
    const trimmed = transcriptText.trim();
    if (!trimmed) {
      return;
    }
    setQueueNotice(null);

    const targetOrder =
      (item.orderId ? orders.find((o) => o.order.id === item.orderId) : undefined) ??
      activeOrder;

    const parsed = await parseVoiceDraft({
      transcript: trimmed,
      locale: item.locale,
      active_order_id: targetOrder?.order.id ?? null,
    });

    if (!parsed.ok) {
      await updatePendingAudioItem(item.id, {
        transcriptDraft: trimmed,
        lastError: parsed.error.message,
      });
      await reloadQueue();
      return;
    }

    const confirmedOps = extractConfirmedOps(parsed.data.operations);
    if (confirmedOps.length === 0) {
      await updatePendingAudioItem(item.id, {
        transcriptDraft: trimmed,
        state: "manual_transcript_required",
        lastError:
          parsed.data.clarification_prompt?.text ??
          passbookCopy.draftReview.genericValidationError,
      });
      await reloadQueue();
      return;
    }

    onOpenDraft({
      preset: intentToDraftPreset(parsed.data.intent, confirmedOps),
      targetOrder: parsed.data.resolved_order_id
        ? (orders.find((o) => o.order.id === parsed.data.resolved_order_id) ??
          targetOrder)
        : targetOrder,
      prefillOperations: confirmedOps,
      rawTranscript: trimmed,
      saveTranscript: false,
      startInReview: true,
    });
  }

  return (
    <section
      className="kg-card"
      aria-labelledby={headingId}
      style={{
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card)",
      }}
    >
      <div className="kg-section-header">
        <h2 id={headingId} style={{ color: "var(--text-primary)" }}>
          {copy.pendingQueue.sectionHeading}
        </h2>
        <span className="kg-pill kg-pill--caution" style={PENDING_PILL_STYLE}>
          <AlertTriangleIcon size={16} />
          <span>{copy.pendingQueue.pendingBadge}</span>
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--kg-space-2)",
          padding: "var(--kg-space-3)",
          backgroundColor: "var(--sidebar)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-input)",
        }}
      >
        <p className="kg-field-hint" style={{ color: "var(--text-primary)" }}>
          <strong>{copy.recorder.retentionPolicyBadge}</strong>
          {quotaInfo && quotaInfo.remainingBytes !== null
            ? ` · ${copy.pendingQueue.freeStoragePrefix} ${formatByteSize(quotaInfo.remainingBytes)}`
            : ""}
        </p>
        <p className="kg-field-hint" style={{ color: "var(--text-secondary)" }}>
          {copy.recorder.echoNoiseNote}
        </p>

        {recorderDisclosure &&
        (recorderDisclosure.echoCancellationApplied === false ||
          recorderDisclosure.noiseSuppressionApplied === false) ? (
          <p
            className="kg-field-hint"
            role="status"
            style={{ color: "var(--warning)", fontWeight: 600 }}
          >
            <InfoIcon size={16} />{" "}
            <span>{copy.recorder.echoNoiseNote}</span>
          </p>
        ) : null}
      </div>

      <div className="kg-action-group">
        {!isRecordingClip ? (
          <button
            type="button"
            className="kg-btn kg-btn--primary"
            style={VOICE_CTA_STYLE}
            onClick={() => void handleStartClipRecord()}
          >
            <MicIcon size={18} />
            <span>{copy.recorder.recordClipBtn}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="kg-btn kg-btn--danger"
              style={DANGER_BTN_STYLE}
              onClick={() => void handleStopClipRecord()}
            >
              <span
                className="kg-recording-dot kg-recording-dot--active"
                aria-hidden="true"
              />
              <span>{copy.recorder.stopRecordingBtn}</span>
            </button>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              style={NEUTRAL_BTN_STYLE}
              onClick={handleCancelClipRecord}
            >
              <span>{copy.recorder.cancelRecordingBtn}</span>
            </button>
          </>
        )}
      </div>

      {recorderError ? (
        <StatusBanner
          tone="caution"
          title={recorderError}
          locale={locale}
          role="alert"
        />
      ) : null}

      {queueNotice ? (
        <StatusBanner
          tone="info"
          title={queueNotice}
          locale={locale}
          role="status"
        />
      ) : null}

      {/* Explicit worker consent before storing raw audio blob in IndexedDB */}
      {pendingConsentCapture ? (
        <div
          className="kg-consent-box"
          role="region"
          aria-label={copy.recorder.consentHeading}
          aria-live="polite"
          style={{
            backgroundColor: "var(--card)",
            border: "1.5px solid var(--voice-primary)",
            borderRadius: "var(--radius-card)",
          }}
        >
          <div className="kg-section-header">
            <h3 style={{ fontFamily: "var(--font-primary)", color: "var(--text-primary)" }}>
              {copy.recorder.consentHeading}
            </h3>
            <span
              className="kg-pill kg-pill--worker"
              style={{
                backgroundColor: "var(--teal-pale)",
                color: "var(--voice-primary)",
                borderColor: "var(--teal-medium)",
                fontFamily: "var(--font-primary)",
                fontWeight: 600,
              }}
            >
              <ShieldIcon size={16} />
              <span>{formatByteSize(pendingConsentCapture.byteSize)}</span>
            </span>
          </div>
          <p className="kg-field-help" style={{ color: "var(--text-secondary)" }}>
            {copy.recorder.consentBody}
          </p>
          <div className="kg-action-group">
            <button
              type="button"
              className="kg-btn kg-btn--primary"
              style={VOICE_CTA_STYLE}
              onClick={() => void handleSaveWithConsent()}
            >
              <CheckCircleIcon size={18} />
              <span>{copy.recorder.consentSaveBtn}</span>
            </button>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              style={SECONDARY_BTN_STYLE}
              onClick={() => setPendingConsentCapture(null)}
            >
              <span>{copy.recorder.consentDiscardBtn}</span>
            </button>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <p
          className="kg-field-hint"
          style={{
            padding: "var(--kg-space-3)",
            backgroundColor: "var(--sidebar)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-input)",
            color: "var(--text-secondary)",
          }}
        >
          {copy.pendingQueue.emptyQueueNote}
        </p>
      ) : (
        <ul className="kg-queue-list">
          {items.map((item) => {
            const isUploading = Boolean(activeUploadIds[item.id]);
            const isTyping =
              typingId === item.id ||
              item.state === "manual_transcript_required";
            const isDeletingConfirm = confirmDeleteId === item.id;
            const canSubmitTyped = Boolean(item.transcriptDraft.trim());

            return (
              <li
                key={item.id}
                className="kg-queue-item"
                style={{
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-card)",
                }}
              >
                <div className="kg-queue-meta">
                  <span className="kg-pill kg-pill--caution" style={PENDING_PILL_STYLE}>
                    <AlertTriangleIcon size={14} />
                    <span>{copy.pendingQueue.stateLabels[item.state]}</span>
                  </span>
                  <span
                    className="kg-field-hint kg-num"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {formatIstDateLabel(item.captureDateIst, item.captureDateIst)} ·{" "}
                    {Math.max(1, Math.round(item.durationMs / 1000))}s ·{" "}
                    {formatByteSize(item.byteSize)}
                  </span>
                </div>

                {item.orderLabel ? (
                  <p className="kg-field-hint" style={{ color: "var(--text-primary)" }}>
                    {passbookCopy.draftReview.fields.batchOrder.label}:{" "}
                    <strong>{item.orderLabel}</strong>
                  </p>
                ) : null}

                {item.lastError ? (
                  <p
                    className="kg-field-hint"
                    role="alert"
                    style={{
                      padding: "var(--kg-space-2) var(--kg-space-3)",
                      backgroundColor: "var(--warning-bg)",
                      color: "var(--warning)",
                      border: "1px solid var(--kg-caution-border)",
                      borderRadius: "var(--radius-input)",
                      fontWeight: 600,
                    }}
                  >
                    {item.lastError}
                  </p>
                ) : null}

                {playingId === item.id && playingUrl ? (
                  <audio className="kg-audio-player" controls src={playingUrl} />
                ) : null}

                <div className="kg-action-group">
                  {item.audioBlob ? (
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      style={SECONDARY_BTN_STYLE}
                      onClick={() => handlePlayClip(item)}
                    >
                      <span>{copy.pendingQueue.playClipBtn}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    style={isUploading ? DISABLED_BTN_STYLE : SECONDARY_BTN_STYLE}
                    disabled={isUploading}
                    onClick={() => void handleRetryTranscribe(item)}
                  >
                    <span>{copy.pendingQueue.retryUploadBtn}</span>
                  </button>

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    style={SECONDARY_BTN_STYLE}
                    onClick={() => setTypingId(item.id)}
                  >
                    <span>{copy.pendingQueue.typeTranscriptBtn}</span>
                  </button>

                  {onUseTranscriptForRedictation ? (
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      style={SECONDARY_BTN_STYLE}
                      onClick={() => onUseTranscriptForRedictation(item.transcriptDraft)}
                    >
                      <span>{copy.pendingQueue.redictateBtn}</span>
                    </button>
                  ) : null}

                  {!isDeletingConfirm ? (
                    <button
                      type="button"
                      className="kg-btn kg-btn--danger"
                      style={DANGER_BTN_STYLE}
                      onClick={() => setConfirmDeleteId(item.id)}
                    >
                      <span>{copy.pendingQueue.deleteClipBtn}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="kg-btn kg-btn--danger"
                        style={DANGER_BTN_STYLE}
                        onClick={() => void handleDeleteClip(item.id)}
                      >
                        <span>{passbookCopy.common.confirmDeleteEvent}</span>
                      </button>
                      <button
                        type="button"
                        className="kg-btn kg-btn--secondary"
                        style={SECONDARY_BTN_STYLE}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        <span>{passbookCopy.common.cancelDelete}</span>
                      </button>
                    </>
                  )}
                </div>

                {isTyping ? (
                  <div className="kg-section" style={{ gap: "var(--kg-space-2)" }}>
                    <p
                      className="kg-field-hint"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {copy.pendingQueue.recoveredReviewNote}
                    </p>
                    <textarea
                      className="kg-textarea"
                      rows={2}
                      style={{
                        backgroundColor: "var(--surface)",
                        color: "var(--text-primary)",
                        borderRadius: "var(--radius-input)",
                        fontSize: "max(1rem, var(--kg-text-body))",
                      }}
                      aria-label={copy.pendingQueue.typeTranscriptBtn}
                      value={item.transcriptDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        setItems((prev) =>
                          prev.map((row) =>
                            row.id === item.id ? { ...row, transcriptDraft: val } : row,
                          ),
                        );
                        void updatePendingAudioItem(item.id, { transcriptDraft: val });
                      }}
                    />
                    <div className="kg-action-group">
                      <button
                        type="button"
                        className="kg-btn kg-btn--primary"
                        style={canSubmitTyped ? VOICE_CTA_STYLE : DISABLED_BTN_STYLE}
                        disabled={!canSubmitTyped}
                        onClick={() =>
                          void handleParseRecoveredTranscript(item, item.transcriptDraft)
                        }
                      >
                        <CheckCircleIcon size={18} />
                        <span>{copy.pendingQueue.submitTypedTranscriptBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
