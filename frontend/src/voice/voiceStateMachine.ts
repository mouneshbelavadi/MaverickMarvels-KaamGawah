/**
 * Explicit clarification, read-back, and confirmation state machine for KaamGawah.
 *
 * Implements the governed workflow stages:
 *   captured -> needs_clarification -> ready_for_read_back -> awaiting_confirmation
 *   -> confirmed -> saving -> saved
 * plus explicit transitions for cancellation, correction (which invalidates any
 * prior confirmation and forces a fresh read-back), validation_failed, and
 * save_failed. Checks `sessionId` so obsolete callbacks cannot corrupt state.
 */

import type {
  CandidateOrderDTO,
  ClarificationOptionDTO,
  VoiceParseResponse,
} from "../api/client";

/** Existing UI status badges preserved for full backward compatibility. */
export type VoiceMachineStatus =
  | "idle"
  | "requesting_permission"
  | "listening"
  | "processing"
  | "clarifying"
  | "reviewing_draft"
  | "confirming"
  | "saving"
  | "saved"
  | "speaking_feedback"
  | "error_recovery";

/** Explicit Phase 2 workflow lifecycle stages. */
export type WorkflowStage =
  | "idle"
  | "captured"
  | "needs_clarification"
  | "ready_for_read_back"
  | "awaiting_confirmation"
  | "confirmed"
  | "saving"
  | "saved"
  | "cancelled"
  | "validation_failed"
  | "save_failed";

/** Intents that produce or update a non-mutating draft requiring user review. */
export type DraftVoiceIntent =
  | "create_order"
  | "update_progress"
  | "record_delivery"
  | "record_payment"
  | "record_refund"
  | "record_expense"
  | "record_work_time"
  | "note_discrepancy"
  | "bundle"
  | "correct_draft";

/** Immutable state snapshot tracked for the active clarification/confirmation session. */
export interface VoiceSessionState {
  status: VoiceMachineStatus;
  workflowStage: WorkflowStage;
  sessionId: number;
  transcript: string;
  interimTranscript: string;
  parseResult: VoiceParseResponse | null;
  clarificationCandidates: CandidateOrderDTO[];
  clarificationContext: Record<string, unknown> | null;
  clarificationOptions: ClarificationOptionDTO[];
  draftSignature: string | null;
  readBackCompletedForSignature: string | null;
  accessibleReviewForSignature: string | null;
  confirmedSignature: string | null;
  failureCount: number;
  touchFallbackRecommended: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  isMuted: boolean;
  isSpeaking: boolean;
  lastSpokenNotice: string | null;
}

/** Actions accepted by `voiceReducer`. */
export type VoiceAction =
  | { type: "BEGIN_MIC_REQUEST" }
  | { type: "MIC_STARTED"; sessionId: number }
  | { type: "UPDATE_INTERIM"; sessionId: number; interimTranscript: string }
  | { type: "SUBMIT_TRANSCRIPT"; transcript: string; sessionId?: number }
  | { type: "PARSE_RESOLVED"; sessionId: number; response: VoiceParseResponse }
  | {
      type: "VOICE_FAILURE";
      sessionId?: number;
      errorCode: string;
      errorMessage: string;
    }
  | { type: "SPEECH_STARTED"; notice?: string | null }
  | { type: "SPEECH_ENDED" }
  | { type: "COMPLETE_SPOKEN_READBACK"; draftSignature: string }
  | { type: "SET_ACCESSIBLE_REVIEW"; draftSignature: string; checked: boolean }
  | { type: "CONFIRM_DRAFT"; allowSpokenDirect?: boolean }
  | { type: "APPLY_DRAFT_CORRECTION" }
  | { type: "STALE_BATCH_DETECTED"; message: string }
  | { type: "TOGGLE_MUTE"; muted?: boolean }
  | { type: "SET_SPOKEN_NOTICE"; notice: string | null }
  | { type: "MARK_SAVING" }
  | { type: "SAVE_FAILED"; errorCode: string; errorMessage: string; isValidationError?: boolean }
  | { type: "MARK_SAVED" }
  | { type: "PAUSE_MIC_FOR_SPEECH" }
  | { type: "CANCEL_TO_IDLE" }
  | { type: "RESET_FAILURE_STREAK" };

/** Compute a stable draft signature on client if server signature is absent. */
export function buildClientDraftSignature(response: VoiceParseResponse): string {
  if (response.draft_signature) {
    return response.draft_signature;
  }
  return JSON.stringify({
    operations: response.operations,
    resolved_order_id: response.resolved_order_id,
    expected_order_version: response.expected_order_version,
  });
}

/** Returns true if the active draft has satisfied spoken OR accessible non-audio review. */
export function hasCompletedReadBackOrReview(state: VoiceSessionState): boolean {
  if (!state.draftSignature) {
    return false;
  }
  return (
    state.readBackCompletedForSignature === state.draftSignature ||
    state.accessibleReviewForSignature === state.draftSignature
  );
}

/** Creates the clean initial idle state for a voice/text transaction session. */
export function createInitialVoiceState(): VoiceSessionState {
  return {
    status: "idle",
    workflowStage: "idle",
    sessionId: 0,
    transcript: "",
    interimTranscript: "",
    parseResult: null,
    clarificationCandidates: [],
    clarificationContext: null,
    clarificationOptions: [],
    draftSignature: null,
    readBackCompletedForSignature: null,
    accessibleReviewForSignature: null,
    confirmedSignature: null,
    failureCount: 0,
    touchFallbackRecommended: false,
    errorCode: null,
    errorMessage: null,
    isMuted: false,
    isSpeaking: false,
    lastSpokenNotice: null,
  };
}

function shouldPreserveDraftContext(state: VoiceSessionState): boolean {
  return (
    state.status === "reviewing_draft" ||
    state.status === "clarifying" ||
    state.workflowStage === "needs_clarification" ||
    state.workflowStage === "ready_for_read_back" ||
    state.workflowStage === "awaiting_confirmation"
  );
}

function isDraftIntent(
  intent: VoiceParseResponse["intent"],
): intent is DraftVoiceIntent {
  switch (intent) {
    case "create_order":
    case "update_progress":
    case "record_delivery":
    case "record_payment":
    case "record_refund":
    case "record_expense":
    case "record_work_time":
    case "note_discrepancy":
    case "bundle":
    case "correct_draft":
      return true;
    default:
      return false;
  }
}

function resolveParsedOutcome(
  state: VoiceSessionState,
  response: VoiceParseResponse,
): VoiceSessionState {
  if (response.intent === "clarify") {
    const isValidationFailure = response.workflow_stage === "validation_failed";
    return {
      ...state,
      status: "clarifying",
      workflowStage: isValidationFailure
        ? "validation_failed"
        : "needs_clarification",
      parseResult: response,
      clarificationCandidates: response.candidate_orders,
      clarificationContext: response.clarification_context ?? null,
      clarificationOptions: response.clarification_options ?? [],
      draftSignature: null,
      readBackCompletedForSignature: null,
      accessibleReviewForSignature: null,
      confirmedSignature: null,
      errorCode: isValidationFailure ? "VALIDATION_FAILED" : null,
      errorMessage: isValidationFailure
        ? (response.clarification_prompt?.text ?? null)
        : null,
    };
  }

  if (response.intent === "unsupported") {
    const nextFail = state.failureCount + 1;
    return {
      ...state,
      status: "error_recovery",
      workflowStage: "validation_failed",
      parseResult: response,
      clarificationContext: response.clarification_context ?? null,
      clarificationOptions: response.clarification_options ?? [],
      draftSignature: null,
      readBackCompletedForSignature: null,
      accessibleReviewForSignature: null,
      confirmedSignature: null,
      failureCount: nextFail,
      touchFallbackRecommended: nextFail >= 2,
      errorCode: "UNSUPPORTED_UTTERANCE",
      errorMessage: response.clarification_prompt?.text ?? null,
    };
  }

  if (
    response.intent === "query_balance" ||
    response.intent === "query_summary"
  ) {
    return {
      ...state,
      status: "idle",
      workflowStage: "idle",
      parseResult: response,
      clarificationCandidates: [],
      clarificationContext: null,
      clarificationOptions: [],
      draftSignature: null,
      readBackCompletedForSignature: null,
      accessibleReviewForSignature: null,
      confirmedSignature: null,
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (response.intent === "confirm") {
    const canConfirmCurrentDraft =
      (state.status === "reviewing_draft" || state.status === "processing") &&
      (state.workflowStage === "ready_for_read_back" ||
        state.workflowStage === "awaiting_confirmation") &&
      Boolean(state.parseResult?.requires_confirmation) &&
      state.draftSignature !== null;

    if (canConfirmCurrentDraft) {
      return {
        ...state,
        status: "confirming",
        workflowStage: "confirmed",
        confirmedSignature: state.draftSignature,
        errorCode: null,
        errorMessage: null,
      };
    }

    if (
      state.status === "clarifying" ||
      state.clarificationCandidates.length > 0 ||
      state.workflowStage === "needs_clarification"
    ) {
      return {
        ...state,
        status: "clarifying",
        workflowStage: "needs_clarification",
        confirmedSignature: null,
        errorCode: null,
        errorMessage: null,
      };
    }

    return {
      ...state,
      status: "idle",
      workflowStage: "idle",
      parseResult: null,
      clarificationCandidates: [],
      clarificationContext: null,
      clarificationOptions: [],
      draftSignature: null,
      confirmedSignature: null,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (response.intent === "cancel" || response.intent === "navigate") {
    return {
      ...state,
      status: "idle",
      workflowStage: response.intent === "cancel" ? "cancelled" : "idle",
      transcript: response.intent === "cancel" ? "" : state.transcript,
      interimTranscript: "",
      parseResult: response.intent === "navigate" ? response : null,
      clarificationCandidates: [],
      clarificationContext: null,
      clarificationOptions: [],
      draftSignature: null,
      readBackCompletedForSignature: null,
      accessibleReviewForSignature: null,
      confirmedSignature: null,
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (isDraftIntent(response.intent)) {
    const nextSig = buildClientDraftSignature(response);
    return {
      ...state,
      status: "reviewing_draft",
      // Any draft parse or correction starts freshly in ready_for_read_back
      // and invalidates any prior read-back/review/confirmation.
      workflowStage: "ready_for_read_back",
      parseResult: response,
      clarificationCandidates: response.candidate_orders,
      clarificationContext: null,
      clarificationOptions: response.clarification_options ?? [],
      draftSignature: nextSig,
      readBackCompletedForSignature: null,
      accessibleReviewForSignature: null,
      confirmedSignature: null,
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  return state;
}

/**
 * Pure state reducer driving KaamGawah capture, clarification, read-back,
 * exact-draft confirmation, correction invalidation, and failure recovery.
 */
export function voiceReducer(
  state: VoiceSessionState,
  action: VoiceAction,
): VoiceSessionState {
  switch (action.type) {
    case "BEGIN_MIC_REQUEST": {
      const keepDraft = shouldPreserveDraftContext(state);
      return {
        ...state,
        status: "requesting_permission",
        workflowStage: keepDraft ? state.workflowStage : "captured",
        sessionId: state.sessionId + 1,
        transcript: "",
        interimTranscript: "",
        parseResult: keepDraft ? state.parseResult : null,
        clarificationCandidates: keepDraft ? state.clarificationCandidates : [],
        clarificationContext: keepDraft ? state.clarificationContext : null,
        clarificationOptions: keepDraft ? state.clarificationOptions : [],
        draftSignature: keepDraft ? state.draftSignature : null,
        confirmedSignature: null,
        errorCode: null,
        errorMessage: null,
        isSpeaking: false,
      };
    }

    case "MIC_STARTED": {
      if (
        action.sessionId !== state.sessionId ||
        state.status !== "requesting_permission"
      ) {
        return state;
      }
      return {
        ...state,
        status: "listening",
        errorCode: null,
        errorMessage: null,
      };
    }

    case "UPDATE_INTERIM": {
      if (
        action.sessionId !== state.sessionId ||
        (state.status !== "listening" &&
          state.status !== "requesting_permission")
      ) {
        return state;
      }
      return {
        ...state,
        interimTranscript: action.interimTranscript,
      };
    }

    case "SUBMIT_TRANSCRIPT": {
      if (action.sessionId !== undefined) {
        if (action.sessionId !== state.sessionId) {
          return state;
        }
        return {
          ...state,
          status: "processing",
          workflowStage: "captured",
          transcript: action.transcript,
          interimTranscript: "",
          confirmedSignature: null,
          errorCode: null,
          errorMessage: null,
        };
      }

      const keepDraft = shouldPreserveDraftContext(state);
      return {
        ...state,
        status: "processing",
        workflowStage: "captured",
        sessionId: state.sessionId + 1,
        transcript: action.transcript,
        interimTranscript: "",
        parseResult: keepDraft ? state.parseResult : null,
        clarificationCandidates: keepDraft ? state.clarificationCandidates : [],
        clarificationContext: keepDraft ? state.clarificationContext : null,
        clarificationOptions: keepDraft ? state.clarificationOptions : [],
        draftSignature: keepDraft ? state.draftSignature : null,
        confirmedSignature: null,
        errorCode: null,
        errorMessage: null,
        isSpeaking: false,
      };
    }

    case "PARSE_RESOLVED": {
      if (action.sessionId !== state.sessionId) {
        return state;
      }
      return resolveParsedOutcome(state, action.response);
    }

    case "VOICE_FAILURE": {
      if (
        action.sessionId !== undefined &&
        action.sessionId !== state.sessionId
      ) {
        return state;
      }
      const nextFail = state.failureCount + 1;
      return {
        ...state,
        status: "error_recovery",
        workflowStage: "validation_failed",
        interimTranscript: "",
        confirmedSignature: null,
        failureCount: nextFail,
        touchFallbackRecommended: nextFail >= 2,
        errorCode: action.errorCode,
        errorMessage: action.errorMessage,
        isSpeaking: false,
      };
    }

    case "SPEECH_STARTED": {
      const enterSpeaking =
        state.status === "idle" || state.status === "saved";
      return {
        ...state,
        status: enterSpeaking ? "speaking_feedback" : state.status,
        isSpeaking: true,
        lastSpokenNotice:
          action.notice !== undefined ? action.notice : state.lastSpokenNotice,
      };
    }

    case "SPEECH_ENDED": {
      return {
        ...state,
        status: state.status === "speaking_feedback" ? "idle" : state.status,
        isSpeaking: false,
      };
    }

    case "COMPLETE_SPOKEN_READBACK": {
      if (
        !state.draftSignature ||
        action.draftSignature !== state.draftSignature ||
        (state.workflowStage !== "ready_for_read_back" &&
          state.workflowStage !== "awaiting_confirmation" &&
          !(
            state.workflowStage === "validation_failed" &&
            (state.errorCode === "READ_BACK_REQUIRED" ||
              state.errorCode === "CONFIRMATION_REQUIRED")
          ))
      ) {
        return state;
      }
      return {
        ...state,
        status: "reviewing_draft",
        workflowStage: "awaiting_confirmation",
        readBackCompletedForSignature: state.draftSignature,
        errorCode: null,
        errorMessage: null,
      };
    }

    case "SET_ACCESSIBLE_REVIEW": {
      if (!state.draftSignature || action.draftSignature !== state.draftSignature) {
        return state;
      }
      if (!action.checked) {
        const stillRead = state.readBackCompletedForSignature === state.draftSignature;
        return {
          ...state,
          accessibleReviewForSignature: null,
          confirmedSignature: stillRead ? state.confirmedSignature : null,
          workflowStage: stillRead ? "awaiting_confirmation" : "ready_for_read_back",
          status: "reviewing_draft",
        };
      }
      return {
        ...state,
        status: "reviewing_draft",
        accessibleReviewForSignature: state.draftSignature,
        workflowStage: "awaiting_confirmation",
        errorCode: null,
        errorMessage: null,
      };
    }

    case "CONFIRM_DRAFT": {
      if (!state.draftSignature || !state.parseResult?.requires_confirmation) {
        return {
          ...state,
          workflowStage: "validation_failed",
          confirmedSignature: null,
          errorCode: "NO_CONFIRMED_DRAFT",
          errorMessage: "No verified draft is ready to confirm.",
        };
      }
      const readyByReview =
        hasCompletedReadBackOrReview(state) || Boolean(action.allowSpokenDirect);
      if (!readyByReview) {
        return {
          ...state,
          workflowStage: "validation_failed",
          confirmedSignature: null,
          errorCode: "READ_BACK_REQUIRED",
          errorMessage:
            "Complete spoken read-back or check accessible fact review before confirming.",
        };
      }
      return {
        ...state,
        status: "confirming",
        workflowStage: "confirmed",
        confirmedSignature: state.draftSignature,
        errorCode: null,
        errorMessage: null,
      };
    }

    case "APPLY_DRAFT_CORRECTION": {
      if (!state.parseResult) {
        return state;
      }
      return {
        ...state,
        status: "reviewing_draft",
        workflowStage: "ready_for_read_back",
        readBackCompletedForSignature: null,
        accessibleReviewForSignature: null,
        confirmedSignature: null,
        errorCode: null,
        errorMessage: null,
      };
    }

    case "STALE_BATCH_DETECTED": {
      if (!state.parseResult) {
        return state;
      }
      return {
        ...state,
        status: "reviewing_draft",
        workflowStage: "validation_failed",
        readBackCompletedForSignature: null,
        accessibleReviewForSignature: null,
        confirmedSignature: null,
        errorCode: "STALE_VERSION",
        errorMessage: action.message,
      };
    }

    case "TOGGLE_MUTE": {
      const nextMuted =
        action.muted !== undefined ? action.muted : !state.isMuted;
      return {
        ...state,
        isMuted: nextMuted,
        isSpeaking: nextMuted ? false : state.isSpeaking,
        status:
          nextMuted && state.status === "speaking_feedback"
            ? "idle"
            : state.status,
      };
    }

    case "SET_SPOKEN_NOTICE": {
      return {
        ...state,
        lastSpokenNotice: action.notice,
      };
    }

    case "MARK_SAVING": {
      if (
        state.workflowStage !== "confirmed" ||
        !state.draftSignature ||
        state.confirmedSignature !== state.draftSignature
      ) {
        return {
          ...state,
          workflowStage: "validation_failed",
          errorCode: "CONFIRMATION_REQUIRED",
          errorMessage: "Saving without explicit draft confirmation is blocked.",
        };
      }
      return {
        ...state,
        status: "saving",
        workflowStage: "saving",
        errorCode: null,
        errorMessage: null,
      };
    }

    case "SAVE_FAILED": {
      return {
        ...state,
        status: "error_recovery",
        workflowStage: "save_failed",
        confirmedSignature: action.isValidationError
          ? null
          : state.confirmedSignature,
        errorCode: action.errorCode,
        errorMessage: action.errorMessage,
      };
    }

    case "MARK_SAVED": {
      return {
        ...state,
        status: "saved",
        workflowStage: "saved",
        interimTranscript: "",
        parseResult: null,
        clarificationCandidates: [],
        clarificationContext: null,
        clarificationOptions: [],
        draftSignature: null,
        readBackCompletedForSignature: null,
        accessibleReviewForSignature: null,
        confirmedSignature: null,
        failureCount: 0,
        touchFallbackRecommended: false,
        errorCode: null,
        errorMessage: null,
      };
    }

    case "PAUSE_MIC_FOR_SPEECH": {
      if (
        state.status !== "requesting_permission" &&
        state.status !== "listening"
      ) {
        return state;
      }
      const nextStatus: VoiceMachineStatus =
        state.parseResult?.requires_confirmation &&
        state.parseResult.operations.length > 0
          ? "reviewing_draft"
          : state.parseResult?.intent === "clarify"
            ? "clarifying"
            : "idle";
      return {
        ...state,
        status: nextStatus,
        sessionId: state.sessionId + 1,
        interimTranscript: "",
      };
    }

    case "CANCEL_TO_IDLE": {
      return {
        ...state,
        status: "idle",
        workflowStage: "cancelled",
        sessionId: state.sessionId + 1,
        transcript: "",
        interimTranscript: "",
        parseResult: null,
        clarificationCandidates: [],
        clarificationContext: null,
        clarificationOptions: [],
        draftSignature: null,
        readBackCompletedForSignature: null,
        accessibleReviewForSignature: null,
        confirmedSignature: null,
        failureCount: 0,
        touchFallbackRecommended: false,
        errorCode: null,
        errorMessage: null,
        isSpeaking: false,
      };
    }

    case "RESET_FAILURE_STREAK": {
      return {
        ...state,
        failureCount: 0,
        touchFallbackRecommended: false,
      };
    }
  }
}
