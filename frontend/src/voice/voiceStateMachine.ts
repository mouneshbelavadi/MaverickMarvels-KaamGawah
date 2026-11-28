/**
 * Explicit voice session state machine for KaamGawah — Bolti Passbook.
 *
 * Enforces strict separation between microphone capture, transcript parsing,
 * narrow clarification, draft review, spoken/touch confirmation, server save,
 * TTS feedback, and 2-failure touch/text recovery. Every asynchronous capture
 * or parse transition checks `sessionId` so obsolete callbacks cannot corrupt
 * the active session.
 */

import type { CandidateOrderDTO, VoiceParseResponse } from "../api/client";

/** Explicit 11-state lifecycle for KaamGawah voice capture and review. */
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

/** Immutable state snapshot tracked for the active voice session. */
export interface VoiceSessionState {
  status: VoiceMachineStatus;
  sessionId: number;
  transcript: string;
  interimTranscript: string;
  parseResult: VoiceParseResponse | null;
  clarificationCandidates: CandidateOrderDTO[];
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
  | { type: "TOGGLE_MUTE"; muted?: boolean }
  | { type: "SET_SPOKEN_NOTICE"; notice: string | null }
  | { type: "MARK_SAVING" }
  | { type: "MARK_SAVED" }
  | { type: "CANCEL_TO_IDLE" }
  | { type: "RESET_FAILURE_STREAK" };

/** Creates the clean initial idle state for a voice session. */
export function createInitialVoiceState(): VoiceSessionState {
  return {
    status: "idle",
    sessionId: 0,
    transcript: "",
    interimTranscript: "",
    parseResult: null,
    clarificationCandidates: [],
    failureCount: 0,
    touchFallbackRecommended: false,
    errorCode: null,
    errorMessage: null,
    isMuted: false,
    isSpeaking: false,
    lastSpokenNotice: null,
  };
}

function shouldPreserveDraftContext(status: VoiceMachineStatus): boolean {
  return status === "reviewing_draft" || status === "clarifying";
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
    return {
      ...state,
      status: "clarifying",
      parseResult: response,
      clarificationCandidates: response.candidate_orders,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (response.intent === "unsupported") {
    const nextFail = state.failureCount + 1;
    return {
      ...state,
      status: "error_recovery",
      parseResult: response,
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
      parseResult: response,
      clarificationCandidates: [],
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (response.intent === "confirm") {
    const canConfirmCurrentDraft =
      (state.status === "reviewing_draft" || state.status === "processing") &&
      Boolean(state.parseResult?.requires_confirmation);

    if (canConfirmCurrentDraft) {
      return {
        ...state,
        status: "confirming",
        errorCode: null,
        errorMessage: null,
      };
    }

    // Never confirm or mutate when no reviewed draft is awaiting confirmation.
    if (
      state.status === "clarifying" ||
      state.clarificationCandidates.length > 0
    ) {
      return {
        ...state,
        status: "clarifying",
        errorCode: null,
        errorMessage: null,
      };
    }

    return {
      ...state,
      status: "idle",
      parseResult: null,
      clarificationCandidates: [],
      errorCode: null,
      errorMessage: null,
    };
  }

  if (response.intent === "cancel" || response.intent === "navigate") {
    return {
      ...state,
      status: "idle",
      transcript: response.intent === "cancel" ? "" : state.transcript,
      interimTranscript: "",
      parseResult: response.intent === "navigate" ? response : null,
      clarificationCandidates: [],
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  if (isDraftIntent(response.intent)) {
    return {
      ...state,
      status: "reviewing_draft",
      parseResult: response,
      clarificationCandidates: response.candidate_orders,
      failureCount: 0,
      touchFallbackRecommended: false,
      errorCode: null,
      errorMessage: null,
    };
  }

  return state;
}

/**
 * Pure state reducer driving KaamGawah voice capture, parse routing,
 * session-ID stale-callback rejection, TTS playback state, and error recovery.
 */
export function voiceReducer(
  state: VoiceSessionState,
  action: VoiceAction,
): VoiceSessionState {
  switch (action.type) {
    case "BEGIN_MIC_REQUEST": {
      const keepDraft = shouldPreserveDraftContext(state.status);
      return {
        ...state,
        status: "requesting_permission",
        sessionId: state.sessionId + 1,
        transcript: "",
        interimTranscript: "",
        parseResult: keepDraft ? state.parseResult : null,
        clarificationCandidates: keepDraft ? state.clarificationCandidates : [],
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
          transcript: action.transcript,
          interimTranscript: "",
          errorCode: null,
          errorMessage: null,
        };
      }

      const keepDraft = shouldPreserveDraftContext(state.status);
      return {
        ...state,
        status: "processing",
        sessionId: state.sessionId + 1,
        transcript: action.transcript,
        interimTranscript: "",
        parseResult: keepDraft ? state.parseResult : null,
        clarificationCandidates: keepDraft ? state.clarificationCandidates : [],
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
        interimTranscript: "",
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
      return {
        ...state,
        status: "saving",
        errorCode: null,
        errorMessage: null,
      };
    }

    case "MARK_SAVED": {
      return {
        ...state,
        status: "saved",
        interimTranscript: "",
        parseResult: null,
        clarificationCandidates: [],
        failureCount: 0,
        touchFallbackRecommended: false,
        errorCode: null,
        errorMessage: null,
      };
    }

    case "CANCEL_TO_IDLE": {
      return {
        ...state,
        status: "idle",
        sessionId: state.sessionId + 1,
        transcript: "",
        interimTranscript: "",
        parseResult: null,
        clarificationCandidates: [],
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
