/**
 * Localized Phase 5 resilience, offline pending audio queue, receipt sharing,
 * and privacy/retention disclosures across the 3 active app locales ONLY
 * (`en-IN`, unreviewed `hi-IN`, provisional unreviewed `ta-IN`).
 */

import type { SupportedLocale } from "./strings";
import type { PendingAudioItemState } from "../voice/pendingQueue";

export interface ResilienceCopy {
  connectivity: {
    offlineTitle: string;
    offlineBody: string;
    onlineRestoredTitle: string;
    firstVisitStorageNote: string;
  };
  recorder: {
    recordClipBtn: string;
    stopRecordingBtn: string;
    cancelRecordingBtn: string;
    echoNoiseNote: string;
    micPermissionDenied: string;
    recorderUnsupported: string;
    limitReachedNote: string;
    consentHeading: string;
    consentBody: string;
    consentSaveBtn: string;
    consentDiscardBtn: string;
    retentionPolicyBadge: string;
  };
  pendingQueue: {
    sectionHeading: string;
    pendingBadge: string;
    emptyQueueNote: string;
    freeStoragePrefix: string;
    keylessUploadLimitationNotice: string;
    playClipBtn: string;
    retryUploadBtn: string;
    typeTranscriptBtn: string;
    submitTypedTranscriptBtn: string;
    redictateBtn: string;
    deleteClipBtn: string;
    deletingLabel: string;
    confirmDeleteClip: string;
    recoveredReviewNote: string;
    duplicatePreventedNote: string;
    stateLabels: Record<PendingAudioItemState, string>;
  };
  receiptShare: {
    nativeShareBtn: string;
    downloadReceiptBtn: string;
    shareCancelledOrFailedNotice: string;
    downloadedNotice: string;
    noVerifiedBadgeDisclaimer: string;
  };
  privacyControls: {
    clearLocalCacheQueueBtn: string;
    confirmClearLocalMsg: string;
    clearedLocalSuccess: string;
    retentionPolicyHeading: string;
    retentionPolicyDetails: string;
    volumeLimitsNote: string;
  };
  labels: {
    saveVoiceTranscriptLabel: string;
    minutesUnit: string;
  };
}

export const RESILIENCE_COPY: Record<SupportedLocale, ResilienceCopy> = {
  "en-IN": {
    connectivity: {
      offlineTitle: "Offline right now — read/write ledger sync paused",
      offlineBody:
        "You can inspect cached screens or save a consented voice clip into the local Pending Queue. Confirmed ledger updates wait until server connection returns.",
      onlineRestoredTitle: "Connection restored — pending items can now be reviewed",
      firstVisitStorageNote:
        "App screens cache locally for reliability, while confirmed passbook math lives in the server SQLite database. Browser storage can be cleared by the device when space runs low.",
    },
    recorder: {
      recordClipBtn: "Record Pending Audio Clip",
      stopRecordingBtn: "Stop Recording",
      cancelRecordingBtn: "Discard Recording",
      echoNoiseNote:
        "Browser echo cancellation and noise suppression are requested when supported. Loud machine/household noise can still mishear words — move closer or use touch/text.",
      micPermissionDenied:
        "Microphone permission was denied. Allow microphone access in browser settings or enter details by typing/touch.",
      recorderUnsupported:
        "Audio clip recording is not supported in this browser or context.",
      limitReachedNote:
        "Recording stopped at safe limit (60s / 5 MiB) to protect device storage.",
      consentHeading: "Save this raw audio recording on your device?",
      consentBody:
        "Audio clips stay only inside this browser's IndexedDB pending queue (never uploaded automatically or treated as saved earnings). Kept up to 7 days until deleted.",
      consentSaveBtn: "Save Clip to Pending Queue",
      consentDiscardBtn: "Discard Audio",
      retentionPolicyBadge: "7-day local retention · Delete anytime",
    },
    pendingQueue: {
      sectionHeading: "Pending Audio Input Queue",
      pendingBadge: "Pending input — NOT saved earnings",
      emptyQueueNote: "No pending voice recordings stored on this device.",
      freeStoragePrefix: "Free storage:",
      keylessUploadLimitationNotice:
        "Keyless browser mode cannot transcribe audio files automatically. Play back your recording below and type what you said or re-dictate.",
      playClipBtn: "Play Clip",
      retryUploadBtn: "Retry Server Transcribe",
      typeTranscriptBtn: "Type Transcript",
      submitTypedTranscriptBtn: "Parse Typed Entry",
      redictateBtn: "Re-dictate",
      deleteClipBtn: "Delete Clip",
      deletingLabel: "Deleting...",
      confirmDeleteClip: "Delete this pending audio clip permanently from your device?",
      recoveredReviewNote:
        "Recovered recordings always enter Draft Review so you check against the current batch before anything is saved.",
      duplicatePreventedNote:
        "Already queued or uploading — duplicate triggers are ignored and server saves stay idempotent.",
      stateLabels: {
        pending_offline: "Waiting offline (pending input)",
        ready_for_retry: "Ready to process",
        uploading: "Uploading to server STT...",
        manual_transcript_required: "Playback ready — manual transcript needed",
        failed: "Retry failed — play back or type manually",
      },
    },
    receiptShare: {
      nativeShareBtn: "Share Receipt",
      downloadReceiptBtn: "Download (.txt)",
      shareCancelledOrFailedNotice:
        "Sharing was cancelled or unavailable on this browser. Your receipt preview stays intact — use Copy or Download (.txt). Nothing was sent automatically.",
      downloadedNotice: "Saved text receipt file to your device downloads.",
      noVerifiedBadgeDisclaimer:
        "Worker-reported personal passbook record — never auto-sent and carries no contractor-verified stamp.",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "Clear Local Pending Audio & Shell Cache",
      confirmClearLocalMsg:
        "Delete all locally queued audio clips and cached app shell files on this browser? Confirmed SQLite records on the server remain untouched.",
      clearedLocalSuccess:
        "Cleared local pending audio recordings and app-shell cache from this device.",
      retentionPolicyHeading: "Audio Retention, Storage & Volume Limits",
      retentionPolicyDetails:
        "Consented raw audio clips stay only in local browser IndexedDB for up to 7 days (max 60s / 5 MiB per clip) and are never retained after explicit deletion.",
      volumeLimitsNote:
        "Server ledger records persist in the Docker SQLite volume (kaamgawah_data) without automatic cloud backup; export text receipts or back up your volume manually.",
    },
    labels: {
      saveVoiceTranscriptLabel: "Save voice transcript",
      minutesUnit: "min",
    },
  },

  "hi-IN": {
    connectivity: {
      offlineTitle: "अभी इंटरनेट बंद है — सर्वर लेजर सेव रुका हुआ है",
      offlineBody:
        "आप स्क्रीन देख सकते हैं या अपनी अनुमति से एक वॉइस क्लिप स्थानीय पेंडिंग कतार में रख सकते हैं। पक्का लेजर सेव कनेक्शन लौटने पर ही होगा।",
      onlineRestoredTitle: "कनेक्शन वापस आ गया — पेंडिंग क्लिप की जांच की जा सकती है",
      firstVisitStorageNote:
        "ऐप स्क्रीन ऑफ़लाइन मदद के लिए सेव होती हैं, लेकिन पक्का हिसाब सर्वर SQLite डेटाबेस में रहता है। फोन मेमोरी भरने पर ब्राउज़र स्थानीय डेटा हटा सकता है।",
    },
    recorder: {
      recordClipBtn: "पेंडिंग ऑडियो रिकॉर्ड करें",
      stopRecordingBtn: "रिकॉर्डिंग रोकें",
      cancelRecordingBtn: "रिकॉर्डिंग हटाएँ",
      echoNoiseNote:
        "उपलब्ध होने पर ब्राउज़र से ईको और शोर कम करने का अनुरोध किया जाता है। सिलाई मशीन या घर के शोर में पास से बोलें या टच/टाइप चुनें।",
      micPermissionDenied:
        "माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र सेटिंग से अनुमति दें या नीचे लिखकर / टच से दर्ज करें।",
      recorderUnsupported:
        "इस ब्राउज़र या स्थिति में ऑडियो क्लिप रिकॉर्डिंग उपलब्ध नहीं है।",
      limitReachedNote:
        "स्टोरेज सुरक्षित रखने के लिए रिकॉर्डिंग 60 सेकंड / 5 MiB सीमा पर रुक गई।",
      consentHeading: "क्या यह ऑडियो रिकॉर्डिंग आपके फ़ोन पर सेव करें?",
      consentBody:
        "ऑडियो क्लिप केवल इस ब्राउज़र की पेंडिंग कतार (IndexedDB) में रहती है (यह सेव की गई कमाई नहीं है और अपने आप अपलोड नहीं होती)। अधिकतम 7 दिन या हटाने तक सुरक्षित।",
      consentSaveBtn: "पेंडिंग कतार में सेव करें",
      consentDiscardBtn: "ऑडियो हटाएँ",
      retentionPolicyBadge: "7-दिन स्थानीय संग्रह · कभी भी हटाएँ",
    },
    pendingQueue: {
      sectionHeading: "पेंडिंग ऑडियो कतार",
      pendingBadge: "पेंडिंग इनपुट — पक्की कमाई नहीं",
      emptyQueueNote: "इस डिवाइस पर कोई पेंडिंग ऑडियो क्लिप सेव नहीं है।",
      freeStoragePrefix: "खाली स्थान:",
      keylessUploadLimitationNotice:
        "बिना-कुंजी (Keyless) ब्राउज़र मोड ऑडियो फ़ाइल से अपने-आप टेक्स्ट नहीं बना सकता। नीचे क्लिप सुनें और टाइप करें या फिर से बोलें।",
      playClipBtn: "क्लिप सुनें",
      retryUploadBtn: "सर्वर से फिर कोशिश करें",
      typeTranscriptBtn: "टेक्स्ट लिखें",
      submitTypedTranscriptBtn: "लिखी एंट्री जांचें",
      redictateBtn: "दोबारा बोलें",
      deleteClipBtn: "क्लिप हटाएँ",
      deletingLabel: "हटाया जा रहा है...",
      confirmDeleteClip: "क्या इस पेंडिंग ऑडियो क्लिप को फ़ोन से हमेशा के लिए हटाना है?",
      recoveredReviewNote:
        "पेंडिंग क्लिप से मिला डेटा सेव होने से पहले हमेशा ड्राफ़्ट समीक्षा और ताज़ा बैच जांच से गुज़रेगा।",
      duplicatePreventedNote:
        "पहले से प्रक्रिया में है — दोहरा दबाव अनदेखा किया गया और सर्वर सेव सुरक्षित है।",
      stateLabels: {
        pending_offline: "ऑफ़लाइन प्रतीक्षा में (पेंडिंग इनपुट)",
        ready_for_retry: "जांच के लिए तैयार",
        uploading: "सर्वर STT पर भेजा जा रहा है...",
        manual_transcript_required: "सुनकर टेक्स्ट लिखना ज़रूरी है",
        failed: "कोशिश असफल — सुनकर लिखें या फिर कोशिश करें",
      },
    },
    receiptShare: {
      nativeShareBtn: "रसीद शेयर करें",
      downloadReceiptBtn: "डाउनलोड (.txt)",
      shareCancelledOrFailedNotice:
        "शेयर रद्द हुआ या इस ब्राउज़र में उपलब्ध नहीं है। आपकी रसीद सुरक्षित है — कॉपी या डाउनलोड करें। अपने आप कुछ नहीं भेजा गया।",
      downloadedNotice: "टेक्स्ट रसीद आपके डाउनलोड में सेव हो गई।",
      noVerifiedBadgeDisclaimer:
        "कारीगर-द्वारा दर्ज निजी रिकॉर्ड — अपने आप कोई संदेश नहीं जाता और कोई ठेकेदार-सत्यापित बैज नहीं है।",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "स्थानीय पेंडिंग ऑडियो और कैश साफ़ करें",
      confirmClearLocalMsg:
        "क्या इस ब्राउज़र की सभी पेंडिंग ऑडियो क्लिप और स्थानीय ऐप कैश साफ़ करनी है? सर्वर पर पक्का SQLite डेटा सुरक्षित रहेगा।",
      clearedLocalSuccess:
        "स्थानीय पेंडिंग ऑडियो और ऐप शेल कैश इस डिवाइस से हटा दिया गया।",
      retentionPolicyHeading: "ऑडियो संग्रह, स्टोरेज और बैकअप सीमाएँ",
      retentionPolicyDetails:
        "सहमति से सेव की गई ऑडियो क्लिप केवल ब्राउज़र IndexedDB में अधिकतम 7 दिन (60s / 5 MiB तक) रहती हैं और हटाते ही मिट जाती हैं।",
      volumeLimitsNote:
        "सर्वर लेजर डेटा Docker SQLite वॉल्यूम (kaamgawah_data) में बिना क्लाउड बैकअप के रहता है; ज़रूरी रसीदें डाउनलोड या अलग से सुरक्षित रखें।",
    },
    labels: {
      saveVoiceTranscriptLabel: "बोला गया टेक्स्ट सेव करें",
      minutesUnit: "मिनट",
    },
  },

  "ta-IN": {
    connectivity: {
      offlineTitle: "இணையம் இல்லை — சர்வர் சேமிப்பு நிறுத்தப்பட்டுள்ளது",
      offlineBody:
        "திரைகளைப் பார்க்கலாம் அல்லது உங்கள் அனுமதியுடன் குரல் பதிவை உள்ளூர் நிலுவைப் பட்டியலில் சேமிக்கலாம். இணையம் வந்த பிறகே சர்வர் பதிவு சேமிக்கப்படும்.",
      onlineRestoredTitle: "இணையம் திரும்பியது — நிலுவைப் பதிவுகளைச் சரிபார்க்கலாம்",
      firstVisitStorageNote:
        "திரைகள் உள்ளூரில் சேமிக்கப்படும்; உறுதிப்படுத்தப்பட்ட கணக்கு சர்வர் SQLite-இல் இருக்கும். சாதன இடம் குறையும்போது உலாவி உள்ளூர் தரவை நீக்கக்கூடும்.",
    },
    recorder: {
      recordClipBtn: "நிலுவை ஒலியைப் பதிவு செய்",
      stopRecordingBtn: "பதிவை நிறுத்து",
      cancelRecordingBtn: "பதிவை நீக்கு",
      echoNoiseNote:
        "உலாவி எதிரொலி/இரைச்சல் குறைப்பு கோரப்படும். தையல் இயந்திரம் அல்லது அதிக சத்தத்தில் அருகில் பேசவும் அல்லது டச்/தட்டச்சு பயன்படுத்தவும்.",
      micPermissionDenied:
        "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்பில் அனுமதி வழங்கவும் அல்லது தட்டச்சு/டச் பயன்படுத்தவும்.",
      recorderUnsupported:
        "இந்த உலாவியில் ஒலிப் பதிவு ஆதரிக்கப்படவில்லை.",
      limitReachedNote:
        "சாதன இடத்தைப் பாதுகாக்க 60 விநாடி / 5 MiB எல்லையில் பதிவு நிறுத்தப்பட்டது.",
      consentHeading: "இந்த ஒலிப் பதிவை உங்கள் சாதனத்தில் சேமிக்கவா?",
      consentBody:
        "ஒலிப் பதிவு இந்த உலாவியின் IndexedDB நிலுவையில் மட்டுமே இருக்கும் (உறுதிப்படுத்தப்பட்ட வருமானம் அல்ல; தானாகப் பதிவேறாது). 7 நாட்கள் வரை அல்லது நீக்கும் வரை இருக்கும்.",
      consentSaveBtn: "நிலுவைப் பட்டியலில் சேமி",
      consentDiscardBtn: "ஒலியை நீக்கு",
      retentionPolicyBadge: "7-நாள் உள்ளூர் சேமிப்பு · எப்போதும் நீக்கலாம்",
    },
    pendingQueue: {
      sectionHeading: "நிலுவை ஒலிப் பதிவுப் பட்டியல்",
      pendingBadge: "நிலுவை உள்ளீடு — சேமித்த வருமானம் அல்ல",
      emptyQueueNote: "இந்த சாதனத்தில் நிலுவை ஒலிப் பதிவுகள் எதுவும் இல்லை.",
      freeStoragePrefix: "காலி இடம்:",
      keylessUploadLimitationNotice:
        "சாவி-இல்லா (Keyless) உலாவி முறையில் ஒலிக்கோப்பைத் தானாக உரையாக மாற்ற முடியாது. பதிவைக் கேட்டு கீழே தட்டச்சு செய்யவும் அல்லது மீண்டும் பேசவும்.",
      playClipBtn: "ஒலியைக் கேள்",
      retryUploadBtn: "சர்வர் முயற்சி",
      typeTranscriptBtn: "உரையைத் தட்டச்சு செய்",
      submitTypedTranscriptBtn: "உரையைச் சரிபார்",
      redictateBtn: "மீண்டும் பேசு",
      deleteClipBtn: "பதிவை நீக்கு",
      deletingLabel: "நீக்குகிறது...",
      confirmDeleteClip: "இந்த நிலுவை ஒலிப் பதிவைச் சாதனத்திலிருந்து நிரந்தரமாக நீக்கவா?",
      recoveredReviewNote:
        "மீட்கப்பட்ட பதிவுகள் சேமிப்பதற்கு முன் எப்போதும் வரைவு சரிபார்ப்பு மற்றும் தற்போதைய தொகுப்புச் சரிபார்ப்பிற்குச் செல்லும்.",
      duplicatePreventedNote:
        "ஏற்கனவே செயல்பாட்டில் உள்ளது — நகல் முயற்சி தவிர்க்கப்பட்டது.",
      stateLabels: {
        pending_offline: "ஆஃப்லைனில் காத்திருக்கிறது",
        ready_for_retry: "செயலாக்கத் தயார்",
        uploading: "சர்வர் STT-க்கு அனுப்புகிறது...",
        manual_transcript_required: "கேட்டு தட்டச்சு செய்யவும்",
        failed: "முயற்சி தோல்வி — கேட்டு தட்டச்சு செய்யவும்",
      },
    },
    receiptShare: {
      nativeShareBtn: "ரசீதைப் பகிர்",
      downloadReceiptBtn: "பதிவிறக்கு (.txt)",
      shareCancelledOrFailedNotice:
        "பகிர்வு ரத்து செய்யப்பட்டது அல்லது இந்த உலாவியில் இல்லை. உங்கள் ரசீது பாதுகாப்பாக உள்ளது — நகலெடுக்கவும் அல்லது பதிவிறக்கவும்.",
      downloadedNotice: "உரை ரசீது உங்கள் சாதனத்தில் பதிவிறக்கப்பட்டது.",
      noVerifiedBadgeDisclaimer:
        "தொழிலாளர் பதிவு செய்த தனிப்பட்ட விவரம் — தானியங்கி செய்தி இல்லை; ஒப்பந்ததாரர் சரிபார்த்த முத்திரை இல்லை.",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "உள்ளூர் நிலுவை ஒலி & கேஷை நீக்கு",
      confirmClearLocalMsg:
        "இந்த உலாவியில் உள்ள அனைத்து நிலுவை ஒலிப் பதிவுகளையும் கேஷையும் நீக்கவா? சர்வரில் உள்ள SQLite பதிவுகள் அப்படியே இருக்கும்.",
      clearedLocalSuccess:
        "உள்ளூர் நிலுவை ஒலிப் பதிவுகளும் பயன்பாட்டுக் கேஷும் நீக்கப்பட்டன.",
      retentionPolicyHeading: "ஒலி சேமிப்பு, இடம் & காப்பு வரம்புகள்",
      retentionPolicyDetails:
        "அனுமதியுடன் சேமித்த ஒலிப் பதிவுகள் உலாவி IndexedDB-இல் அதிகபட்சம் 7 நாட்கள் (60s / 5 MiB) மட்டுமே இருக்கும்; நீக்கியவுடன் அழிக்கப்படும்.",
      volumeLimitsNote:
        "சர்வர் கணக்குகள் Docker SQLite தொகுதியில் (kaamgawah_data) தானியங்கி மேகக் காப்பு இன்றி சேமிக்கப்படுகின்றன; முக்கிய ரசீதுகளைப் பதிவிறக்கி வைக்கவும்.",
    },
    labels: {
      saveVoiceTranscriptLabel: "பேச்சு உரையைச் சேமிக்கவும்",
      minutesUnit: "நிமி",
    },
  },
};

export function getResilienceCopy(locale: SupportedLocale): ResilienceCopy {
  return RESILIENCE_COPY[locale];
}

