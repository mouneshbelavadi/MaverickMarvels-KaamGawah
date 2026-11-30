import { useEffect, useId, useReducer, useRef, useState, type FormEvent } from "react";
import type { PrimaryTab } from "../app/router";
import {
  confirmEvents,
  createClientIdempotencyKey,
  parseVoiceDraft,
  type ApiClientError,
  type CandidateOrderDTO,
  type ConfirmedOperation,
  type OrderHeader,
  type OrderReconciliationSummary,
  type OrderWithSummary,
  type VoiceParseResponse,
  type WarningDTO,
} from "../api/client";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
} from "../i18n/passbookCopy";
import { getStrings, isSupportedLocale, type SupportedLocale } from "../i18n/strings";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import { getVoiceCopy } from "../i18n/voiceCopy";
import { formatInrFromPaise, formatIstDateLabel } from "../utils/format";
import {
  probeVoiceCapabilities,
  subscribeVoiceListChanges,
  type VoiceRuntimeCapabilities,
} from "../voice/capabilities";
import {
  speakLocalizedText,
  startBrowserRecognitionSession,
  stopAllSpeechSynthesis,
  type SpeechCaptureController,
  type VoiceAdapterErrorCode,
} from "../voice/speechAdapter";
import {
  createInitialVoiceState,
  voiceReducer,
} from "../voice/voiceStateMachine";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  KeyboardIcon,
  MicIcon,
  VolumeIcon,
} from "./Icons";
import type { DraftFlowPreset, DraftSessionInput } from "./SharedDraftReview";
import { SpeechReadbackBar } from "./SpeechReadbackBar";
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

function extractIsoDatesFromPrompt(text: string): string[] {
  const matches = text.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  return Array.from(new Set(matches)).slice(0, 2);
}

function formatAdapterFailureMessage(
  code: VoiceAdapterErrorCode,
  locale: SupportedLocale,
  rawMsg: string,
): string {
  const voiceCopy = getVoiceCopy(locale);
  switch (code) {
    case "insecure_context":
      return voiceCopy.micUnavailableInsecure;
    case "unsupported":
      return voiceCopy.micUnsupportedBrowser;
    case "not_allowed":
      return voiceCopy.micDeniedRecovery;
    case "no_speech":
      return voiceCopy.noSpeechMessage;
    default:
      return rawMsg || voiceCopy.noSpeechMessage;
  }
}

const VOICE_JOURNAL_LABELS: Record<
  SupportedLocale,
  { typeInstead: string; youSaid: string; extractedMeaning: string }
> = {
  "en-IN": {
    typeInstead: "Type instead",
    youSaid: "You said",
    extractedMeaning: "What we understood",
  },
  "hi-IN": {
    typeInstead: "लिखकर दर्ज करें",
    youSaid: "आपने कहा",
    extractedMeaning: "समझा गया विवरण",
  },
  "ta-IN": {
    typeInstead: "தட்டச்சு செய்க",
    youSaid: "நீங்கள் சொன்னது",
    extractedMeaning: "புரிந்துகொண்ட விவரம்",
  },
  "te-IN": {
    typeInstead: "టైప్ చేయండి",
    youSaid: "మీరు చెప్పినది",
    extractedMeaning: "అర్థమైన వివరాలు",
  },
  "kn-IN": {
    typeInstead: "ಬದಲಿಗೆ ಟೈಪ್ ಮಾಡಿ",
    youSaid: "ನೀವು ಹೇಳಿದ್ದು",
    extractedMeaning: "ಅರ್ಥವಾದ ವಿವರಗಳು",
  },
  "ml-IN": {
    typeInstead: "ടൈപ്പ് ചെയ്യുക",
    youSaid: "നിങ്ങൾ പറഞ്ഞത്",
    extractedMeaning: "മനസ്സിലാക്കിയ വിവരങ്ങൾ",
  },
};

/** Props for `VoiceCapturePanel`. */
export interface VoiceCapturePanelProps {
  locale: SupportedLocale;
  orders: readonly OrderWithSummary[];
  activeOrder: OrderWithSummary | null;
  heroTitle?: string;
  heroSubtitle?: string;
  onOpenDraft: (session: DraftSessionInput) => void;
  onNavigateTab?: (tab: PrimaryTab) => void;
  onLocaleChange?: (nextLocale: SupportedLocale) => void;
  onDraftSaved?: (result: {
    order: OrderHeader;
    summary: OrderReconciliationSummary;
    warnings: WarningDTO[];
    message: string;
  }) => void;
}

interface ChatTurn {
  id: string;
  sender: "user" | "assistant";
  text: string;
}

/**
 * Focal Speaking Work Journal panel (`VoiceCapturePanel`).
 *
 * Places the generous Push-to-Talk microphone beside the core question
 * ("What work did you do?"), provides immediate "Type instead" equal access,
 * shows only truthful capture states (zero fake idle waveforms), separates
 * "You said" from structured draft confirmation, and enforces zero-autoplay TTS.
 */
export function VoiceCapturePanel({
  locale,
  orders,
  activeOrder,
  heroTitle,
  heroSubtitle,
  onOpenDraft,
  onNavigateTab,
  onLocaleChange,
  onDraftSaved,
}: VoiceCapturePanelProps) {
  const headingId = useId();
  const manualInputId = useId();
  const statusId = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const strings = getStrings(locale);
  const passbookCopy = getPassbookCopy(locale);
  const voiceCopy = getVoiceCopy(locale);
  const chatCopy = getAuthAndChatCopy(locale).chat;
  const localLabels = VOICE_JOURNAL_LABELS[locale];

  const [voiceState, dispatch] = useReducer(
    voiceReducer,
    undefined,
    createInitialVoiceState,
  );
  const [manualTranscript, setManualTranscript] = useState<string>("");
  const [saveTranscriptOptIn, setSaveTranscriptOptIn] = useState<boolean>(false);
  const [draftIdempotencyKey, setDraftIdempotencyKey] = useState<string>(() =>
    createClientIdempotencyKey("voice"),
  );
  const [saveErrorBanner, setSaveErrorBanner] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatTurn[]>([]);
  const [capabilities, setCapabilities] = useState<VoiceRuntimeCapabilities>(() =>
    probeVoiceCapabilities(locale),
  );

  const captureRef = useRef<SpeechCaptureController | null>(null);
  const parseAbortRef = useRef<AbortController | null>(null);
  const sessionRef = useRef<number>(voiceState.sessionId);
  sessionRef.current = voiceState.sessionId;
  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;

  useEffect(() => {
    setCapabilities(probeVoiceCapabilities(locale));
    return subscribeVoiceListChanges(() => {
      setCapabilities(probeVoiceCapabilities(locale));
    });
  }, [locale]);

  useEffect(() => {
    return () => {
      captureRef.current?.cancel();
      captureRef.current = null;
      parseAbortRef.current?.abort();
      parseAbortRef.current = null;
      stopAllSpeechSynthesis();
    };
  }, [locale]);

  function stopMicCaptureOnly(): void {
    if (captureRef.current) {
      captureRef.current.cancel();
      captureRef.current = null;
    }
  }

  function handleFocusManualInput(): void {
    textareaRef.current?.focus();
    textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  async function executeVoiceConfirm(
    parseResult: VoiceParseResponse,
    rawTranscript: string,
  ): Promise<void> {
    const ops = extractConfirmedOps(parseResult.operations);
    if (!parseResult.requires_confirmation || ops.length === 0) {
      return;
    }

    setSaveErrorBanner(null);
    dispatch({ type: "MARK_SAVING" });

    const targetOrderId =
      parseResult.resolved_order_id ?? activeOrder?.order.id ?? null;
    const targetOrderMatch = targetOrderId
      ? orders.find((o) => o.order.id === targetOrderId)
      : undefined;
    const expectedVersion =
      parseResult.expected_order_version ?? targetOrderMatch?.order.version ?? null;

    const isCreate = ops.some((op) => op.kind === "order_created");
    const response = await confirmEvents({
      idempotency_key: draftIdempotencyKey,
      order_id: isCreate ? null : targetOrderId,
      expected_order_version: isCreate ? null : expectedVersion,
      operations: ops,
      confirmed_by_user: true,
      save_transcript: saveTranscriptOptIn,
      raw_transcript: saveTranscriptOptIn ? rawTranscript : null,
    });

    if (!response.ok) {
      const err: ApiClientError = response.error;
      setSaveErrorBanner(
        `${err.message || strings.diagnostics.errors.apiFallback} (${passbookCopy.draftReview.failedSaveRetainedNote})`,
      );
      dispatch({
        type: "VOICE_FAILURE",
        errorCode: err.code,
        errorMessage: err.message,
      });
      return;
    }

    dispatch({ type: "MARK_SAVED" });
    setDraftIdempotencyKey(createClientIdempotencyKey("voice"));
    setManualTranscript("");
    setSaveErrorBanner(null);

    const workLabel = formatWorkTypeLabel(response.data.order.work_type, locale);
    onDraftSaved?.({
      order: response.data.order,
      summary: response.data.summary,
      warnings: response.data.warnings,
      message: `${passbookCopy.draftReview.savedOnServerPrefix}: ${workLabel}`,
    });
  }

  async function parseTranscriptWithServer(
    transcriptText: string,
    opts?: {
      sessionIdOverride?: number;
      overrideOrderId?: string | null;
      conversationContext?: Record<string, unknown> | null;
    },
  ): Promise<void> {
    const trimmed = transcriptText.trim();
    const targetSessionId =
      opts?.sessionIdOverride ?? sessionRef.current + 1;

    if (opts?.sessionIdOverride === undefined) {
      sessionRef.current = targetSessionId;
      dispatch({ type: "SUBMIT_TRANSCRIPT", transcript: trimmed });
    } else {
      sessionRef.current = targetSessionId;
      dispatch({
        type: "SUBMIT_TRANSCRIPT",
        transcript: trimmed,
        sessionId: opts.sessionIdOverride,
      });
    }

    parseAbortRef.current?.abort();
    const controller = new AbortController();
    parseAbortRef.current = controller;

    const currentSnapshot = voiceStateRef.current;
    const priorOps = extractConfirmedOps(currentSnapshot.parseResult?.operations);
    const hasOpenDraft =
      priorOps.length > 0 &&
      Boolean(currentSnapshot.parseResult?.requires_confirmation);

    const result = await parseVoiceDraft(
      {
        transcript: trimmed,
        locale,
        active_order_id:
          opts?.overrideOrderId !== undefined
            ? opts.overrideOrderId
            : (currentSnapshot.parseResult?.resolved_order_id ??
              activeOrder?.order.id ??
              null),
        current_draft: hasOpenDraft ? { operations: priorOps } : null,
        conversation_context:
          opts?.overrideOrderId !== undefined
            ? { ...(opts.conversationContext ?? {}), order_disambiguated: true }
            : (opts?.conversationContext ?? null),
      },
      controller.signal,
    );

    if (controller.signal.aborted || sessionRef.current !== targetSessionId) {
      return;
    }

    if (!result.ok) {
      if (result.error.kind === "aborted") {
        return;
      }
      dispatch({
        type: "VOICE_FAILURE",
        sessionId: targetSessionId,
        errorCode: result.error.code,
        errorMessage:
          result.error.message || strings.diagnostics.errors.apiFallback,
      });
      return;
    }

    const parsed = result.data;
    const replyText =
      parsed.clarification_prompt?.text ??
      parsed.query_answer?.localized_text.text ??
      null;

    setChatMessages((prev) => {
      const next: ChatTurn[] = [
        ...prev,
        { id: `u_${targetSessionId}_${Date.now()}`, sender: "user", text: trimmed },
      ];
      if (replyText) {
        next.push({
          id: `a_${targetSessionId}_${Date.now()}`,
          sender: "assistant",
          text: replyText,
        });
      }
      return next.slice(-6);
    });

    if (parsed.intent === "navigate") {
      dispatch({
        type: "PARSE_RESOLVED",
        sessionId: targetSessionId,
        response: parsed,
      });
      if (parsed.target_locale && isSupportedLocale(parsed.target_locale)) {
        onLocaleChange?.(parsed.target_locale);
      }
      const navTarget = parsed.navigation_target;
      if (
        navTarget === "speak" ||
        navTarget === "work" ||
        navTarget === "earnings" ||
        navTarget === "settings"
      ) {
        onNavigateTab?.(navTarget);
      }
      return;
    }

    if (
      parsed.intent === "confirm" &&
      hasOpenDraft &&
      currentSnapshot.parseResult &&
      currentSnapshot.parseResult.requires_confirmation
    ) {
      dispatch({
        type: "PARSE_RESOLVED",
        sessionId: targetSessionId,
        response: parsed,
      });
      await executeVoiceConfirm(currentSnapshot.parseResult, currentSnapshot.transcript);
      return;
    }

    if (
      parsed.intent !== "confirm" &&
      parsed.intent !== "cancel" &&
      parsed.intent !== "query_balance" &&
      parsed.intent !== "query_summary"
    ) {
      setDraftIdempotencyKey(createClientIdempotencyKey("voice"));
    }

    setSaveErrorBanner(null);
    dispatch({
      type: "PARSE_RESOLVED",
      sessionId: targetSessionId,
      response: parsed,
    });
  }

  function handleStartListening(): void {
    stopAllSpeechSynthesis();
    stopMicCaptureOnly();
    setSaveErrorBanner(null);

    const nextSessionId = sessionRef.current + 1;
    dispatch({ type: "BEGIN_MIC_REQUEST" });

    const capture = startBrowserRecognitionSession({
      locale,
      onStart: () => {
        if (sessionRef.current !== nextSessionId) {
          return;
        }
        dispatch({ type: "MIC_STARTED", sessionId: nextSessionId });
      },
      onResult: (update) => {
        if (sessionRef.current !== nextSessionId) {
          return;
        }
        if (update.interimTranscript) {
          dispatch({
            type: "UPDATE_INTERIM",
            sessionId: nextSessionId,
            interimTranscript: update.interimTranscript,
          });
        }
        if (update.isFinal && update.transcript.trim()) {
          const finalText = update.transcript.trim();
          setManualTranscript(finalText);
          stopMicCaptureOnly();
          void parseTranscriptWithServer(finalText, {
            sessionIdOverride: nextSessionId,
          });
        }
      },
      onError: (code, message) => {
        if (sessionRef.current !== nextSessionId || code === "aborted") {
          return;
        }
        captureRef.current = null;
        dispatch({
          type: "VOICE_FAILURE",
          sessionId: nextSessionId,
          errorCode: code,
          errorMessage: formatAdapterFailureMessage(code, locale, message),
        });
      },
      onEnd: () => {
        captureRef.current = null;
      },
    });

    if (!capture.started) {
      dispatch({
        type: "VOICE_FAILURE",
        sessionId: nextSessionId,
        errorCode: capture.reason,
        errorMessage: formatAdapterFailureMessage(
          capture.reason,
          locale,
          capture.message,
        ),
      });
      return;
    }

    captureRef.current = capture.controller;
    dispatch({ type: "MIC_STARTED", sessionId: nextSessionId });
  }

  function handleStopListening(): void {
    captureRef.current?.stop();
    captureRef.current = null;
  }

  function handleCancelVoice(): void {
    stopMicCaptureOnly();
    parseAbortRef.current?.abort();
    parseAbortRef.current = null;
    stopAllSpeechSynthesis();
    setSaveErrorBanner(null);
    dispatch({ type: "CANCEL_TO_IDLE" });
  }

  function handleManualSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    stopMicCaptureOnly();
    stopAllSpeechSynthesis();
    const trimmed = manualTranscript.trim();
    if (!trimmed) {
      dispatch({
        type: "VOICE_FAILURE",
        errorCode: "no_speech",
        errorMessage: voiceCopy.noSpeechMessage,
      });
      return;
    }
    void parseTranscriptWithServer(trimmed);
  }

  const isListening =
    voiceState.status === "listening" ||
    voiceState.status === "requesting_permission";
  const isBusy =
    voiceState.status === "processing" || voiceState.status === "saving";

  const parsed = voiceState.parseResult;
  const draftOps = extractConfirmedOps(parsed?.operations);
  const kalDates =
    parsed?.clarification_prompt?.text &&
    (parsed.uncertain_fields.includes("delivery_due_date_ist") ||
      parsed.uncertain_fields.includes("payment_due_date_ist"))
      ? extractIsoDatesFromPrompt(parsed.clarification_prompt.text)
      : [];

  const micCapabilityHint = !capabilities.isSecureContext
    ? voiceCopy.micUnavailableInsecure
    : !capabilities.sttSupported
      ? voiceCopy.micUnsupportedBrowser
      : voiceCopy.micReadyLabel;

  function buildDraftSummarySpeech(): string {
    return draftOps
      .map((op) => {
        switch (op.kind) {
          case "order_created":
            return `${passbookCopy.eventKinds.order_created}: ${op.quantity} ${formatUnitLabel(op.unit, locale)}, ${formatInrFromPaise(op.unit_rate_paise)}`;
          case "progress_added":
            return `${passbookCopy.eventKinds.progress_added}: ${op.quantity}`;
          case "delivery_classified":
            return `${passbookCopy.eventKinds.delivery_classified}: ${op.delivered_qty}, ${passbookCopy.workPassbook.buckets.accepted.title} ${op.accepted_qty}`;
          case "payment_received":
            return `${passbookCopy.eventKinds.payment_received}: ${formatInrFromPaise(op.amount_paise)}`;
          case "payment_refunded":
            return `${passbookCopy.eventKinds.payment_refunded}: ${formatInrFromPaise(op.amount_paise)}`;
          case "expense_recorded":
            return `${passbookCopy.eventKinds.expense_recorded}: ${formatInrFromPaise(op.amount_paise)}`;
          case "work_time_recorded":
            return `${passbookCopy.eventKinds.work_time_recorded}: ${op.duration_minutes}`;
          case "discrepancy_noted":
            return `${passbookCopy.eventKinds.discrepancy_noted}: ${op.note}`;
        }
      })
      .join(". ");
  }

  function handleQuickReplyChip(chip: string): void {
    const low = chip.toLowerCase();
    if (
      (low.includes("confirm") ||
        low.includes("पक्का") ||
        low.includes("உறுதி") ||
        low.includes("నిర్ధార") ||
        low.includes("ದೃಢ") ||
        low.includes("സ്ഥിര")) &&
      parsed &&
      draftOps.length > 0
    ) {
      void executeVoiceConfirm(parsed, voiceState.transcript);
      return;
    }
    if (
      low.includes("cancel") ||
      low.includes("रद्द") ||
      low.includes("ரத்து") ||
      low.includes("రద్దు") ||
      low.includes("ರದ್ದ") ||
      low.includes("റദ്ദ")
    ) {
      handleCancelVoice();
      return;
    }
    if (
      (low.includes("change") ||
        low.includes("बदल") ||
        low.includes("மாற்ற") ||
        low.includes("మార్చ") ||
        low.includes("ಬದಲ") ||
        low.includes("മാറ്റ")) &&
      parsed &&
      draftOps.length > 0
    ) {
      onOpenDraft({
        preset: intentToDraftPreset(parsed.intent, draftOps),
        targetOrder: parsed.resolved_order_id
          ? (orders.find((o) => o.order.id === parsed.resolved_order_id) ?? activeOrder)
          : activeOrder,
        prefillOperations: draftOps,
        rawTranscript: voiceState.transcript,
        saveTranscript: saveTranscriptOptIn,
        startInReview: false,
      });
      return;
    }
    void parseTranscriptWithServer(chip);
  }

  function handleHearAppHelp(): void {
    const nextMsg: ChatTurn = {
      id: `help_${Date.now()}`,
      sender: "assistant",
      text: chatCopy.spokenAppHelp,
    };
    setChatMessages((prev) => [...prev, nextMsg].slice(-6));
    speakLocalizedText({
      text: chatCopy.spokenAppHelp,
      locale,
      muted: voiceState.isMuted,
      onBeforeSpeak: () => stopMicCaptureOnly(),
    });
  }

  return (
    <section className="kg-voice-panel" aria-labelledby={headingId}>
      <div className="kg-voice-status-row">
        <span className="kg-pill kg-pill--info" id={statusId} role="status" aria-live="polite">
          {isListening ? (
            <span className="kg-recording-dot kg-recording-dot--active" aria-hidden="true" />
          ) : null}
          <span>{voiceCopy.statusBadges[voiceState.status]}</span>
        </span>
        <button
          type="button"
          className="kg-btn kg-btn--ghost"
          onClick={handleHearAppHelp}
        >
          <VolumeIcon size={18} />
          <span>{chatCopy.hearAppHelpBtn}</span>
        </button>
      </div>

      <div className="kg-voice-hero-question">
        <h1 id={headingId}>
          {heroTitle ?? passbookCopy.speakHome.heroMicHeading}
        </h1>
        <p className="kg-field-hint">
          {heroSubtitle ?? micCapabilityHint}
        </p>
      </div>

      {/* Focal Microphone Stage + Equal-Access "Type instead" Action */}
      <div
        className={
          isListening ? "kg-mic-stage kg-mic-stage--listening" : "kg-mic-stage"
        }
      >
        <div className="kg-mic-action-row">
          {!isListening ? (
            <>
              <button
                type="button"
                className="kg-btn kg-btn--speak"
                disabled={!capabilities.isSecureContext || !capabilities.sttSupported || isBusy}
                onClick={handleStartListening}
              >
                <MicIcon size={24} />
                <span>{voiceCopy.holdOrTapToSpeak}</span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={handleFocusManualInput}
              >
                <KeyboardIcon size={20} />
                <span>{localLabels.typeInstead}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="kg-btn kg-btn--primary"
                onClick={handleStopListening}
              >
                <span>{voiceCopy.stopListeningBtn}</span>
              </button>
              <button
                type="button"
                className="kg-btn kg-btn--secondary"
                onClick={handleCancelVoice}
              >
                <span>{voiceCopy.cancelVoiceBtn}</span>
              </button>
            </>
          )}
        </div>

        {isListening ? (
          <div className="kg-voice-transcript-box" role="status" aria-live="polite">
            <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
              {voiceCopy.listeningNowHint}
            </p>
            {voiceState.interimTranscript ? (
              <p style={{ fontWeight: 600 }}>{voiceState.interimTranscript}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Conversational Assistant Thread */}
      {chatMessages.length > 0 ? (
        <div className="kg-chat-thread" aria-live="polite">
          {chatMessages.map((turn) => (
            <div
              key={turn.id}
              className={
                turn.sender === "user"
                  ? "kg-chat-bubble kg-chat-bubble--user"
                  : "kg-chat-bubble kg-chat-bubble--assistant"
              }
            >
              <span className="kg-chat-sender">
                {turn.sender === "user" ? chatCopy.youLabel : chatCopy.helperLabel}
              </span>
              <p>{turn.text}</p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Direct Transcript Composer */}
      <form className="kg-section-compact" onSubmit={handleManualSubmit} noValidate>
        <div className="kg-field">
          <label className="kg-field-label" htmlFor={manualInputId}>
            {voiceCopy.manualInputLabel}
          </label>
          <textarea
            ref={textareaRef}
            id={manualInputId}
            className="kg-textarea"
            rows={2}
            value={manualTranscript}
            onChange={(e) => setManualTranscript(e.target.value)}
            placeholder={voiceCopy.manualInputPlaceholder}
          />
          <span className="kg-field-help">{voiceCopy.voiceReviewNote}</span>
        </div>

        <div className="kg-action-group">
          <button
            type="submit"
            className="kg-btn kg-btn--primary"
            disabled={isBusy}
          >
            <CheckCircleIcon size={20} />
            <span>{voiceCopy.submitManualTranscriptBtn}</span>
          </button>
          {voiceState.status !== "idle" ? (
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              disabled={isBusy}
              onClick={handleCancelVoice}
            >
              <span>{voiceCopy.cancelVoiceBtn}</span>
            </button>
          ) : null}
        </div>
      </form>

      {/* Spoken Quick Phrases */}
      <div className="kg-section-compact">
        <p className="kg-field-hint">{chatCopy.voiceHintChipsHeading}</p>
        <div className="kg-filter-row">
          {chatCopy.voiceHints.map((hint) => (
            <button
              key={hint}
              type="button"
              className="kg-filter-chip"
              disabled={isBusy}
              onClick={() => void parseTranscriptWithServer(hint)}
            >
              <span>{hint}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Error Recovery + 2-Failure Touch Escalation */}
      {voiceState.status === "error_recovery" && voiceState.errorMessage ? (
        <StatusBanner
          tone="caution"
          title={voiceCopy.statusBadges.error_recovery}
          body={saveErrorBanner ?? voiceState.errorMessage}
          locale={locale}
          role="alert"
        />
      ) : null}

      {voiceState.touchFallbackRecommended ? (
        <div
          className="kg-voice-fallback-card"
          role="region"
          aria-label={voiceCopy.twoFailureTitle}
          aria-live="polite"
        >
          <p style={{ fontWeight: 700 }}>{voiceCopy.twoFailureTitle}</p>
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {voiceCopy.twoFailureBody}
          </p>
          <div className="kg-action-group">
            <button
              type="button"
              className="kg-btn kg-btn--primary"
              onClick={() => {
                dispatch({ type: "RESET_FAILURE_STREAK" });
                onOpenDraft({
                  preset: activeOrder ? "progress_expense_bundle" : "create_order",
                  targetOrder: activeOrder,
                });
              }}
            >
              <span>{voiceCopy.switchToTouchBtn}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Clarification Card (Multi-Order / "kal" IST Dates / Missing Slots) */}
      {voiceState.status === "clarifying" && parsed?.clarification_prompt ? (
        <StatusBanner
          tone="caution"
          title={voiceCopy.statusBadges.clarifying}
          body={parsed.clarification_prompt.text}
          locale={locale}
          role="status"
        >
          {voiceState.clarificationCandidates.length > 0 ? (
            <div className="kg-section-compact">
              <p className="kg-field-label">{voiceCopy.chooseBatchHeading}</p>
              <div className="kg-action-group">
                {voiceState.clarificationCandidates.map((cand: CandidateOrderDTO) => (
                  <button
                    key={cand.order_id}
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() =>
                      void parseTranscriptWithServer(voiceState.transcript, {
                        overrideOrderId: cand.order_id,
                      })
                    }
                  >
                    <span>
                      {formatWorkTypeLabel(cand.work_type, locale)} ·{" "}
                      {cand.contractor_alias || passbookCopy.common.notSet}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {kalDates.length === 2 ? (
            <div className="kg-section-compact">
              <p className="kg-field-label">{voiceCopy.chooseDateHeading}</p>
              <div className="kg-action-group">
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() =>
                    void parseTranscriptWithServer(
                      `${voiceState.transcript} ${kalDates[0]}`,
                    )
                  }
                >
                  <span>
                    {formatIstDateLabel(kalDates[0], kalDates[0])} ({kalDates[0]})
                  </span>
                </button>
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() =>
                    void parseTranscriptWithServer(
                      `${voiceState.transcript} ${kalDates[1]}`,
                    )
                  }
                >
                  <span>
                    {formatIstDateLabel(kalDates[1], kalDates[1])} ({kalDates[1]})
                  </span>
                </button>
              </div>
            </div>
          ) : null}

          {parsed.suggested_quick_replies && parsed.suggested_quick_replies.length > 0 ? (
            <div className="kg-filter-row">
              {parsed.suggested_quick_replies.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => handleQuickReplyChip(chip)}
                >
                  <span>{chip}</span>
                </button>
              ))}
            </div>
          ) : null}
        </StatusBanner>
      ) : null}

      {/* Inline Draft Review Separating "You said" & Extracted Meaning */}
      {voiceState.status === "reviewing_draft" && parsed && draftOps.length > 0 ? (
        <>
          {voiceState.transcript ? (
            <div className="kg-transcript">
              <p className="kg-field-label">{localLabels.youSaid}</p>
              <p className="kg-field-help" style={{ color: "var(--kg-ink)" }}>
                “{voiceState.transcript}”
              </p>
            </div>
          ) : null}

          <div
            className="kg-review-summary"
            role="region"
            aria-label={voiceCopy.statusBadges.reviewing_draft}
            aria-live="polite"
          >
            <div className="kg-section-header">
              <h3>{voiceCopy.statusBadges.reviewing_draft}</h3>
              <span className="kg-pill kg-pill--worker">
                <CheckCircleIcon size={16} />
                <span>{passbookCopy.common.workerReportedBadge}</span>
              </span>
            </div>

            {parsed.clarification_prompt?.text ? (
              <p style={{ fontWeight: 700, color: "var(--kg-primary-soft-ink)" }}>
                {parsed.clarification_prompt.text}
              </p>
            ) : null}

            <p className="kg-field-label">{localLabels.extractedMeaning}</p>

          {saveErrorBanner ? (
            <StatusBanner
              tone="warning"
              title={saveErrorBanner}
              locale={locale}
              role="alert"
            />
          ) : null}

          <ul className="kg-review-list">
            {draftOps.map((op, idx) => (
              <li key={`vop-${idx}`}>
                <strong>{passbookCopy.eventKinds[op.kind]}</strong>
                <span className="kg-num">
                  {"quantity" in op && typeof op.quantity === "number"
                    ? `${op.quantity}`
                    : ""}
                  {"amount_paise" in op && typeof op.amount_paise === "number"
                    ? ` ${formatInrFromPaise(op.amount_paise)}`
                    : ""}
                  {"unit_rate_paise" in op && typeof op.unit_rate_paise === "number"
                    ? ` @ ${formatInrFromPaise(op.unit_rate_paise)}`
                    : ""}
                  {"delivered_qty" in op && typeof op.delivered_qty === "number"
                    ? `${op.delivered_qty} (${op.accepted_qty}/${op.rework_qty ?? 0}/${op.rejected_qty ?? 0}/${op.unaccounted_qty ?? 0})`
                    : ""}
                </span>
              </li>
            ))}
          </ul>

          <p className="kg-field-hint">{voiceCopy.spokenConfirmHint}</p>

          <label className="kg-checkbox-row">
            <input
              type="checkbox"
              checked={saveTranscriptOptIn}
              onChange={(e) => setSaveTranscriptOptIn(e.target.checked)}
            />
            <span>
              {passbookCopy.draftReview.fields.note.label} —{" "}
              {getResilienceCopy(locale).labels.saveVoiceTranscriptLabel}
            </span>
          </label>

          <SpeechReadbackBar
            text={buildDraftSummarySpeech()}
            locale={locale}
            buttonLabel={voiceCopy.readSummaryBtn}
            muted={voiceState.isMuted}
            onMutedChange={(m) => dispatch({ type: "TOGGLE_MUTE", muted: m })}
            onBeforeSpeak={() => stopMicCaptureOnly()}
          />

          <div className="kg-action-group">
            <button
              type="button"
              className="kg-btn kg-btn--primary"
              disabled={isBusy}
              onClick={() => void executeVoiceConfirm(parsed, voiceState.transcript)}
            >
              <CheckCircleIcon size={20} />
              <span>{passbookCopy.draftReview.confirmAction}</span>
            </button>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              disabled={isBusy}
              onClick={() =>
                onOpenDraft({
                  preset: intentToDraftPreset(parsed.intent, draftOps),
                  targetOrder: parsed.resolved_order_id
                    ? (orders.find((o) => o.order.id === parsed.resolved_order_id) ??
                      activeOrder)
                    : activeOrder,
                  prefillOperations: draftOps,
                  rawTranscript: voiceState.transcript,
                  saveTranscript: saveTranscriptOptIn,
                  startInReview: false,
                })
              }
            >
              <AlertTriangleIcon size={20} />
              <span>{passbookCopy.common.editCorrect}</span>
            </button>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              disabled={isBusy}
              onClick={handleCancelVoice}
            >
              <span>{voiceCopy.cancelVoiceBtn}</span>
            </button>
          </div>
        </div>
        </>
      ) : null}

      {/* Read-Only Query Answer Card */}
      {parsed?.query_answer ? (
        <div
          className="kg-voice-query-card"
          role="region"
          aria-label={voiceCopy.queryAnswerHeading}
          aria-live="polite"
        >
          <div className="kg-section-header">
            <h3>{voiceCopy.queryAnswerHeading}</h3>
            <span className="kg-pill kg-pill--info">
              <InfoIcon size={16} />
              <span>{passbookCopy.common.workerReportedBadge}</span>
            </span>
          </div>
          <p style={{ fontWeight: 700, fontSize: "var(--kg-text-body)" }}>
            {parsed.query_answer.localized_text.text}
          </p>
          <p className="kg-field-hint">{voiceCopy.noAutoplayNotice}</p>
          <SpeechReadbackBar
            text={
              parsed.query_answer.localized_text.speech_text ??
              parsed.query_answer.localized_text.text
            }
            locale={locale}
            buttonLabel={voiceCopy.readBalanceBtn}
            muted={voiceState.isMuted}
            onMutedChange={(m) => dispatch({ type: "TOGGLE_MUTE", muted: m })}
            onBeforeSpeak={() => stopMicCaptureOnly()}
          />
        </div>
      ) : null}
    </section>
  );
}
