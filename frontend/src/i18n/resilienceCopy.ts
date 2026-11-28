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

  "te-IN": {
    connectivity: {
      offlineTitle: "ఇంటర్నెట్ లేదు — లెడ్జర్ సింక్ నిలిపివేయబడింది",
      offlineBody:
        "మీరు స్క్రీన్లను చూడవచ్చు లేదా స్థానిక పెండింగ్ జాబితాలో ఆడియో రికార్డ్ చేయవచ్చు. ఇంటర్నెట్ వచ్చిన తర్వాత సర్వర్‌లో సేవ్ అవుతుంది.",
      onlineRestoredTitle: "కనెక్షన్ పునరుద్ధరించబడింది",
      firstVisitStorageNote:
        "పాస్‌బుక్ స్క్రీన్‌లు స్థానికంగా కాష్ చేయబడతాయి. ధృవీకరించబడిన లెక్కలు సర్వర్ డేటాబేస్‌లో ఉంటాయి.",
    },
    recorder: {
      recordClipBtn: "పెండింగ్ ఆడియో రికార్డ్ చేయండి",
      stopRecordingBtn: "రికార్డింగ్ ఆపండి",
      cancelRecordingBtn: "రికార్డింగ్ రద్దు",
      echoNoiseNote:
        "శబ్దం ఎక్కువగా ఉంటే మైక్‌కు దగ్గరగా మాట్లాడండి లేదా టైప్ చేయండి.",
      micPermissionDenied:
        "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించండి లేదా టైప్ చేయండి.",
      recorderUnsupported:
        "ఈ బ్రౌజర్‌లో ఆడియో రికార్డింగ్ మద్దతు లేదు.",
      limitReachedNote:
        "మెమరీని ఆదా చేయడానికి 60 సెకన్లు / 5 MiB వద్ద రికార్డింగ్ ఆపబడింది.",
      consentHeading: "ఈ ఆడియో క్లిప్‌ను మీ పరికరంలో సేవ్ చేయాలా?",
      consentBody:
        "ఈ ఆడియో మీ బ్రౌజర్‌లో మాత్రమే ఉంటుంది (ధృవీకరించబడిన సంపాదన కాదు). 7 రోజుల వరకు లేదా మీరు తొలగించే వరకు ఉంటుంది.",
      consentSaveBtn: "పెండింగ్ జాబితాలో సేవ్ చేయండి",
      consentDiscardBtn: "ఆడియో తొలగించండి",
      retentionPolicyBadge: "7-రోజుల స్థానిక నిల్వ · ఎప్పుడైనా తొలగించవచ్చు",
    },
    pendingQueue: {
      sectionHeading: "పెండింగ్ ఆడియో జాబితా",
      pendingBadge: "పెండింగ్ నమోదు — ఇంకా లెడ్జర్‌లో నమోదు కాలేదు",
      emptyQueueNote: "ఈ పరికరంలో పెండింగ్ ఆడియో క్లిప్‌లు లేవు.",
      freeStoragePrefix: "ఖాళీ స్థలం:",
      keylessUploadLimitationNotice:
        "కీలెస్ మోడ్‌లో ఆడియోను నేరుగా టెక్స్ట్‌గా మార్చలేము. విని టైప్ చేయండి లేదా మళ్లీ మాట్లాడండి.",
      playClipBtn: "వినండి",
      retryUploadBtn: "సర్వర్ ప్రయత్నం",
      typeTranscriptBtn: "టెక్స్ట్ టైప్ చేయండి",
      submitTypedTranscriptBtn: "టెక్స్ట్ సరిచూడండి",
      redictateBtn: "మళ్లీ మాట్లాడండి",
      deleteClipBtn: "క్లిప్ తొలగించండి",
      deletingLabel: "తొలగిస్తోంది...",
      confirmDeleteClip: "ఈ ఆడియో క్లిప్‌ను శాశ్వతంగా తొలగించాలా?",
      recoveredReviewNote:
        "పునరుద్ధరించిన రికార్డులు సేవ్ చేసే ముందు తనిఖీకి వెళ్తాయి.",
      duplicatePreventedNote:
        "ఇప్పటికే ప్రక్రియలో ఉంది — నకిలీ ప్రయత్నం నిరోధించబడింది.",
      stateLabels: {
        pending_offline: "ఆఫ్‌లైన్‌లో వేచి ఉంది",
        ready_for_retry: "సిద్ధంగా ఉంది",
        uploading: "సర్వర్‌కు పంపుతోంది...",
        manual_transcript_required: "విని టైప్ చేయండి",
        failed: "ప్రయత్నం విఫలమైంది — విని టైప్ చేయండి",
      },
    },
    receiptShare: {
      nativeShareBtn: "రసీదు షేర్ చేయండి",
      downloadReceiptBtn: "డౌన్‌లోడ్ (.txt)",
      shareCancelledOrFailedNotice:
        "షేరింగ్ రద్దు చేయబడింది. మీ రసీదు సురక్షితంగా ఉంది — కాపీ చేయండి లేదా డౌన్‌లోడ్ చేయండి.",
      downloadedNotice: "రసీదు మీ పరికరంలో డౌన్‌లోడ్ చేయబడింది.",
      noVerifiedBadgeDisclaimer:
        "కార్మికుడు నమోదు చేసిన వ్యక్తిగత సారాంశం — కాంట్రాక్టర్ ధృవీకరణ ముద్ర కాదు.",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "స్థానిక ఆడియో & కాష్ క్లియర్ చేయండి",
      confirmClearLocalMsg:
        "ఈ బ్రౌజర్‌లోని పెండింగ్ ఆడియో మరియు కాష్‌ను తొలగించాలా? సర్వర్‌లోని రికార్డులు చెక్కుచెదరకుండా ఉంటాయి.",
      clearedLocalSuccess:
        "స్థానిక పెండింగ్ ఆడియో మరియు యాప్ కాష్ తొలగించబడ్డాయి.",
      retentionPolicyHeading: "ఆడియో నిల్వ మరియు గోప్యత",
      retentionPolicyDetails:
        "అనుమతితో సేవ్ చేసిన ఆడియో బ్రౌజర్‌లో గరిష్టంగా 7 రోజులు మాత్రమే ఉంటుంది; తొలగించగానే శాశ్వతంగా పోతుంది.",
      volumeLimitsNote:
        "సర్వర్ లెక్కలు డాకర్ వాల్యూమ్‌లో సురక్షితంగా ఉంటాయి.",
    },
    labels: {
      saveVoiceTranscriptLabel: "వాయిస్ టెక్స్ట్ సేవ్ చేయండి",
      minutesUnit: "నిమిషాలు",
    },
  },

  "kn-IN": {
    connectivity: {
      offlineTitle: "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವಿಲ್ಲ — ಲೆಡ್ಜರ್ ಸಿಂಕ್ ಸ್ಥಗಿತಗೊಂಡಿದೆ",
      offlineBody:
        "ನೀವು ಸ್ಕ್ರೀನ್‌ಗಳನ್ನು ನೋಡಬಹುದು ಅಥವಾ ಸ್ಥಳೀಯ ಪೆಂಡಿಂಗ್ ಪಟ್ಟಿಯಲ್ಲಿ ಆಡಿಯೋ ರೆಕಾರ್ಡ್ ಮಾಡಬಹುದು. ಇಂಟರ್ನೆಟ್ ಬಂದ ನಂತರ ಸರ್ವರ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ.",
      onlineRestoredTitle: "ಸಂಪರ್ಕ ಮರುಸ್ಥಾಪನೆಯಾಗಿದೆ",
      firstVisitStorageNote:
        "ಪಾಸ್‌ಬುಕ್ ಸ್ಕ್ರೀನ್‌ಗಳು ಸ್ಥಳೀಯವಾಗಿ ಸಂಗ್ರಹವಾಗುತ್ತವೆ. ದೃಢಪಡಿಸಿದ ಲೆಕ್ಕಗಳು ಸರ್ವರ್ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿರುತ್ತವೆ.",
    },
    recorder: {
      recordClipBtn: "ಪೆಂಡಿಂಗ್ ಆಡಿಯೋ ರೆಕಾರ್ಡ್ ಮಾಡಿ",
      stopRecordingBtn: "ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ",
      cancelRecordingBtn: "ರೆಕಾರ್ಡಿಂಗ್ ರದ್ದುಮಾಡಿ",
      echoNoiseNote:
        "ಹೆಚ್ಚು ಶಬ್ದವಿದ್ದರೆ ಮೈಕ್‌ಗೆ ಹತ್ತಿರವಾಗಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
      micPermissionDenied:
        "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ.",
      recorderUnsupported:
        "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಆಡಿಯೋ ರೆಕಾರ್ಡಿಂಗ್ ಬೆಂಬಲವಿಲ್ಲ.",
      limitReachedNote:
        "ಮೆಮೊರಿ ಉಳಿಸಲು 60 ಸೆಕೆಂಡು / 5 MiB ಮಿತಿಯಲ್ಲಿ ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ.",
      consentHeading: "ಈ ಆಡಿಯೋ ಕ್ಲಿಪ್ ಅನ್ನು ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಬೇಕೇ?",
      consentBody:
        "ಈ ಆಡಿಯೋ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತದೆ (ದೃಢಪಡಿಸಿದ ಗಳಿಕೆಯಲ್ಲ). 7 ದಿನಗಳವರೆಗೆ ಅಥವಾ ನೀವು ಅಳಿಸುವವರೆಗೆ ಇರುತ್ತದೆ.",
      consentSaveBtn: "ಪೆಂಡಿಂಗ್ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಸಿ",
      consentDiscardBtn: "ಆಡಿಯೋ ಅಳಿಸಿ",
      retentionPolicyBadge: "7-ದಿನಗಳ ಸ್ಥಳೀಯ ಸಂಗ್ರಹಣೆ · ಯಾವಾಗ ಬೇಕಾದರೂ ಅಳಿಸಬಹುದು",
    },
    pendingQueue: {
      sectionHeading: "ಪೆಂಡಿಂಗ್ ಆಡಿಯೋ ಪಟ್ಟಿ",
      pendingBadge: "ಪೆಂಡಿಂಗ್ ದಾಖಲೆ — ಇನ್ನೂ ಲೆಡ್ಜರ್‌ನಲ್ಲಿ ನಮೂದಾಗಿಲ್ಲ",
      emptyQueueNote: "ಈ ಸಾಧನದಲ್ಲಿ ಯಾವುದೇ ಪೆಂಡಿಂಗ್ ಆಡಿಯೋ ಕ್ಲಿಪ್‌ಗಳಿಲ್ಲ.",
      freeStoragePrefix: "ಖಾಲಿ ಸ್ಥಳ:",
      keylessUploadLimitationNotice:
        "ಕೀಲೆಸ್ ಮೋಡ್‌ನಲ್ಲಿ ಆಡಿಯೋವನ್ನು ನೇರವಾಗಿ ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಲಾಗುವುದಿಲ್ಲ. ಕೇಳಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮತ್ತೆ ಮಾತನಾಡಿ.",
      playClipBtn: "ಕೇಳಿ",
      retryUploadBtn: "ಸರ್ವರ್ ಪ್ರಯತ್ನ",
      typeTranscriptBtn: "ಪಠ್ಯ ಟೈಪ್ ಮಾಡಿ",
      submitTypedTranscriptBtn: "ಪಠ್ಯ ಪರಿಶೀಲಿಸಿ",
      redictateBtn: "ಮತ್ತೆ ಮಾತನಾಡಿ",
      deleteClipBtn: "ಕ್ಲಿಪ್ ಅಳಿಸಿ",
      deletingLabel: "ಅಳಿಸಲಾಗುತ್ತಿದೆ...",
      confirmDeleteClip: "ಈ ಆಡಿಯೋ ಕ್ಲಿಪ್ ಅನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಬೇಕೇ?",
      recoveredReviewNote:
        "ಮರುಪಡೆದ ದಾಖಲೆಗಳು ಉಳಿಸುವ ಮೊದಲು ಪರಿಶೀಲನೆಗೆ ಹೋಗುತ್ತವೆ.",
      duplicatePreventedNote:
        "ಈಗಾಗಲೇ ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ — ನಕಲು ಪ್ರಯತ್ನವನ್ನು ತಡೆಯಲಾಗಿದೆ.",
      stateLabels: {
        pending_offline: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕಾಯುತ್ತಿದೆ",
        ready_for_retry: "ಸಿದ್ಧವಾಗಿದೆ",
        uploading: "ಸರ್ವರ್‌ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...",
        manual_transcript_required: "ಕೇಳಿ ಟೈಪ್ ಮಾಡಿ",
        failed: "ಪ್ರಯತ್ನ ವಿಫಲವಾಗಿದೆ — ಕೇಳಿ ಟೈಪ್ ಮಾಡಿ",
      },
    },
    receiptShare: {
      nativeShareBtn: "ರಶೀದಿ ಹಂಚಿಕೊಳ್ಳಿ",
      downloadReceiptBtn: "ಡೌನ್‌ಲೋಡ್ (.txt)",
      shareCancelledOrFailedNotice:
        "ಹಂಚಿಕೊಳ್ಳುವುದು ರದ್ದಾಗಿದೆ. ನಿಮ್ಮ ರಶೀದಿ ಸುರಕ್ಷಿತವಾಗಿದೆ — ನಕಲಿಸಿ ಅಥವಾ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.",
      downloadedNotice: "ರಶೀದಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ.",
      noVerifiedBadgeDisclaimer:
        "ಕಾರ್ಮಿಕರು ದಾಖಲಿಸಿದ ವೈಯಕ್ತಿಕ ಸಾರಾಂಶ — ಗುತ್ತಿಗೆದಾರರ ಪ್ರಮಾಣೀಕೃತ ಮುದ್ರೆಯಲ್ಲ.",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "ಸ್ಥಳೀಯ ಆಡಿಯೋ & ಕ್ಯಾಶ್ ತೆರವುಗೊಳಿಸಿ",
      confirmClearLocalMsg:
        "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿರುವ ಪೆಂಡಿಂಗ್ ಆಡಿಯೋ ಮತ್ತು ಕ್ಯಾಶ್ ಅಳಿಸಬೇಕೇ? ಸರ್ವರ್ ದಾಖಲೆಗಳು ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.",
      clearedLocalSuccess:
        "ಸ್ಥಳೀಯ ಪೆಂಡಿಂಗ್ ಆಡಿಯೋ ಮತ್ತು ಅಪ್ಲಿಕೇಶನ್ ಕ್ಯಾಶ್ ಅಳಿಸಲಾಗಿದೆ.",
      retentionPolicyHeading: "ಆಡಿಯೋ ಸಂಗ್ರಹಣೆ ಮತ್ತು ಗೌಪ್ಯತೆ",
      retentionPolicyDetails:
        "ಅನುಮತಿಯೊಂದಿಗೆ ಉಳಿಸಿದ ಆಡಿಯೋ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಗರಿಷ್ಠ 7 ದಿನಗಳವರೆಗೆ ಮಾತ್ರ ಇರುತ್ತದೆ; ಅಳಿಸಿದ ನಂತರ ಶಾಶ್ವತವಾಗಿ ತೆಗೆಯಲಾಗುತ್ತದೆ.",
      volumeLimitsNote:
        "ಸರ್ವರ್ ಲೆಕ್ಕಗಳು ಡಾಕರ್ ವಾಲ್ಯೂಮ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.",
    },
    labels: {
      saveVoiceTranscriptLabel: "ಧ್ವನಿ ಪಠ್ಯವನ್ನು ಉಳಿಸಿ",
      minutesUnit: "ನಿಮಿಷ",
    },
  },

  "ml-IN": {
    connectivity: {
      offlineTitle: "ഇന്റർനെറ്റ് ഇല്ല — ലെഡ്ജർ സമന്വയം നിർത്തിവെച്ചു",
      offlineBody:
        "നിങ്ങൾക്ക് സ്ക്രീനുകൾ പരിശോധിക്കാം അല്ലെങ്കിൽ വോയ്സ് ക്ലിപ്പ് ലോക്കൽ പെൻഡിംഗ് ലിസ്റ്റിൽ സേവ് ചെയ്യാം. ഇന്റർനെറ്റ് വരുമ്പോൾ സെർവറിലേക്ക് മാറ്റാം.",
      onlineRestoredTitle: "കണക്ഷൻ പുനഃസ്ഥാപിച്ചു",
      firstVisitStorageNote:
        "പാസ്ബുക്ക് സ്ക്രീനുകൾ ലോക്കലായി സൂക്ഷിക്കുന്നു. സ്ഥിരീകരിച്ച കണക്കുകൾ സെർവർ ഡാറ്റാബേസിൽ ഉണ്ടാകും.",
    },
    recorder: {
      recordClipBtn: "പെൻഡിംഗ് ഓഡിയോ റെക്കോർഡ് ചെയ്യുക",
      stopRecordingBtn: "റെക്കോർഡിംഗ് നിർത്തുക",
      cancelRecordingBtn: "റെക്കോർഡിംഗ് റദ്ദാക്കുക",
      echoNoiseNote:
        "ശബ്ദമുള്ള അന്തരീക്ഷത്തിൽ മൈക്കിനടുത്ത് സംസാരിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.",
      micPermissionDenied:
        "മൈക്രോഫോൺ അനുമതി നിഷേധിച്ചു. ബ്രൗസർ ക്രമീകരണത്തിൽ അനുമതി നൽകുക.",
      recorderUnsupported:
        "ഈ ബ്രൗസറിൽ ഓഡിയോ റെക്കോർഡിംഗ് പിന്തുണയില്ല.",
      limitReachedNote:
        "മെമ്മറി ലാഭിക്കാൻ 60 സെക്കൻഡ് / 5 MiB പരിധിയിൽ റെക്കോർഡിംഗ് നിർത്തി.",
      consentHeading: "ഈ ഓഡിയോ ക്ലിപ്പ് നിങ്ങളുടെ ഫോണിൽ സൂക്ഷിക്കണോ?",
      consentBody:
        "ഈ ഓഡിയോ നിങ്ങളുടെ ബ്രൗസറിൽ മാത്രമേ ഉണ്ടാകൂ (സ്ഥിരീകരിച്ച വരുമാനമല്ല). 7 ദിവസം വരെ അല്ലെങ്കിൽ നിങ്ങൾ ഒഴിവാക്കുന്നത് വരെ ഉണ്ടാകും.",
      consentSaveBtn: "പെൻഡിംഗ് ലിസ്റ്റിൽ സേവ് ചെയ്യുക",
      consentDiscardBtn: "ഓഡിയോ ഒഴിവാക്കുക",
      retentionPolicyBadge: "7-ദിവസത്തെ ലോക്കൽ സൂക്ഷിപ്പ് · എപ്പോഴും ഒഴിവാക്കാം",
    },
    pendingQueue: {
      sectionHeading: "പെൻഡിംഗ് ഓഡിയോ ലിസ്റ്റ്",
      pendingBadge: "പെൻഡിംഗ് എൻട്രി — ഇതുവരെ അക്കൗണ്ടിൽ ചേർത്തിട്ടില്ല",
      emptyQueueNote: "ഈ ഉപകരണത്തിൽ പെൻഡിംഗ് ഓഡിയോ ക്ലിപ്പുകളൊന്നുമില്ല.",
      freeStoragePrefix: "ഒഴിഞ്ഞ സ്ഥലം:",
      keylessUploadLimitationNotice:
        "കീലസ്സ് രീതിയിൽ ഓഡിയോ നേരിട്ട് ടെക്സ്റ്റാക്കാൻ കഴിയില്ല. കേട്ടുനോക്കി താഴെ ടൈപ്പ് ചെയ്യുക അല്ലെങ്കിൽ വീണ്ടും സംസാരിക്കുക.",
      playClipBtn: "കേൾക്കൂ",
      retryUploadBtn: "സെർവർ ശ്രമം",
      typeTranscriptBtn: "ടെക്സ്റ്റ് ടൈപ്പ് ചെയ്യുക",
      submitTypedTranscriptBtn: "ടെക്സ്റ്റ് പരിശോധിക്കുക",
      redictateBtn: "വീണ്ടും സംസാരിക്കുക",
      deleteClipBtn: "ക്ലിപ്പ് ഒഴിവാക്കുക",
      deletingLabel: "ഒഴിവാക്കുന്നു...",
      confirmDeleteClip: "ഈ ഓഡിയോ ക്ലിപ്പ് പൂർണ്ണമായി ഒഴിവാക്കണോ?",
      recoveredReviewNote:
        "വീണ്ടെടുത്ത രേഖകൾ സേവ് ചെയ്യുന്നതിന് മുമ്പ് പരിശോധനയ്ക്കായി നൽകും.",
      duplicatePreventedNote:
        "ഇതിനകം പ്രോസസിംഗിലാണ് — ആവർത്തിച്ചുള്ള ശ്രമം ഒഴിവാക്കി.",
      stateLabels: {
        pending_offline: "ഓഫ്‌ലൈനിൽ കാത്തിരിക്കുന്നു",
        ready_for_retry: "തയ്യാറാണ്",
        uploading: "സെർവറിലേക്ക് അയക്കുന്നു...",
        manual_transcript_required: "കേട്ട് ടൈപ്പ് ചെയ്യുക",
        failed: "ശ്രമം പരാജയപ്പെട്ടു — കേട്ട് ടൈപ്പ് ചെയ്യുക",
      },
    },
    receiptShare: {
      nativeShareBtn: "രസീത് പങ്കിടുക",
      downloadReceiptBtn: "ഡൗൺലോഡ് (.txt)",
      shareCancelledOrFailedNotice:
        "പങ്കിടൽ റദ്ദാക്കി. നിങ്ങളുടെ രസീത് സുരക്ഷിതമാണ് — കോപ്പി ചെയ്യുകയോ ഡൗൺലോഡ് ചെയ്യുകയോ ചെയ്യാം.",
      downloadedNotice: "രസീത് നിങ്ങളുടെ ഫോണിൽ ഡൗൺലോഡ് ചെയ്തു.",
      noVerifiedBadgeDisclaimer:
        "തൊഴിലാളി നൽകിയ വ്യക്തിഗത സംഗ്രഹം — കോൺട്രാക്ടർ അംഗീകരിച്ച മുദ്രയല്ല.",
    },
    privacyControls: {
      clearLocalCacheQueueBtn: "ലോക്കൽ ഓഡിയോയും കാഷും മായ്ക്കുക",
      confirmClearLocalMsg:
        "ഈ ബ്രൗസറിലെ പെൻഡിംഗ് ഓഡിയോയും കാഷും ഒഴിവാക്കണോ? സെർവറിലെ വിവരങ്ങൾ സുരക്ഷിതമായിരിക്കും.",
      clearedLocalSuccess:
        "ലോക്കൽ പെൻഡിംഗ് ഓഡിയോയും ആപ്പ് കാഷും ഒഴിവാക്കി.",
      retentionPolicyHeading: "ഓഡിയോ സൂക്ഷിപ്പും സ്വകാര്യതയും",
      retentionPolicyDetails:
        "അനുമതിയോടെ സൂക്ഷിച്ച ഓഡിയോ ബ്രൗസറിൽ പരമാവധി 7 ദിവസം മാത്രമേ ഉണ്ടാകൂ; ഒഴിവാക്കിയാൽ പൂർണ്ണമായും മായും.",
      volumeLimitsNote:
        "സെർവർ വിവരങ്ങൾ ഡോക്കർ വോളിയത്തിൽ സുരക്ഷിതമായിരിക്കും.",
    },
    labels: {
      saveVoiceTranscriptLabel: "ശബ്ദ ടെക്സ്റ്റ് സേവ് ചെയ്യുക",
      minutesUnit: "മിനിറ്റ്",
    },
  },
};

export function getResilienceCopy(locale: SupportedLocale): ResilienceCopy {
  return RESILIENCE_COPY[locale];
}

