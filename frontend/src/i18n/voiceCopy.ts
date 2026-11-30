/**
 * Localized voice interaction, capability honesty, and query read-back copy
 * for KaamGawah — Bolti Passbook across the 6 implemented app locales:
 *   - `en-IN` (English baseline)
 *   - `hi-IN` (Hindi / Hinglish — speaker review pending)
 *   - `kn-IN` (Kannada / Kanglish — speaker review pending)
 *   - `ta-IN` (Tamil / Tanglish — speaker review pending)
 *   - `te-IN` (Telugu — UI dictionary/numbers, speaker review pending)
 *   - `ml-IN` (Malayalam — UI dictionary/numbers, speaker review pending)
 *
 * `mr-IN` remains deferred and unimplemented. Browser STT/TTS availability and
 * installed language voices are always probed at runtime.
 */

import type { VoiceMachineStatus, WorkflowStage } from "../voice/voiceStateMachine";
import type { SupportedLocale } from "./strings";

/** Phase 6 voice intent labels surfaced in review cards and clarification headers. */
export type VoiceIntentLabelKey =
  | "resolve_rework"
  | "close_batch"
  | "reopen_batch"
  | "query_payments"
  | "query_rework"
  | "query_unpaid_work";

/** Complete Phase 4 + Phase 6 localized UI dictionary for voice capture, TTS, and fallback. */
export interface VoiceCopy {
  /** Human-readable status badges for every explicit `VoiceMachineStatus`. */
  statusBadges: Record<VoiceMachineStatus, string>;

  /** Hero push-to-talk & manual transcript controls. */
  holdOrTapToSpeak: string;
  listeningNowHint: string;
  stopListeningBtn: string;
  cancelVoiceBtn: string;
  submitManualTranscriptBtn: string;
  manualInputLabel: string;
  manualInputPlaceholder: string;
  voiceReviewNote: string;

  /** Runtime capability & user-triggered TTS audio controls. */
  micReadyLabel: string;
  micUnavailableInsecure: string;
  micUnsupportedBrowser: string;
  micLanguageUnsupported: string;
  micDeniedRecovery: string;
  micHardwareUnavailable: string;
  micNetworkError: string;
  micInterruptedMessage: string;
  noSpeechMessage: string;
  readSummaryBtn: string;
  readBalanceBtn: string;
  readAnswerBtn: string;
  stopSpeakingBtn: string;
  muteAudioLabel: string;
  unmuteAudioLabel: string;
  ttsVoiceMissingNote: string;

  /** Narrow disambiguation & 2-failure touch/text escalation. */
  chooseBatchHeading: string;
  chooseDateHeading: string;
  choosePeriodHeading: string;
  choosePersonHeading: string;
  clarifyReworkTitle: string;
  twoFailureTitle: string;
  twoFailureBody: string;
  switchToTouchBtn: string;
  spokenConfirmHint: string;

  /** Phase 6 follow-up & closure notices and intent labels. */
  intentLabels: Record<VoiceIntentLabelKey, string>;
  unresolvedClosureNotice: string;
  followUpAttachedNote: string;

  /** Read-only query answer card (no autoplay on load). */
  queryAnswerHeading: string;
  noAutoplayNotice: string;
}

/** Phase 4 localized voice UI dictionaries keyed strictly by the 3 active locales. */
export const VOICE_COPY: Record<SupportedLocale, VoiceCopy> = {
  "en-IN": {
    statusBadges: {
      idle: "Ready to speak or type",
      requesting_permission: "Checking microphone access...",
      listening: "Listening now...",
      processing: "Understanding what you said...",
      clarifying: "Needs one quick detail",
      reviewing_draft: "Review draft before saving",
      confirming: "Confirming current draft...",
      saving: "Saving to passbook...",
      saved: "Saved to passbook",
      speaking_feedback: "Reading aloud...",
      error_recovery: "Could not complete voice step",
    },
    holdOrTapToSpeak: "Tap to Speak",
    listeningNowHint:
      "Speak naturally in your chosen language. Tap Stop when finished, or Cancel anytime.",
    stopListeningBtn: "Stop Listening",
    cancelVoiceBtn: "Cancel",
    submitManualTranscriptBtn: "Review Entry",
    manualInputLabel: "Type or paste what you want to record",
    manualInputPlaceholder:
      "Example: Today 35 pairs completed and 40 rupees spent on thread",
    voiceReviewNote:
      "Nothing is saved to your passbook until you review the details and tap Confirm.",

    micReadyLabel: "Browser microphone ready (tap Speak; live browser recognition may require internet)",
    micUnavailableInsecure:
      "Microphone capture requires localhost or HTTPS. Type your entry or use the touch buttons below.",
    micUnsupportedBrowser:
      "Live voice recognition is not available in this browser. Type your entry or use the touch buttons below.",
    micLanguageUnsupported:
      "Browser speech recognition does not support English on this device right now. Type your entry or use the touch buttons below.",
    micDeniedRecovery:
      "Microphone permission is blocked. Allow mic access in browser settings or switch to typing below.",
    micHardwareUnavailable:
      "No working microphone was detected or another app is using it. Check your mic or type below.",
    micNetworkError:
      "Browser speech recognition needs an active connection to your browser's speech service and could not reach it. Type or use touch buttons below.",
    micInterruptedMessage:
      "Listening was interrupted before finishing. Tap Speak to try again, or type your update below.",
    noSpeechMessage:
      "No clear speech was heard. Tap Speak to try again, or type your update below.",
    readSummaryBtn: "Read Summary",
    readBalanceBtn: "Read Balance",
    readAnswerBtn: "Read Answer",
    stopSpeakingBtn: "Stop Audio",
    muteAudioLabel: "Mute Audio",
    unmuteAudioLabel: "Unmute Audio",
    ttsVoiceMissingNote:
      "Speech playback voice is unavailable for this language on this device. All details remain shown on screen.",

    chooseBatchHeading: "Which work batch is this for?",
    chooseDateHeading: "Confirm or choose the date",
    choosePeriodHeading: "Which time period do you mean?",
    choosePersonHeading: "Which person do you mean?",
    clarifyReworkTitle: "How many rework pieces were accepted or rejected?",
    twoFailureTitle: "Voice had trouble twice — switch to easy touch entry",
    twoFailureBody:
      "Your details are safe and nothing was saved. Pick a tap option or edit the form directly below.",
    switchToTouchBtn: "Edit with Touch / Text",
    spokenConfirmHint:
      "Say \"Yes, save\" or tap Confirm below to save this exact draft.",

    intentLabels: {
      resolve_rework: "Resolve rework",
      close_batch: "Close batch",
      reopen_batch: "Reopen batch",
      query_payments: "Check payments",
      query_rework: "Check rework",
      query_unpaid_work: "Check unpaid work",
    },
    unresolvedClosureNotice:
      "This batch will be closed with unresolved items noted—all pending figures stay visible in your records.",
    followUpAttachedNote:
      "Linked to your selected batch so balances update accurately.",

    queryAnswerHeading: "Passbook Answer (Read-only)",
    noAutoplayNotice:
      "Audio stays silent on load for privacy. Tap Read Balance or Read Summary when you want to listen.",
  },

  "hi-IN": {
    statusBadges: {
      idle: "बोलने या लिखने के लिए तैयार",
      requesting_permission: "माइक्रोफ़ोन की अनुमति जांच रहे हैं...",
      listening: "अभी सुन रहे हैं...",
      processing: "आपकी बात समझ रहे हैं...",
      clarifying: "एक छोटी जानकारी बाकी है",
      reviewing_draft: "सेव करने से पहले जांचें",
      confirming: "ड्राफ़्ट की पुष्टि हो रही है...",
      saving: "पासबुक में सेव हो रहा है...",
      saved: "पासबुक में सेव हो गया",
      speaking_feedback: "बोलकर पढ़ रहे हैं...",
      error_recovery: "आवाज़ से काम पूरा नहीं हुआ",
    },
    holdOrTapToSpeak: "बोलने के लिए टैप करें",
    listeningNowHint:
      "अपनी चुनी हुई भाषा में आराम से बोलें। पूरा होने पर रोकें दबाएँ, या कभी भी रद्द करें।",
    stopListeningBtn: "सुनना रोकें",
    cancelVoiceBtn: "रद्द करें",
    submitManualTranscriptBtn: "एंट्री जांचें",
    manualInputLabel: "जो दर्ज करना है वह लिखें या पेस्ट करें",
    manualInputPlaceholder:
      "उदाहरण: आज 35 जोड़ी पूरा किया और धागे के लिए 40 रुपये खर्च हुए",
    voiceReviewNote:
      "जब तक आप पूरा हिसाब जांचकर पक्का न करें, पासबुक में कुछ भी सेव नहीं होता।",

    micReadyLabel: "ब्राउज़र माइक तैयार है (शुरू करने के लिए बोलें दबाएँ; लाइव पहचान के लिए इंटरनेट ज़रूरी हो सकता है)",
    micUnavailableInsecure:
      "माइक्रोफ़ोन के लिए localhost या HTTPS ज़रूरी है। नीचे लिखकर या टच बटन से दर्ज करें।",
    micUnsupportedBrowser:
      "इस ब्राउज़र में लाइव आवाज़ पहचान उपलब्ध नहीं है। नीचे लिखकर या टच बटन से दर्ज करें।",
    micLanguageUnsupported:
      "इस डिवाइस के ब्राउज़र में हिन्दी आवाज़ पहचान उपलब्ध नहीं है। नीचे लिखकर या टच बटन से दर्ज करें।",
    micDeniedRecovery:
      "माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र सेटिंग से अनुमति दें या नीचे लिखकर दर्ज करें।",
    micHardwareUnavailable:
      "माइक कनेक्ट नहीं मिला या किसी दूसरे ऐप में व्यस्त है। माइक जांचें या नीचे लिखकर दर्ज करें।",
    micNetworkError:
      "ब्राउज़र की लाइव आवाज़ पहचान के लिए इंटरनेट सेवा चाहिए जो अभी उपलब्ध नहीं है। नीचे लिखकर या टच से दर्ज करें।",
    micInterruptedMessage:
      "सुनते समय आवाज़ बीच में रुक गई। फिर बोलें दबाएँ या नीचे लिखकर दर्ज करें।",
    noSpeechMessage:
      "साफ़ आवाज़ सुनाई नहीं दी। फिर बोलने के लिए टैप करें, या नीचे लिखकर दर्ज करें।",
    readSummaryBtn: "सार सुनें",
    readBalanceBtn: "बाकी हिसाब सुनें",
    readAnswerBtn: "जवाब सुनें",
    stopSpeakingBtn: "आवाज़ रोकें",
    muteAudioLabel: "आवाज़ म्यूट करें",
    unmuteAudioLabel: "आवाज़ चालू करें",
    ttsVoiceMissingNote:
      "इस डिवाइस पर इस भाषा की बोलकर पढ़ने वाली आवाज़ उपलब्ध नहीं है। पूरी जानकारी स्क्रीन पर लिखी है।",

    chooseBatchHeading: "यह किस काम बैच के लिए है?",
    chooseDateHeading: "तारीख जांचें या चुनें",
    choosePeriodHeading: "आप किस समय अवधि के बारे में पूछ रही हैं?",
    choosePersonHeading: "आप किस व्यक्ति / ठेकेदार के बारे में कह रही हैं?",
    clarifyReworkTitle: "सुधार वाले पीसों में कितने स्वीकृत या अस्वीकृत हुए?",
    twoFailureTitle: "दो बार आवाज़ साफ़ नहीं मिली — आसान टच फ़ॉर्म इस्तेमाल करें",
    twoFailureBody:
      "आपका डेटा सुरक्षित है और अभी कुछ सेव नहीं हुआ। नीचे से विकल्प चुनें या सीधे फ़ॉर्म में बदलें।",
    switchToTouchBtn: "टच / लिखकर बदलें",
    spokenConfirmHint:
      "इस ड्राफ़्ट को सेव करने के लिए \"हाँ, सही है\" बोलें या नीचे पक्का करें दबाएँ।",

    intentLabels: {
      resolve_rework: "सुधार (रीवर्क) निपटाना",
      close_batch: "बैच बंद करना",
      reopen_batch: "बैच फिर खोलना",
      query_payments: "भुगतान जांचें",
      query_rework: "रीवर्क जांचें",
      query_unpaid_work: "बकाया काम जांचें",
    },
    unresolvedClosureNotice:
      "यह बैच अधूरे मुद्दों के साथ बंद होगा — सभी बाकी आंकड़े आपके रिकॉर्ड में साफ़ दर्ज रहेंगे।",
    followUpAttachedNote:
      "आपके चुने गए बैच से जोड़ा गया ताकि हिसाब सही अपडेट हो।",

    queryAnswerHeading: "पासबुक जवाब (सिर्फ देखने के लिए)",
    noAutoplayNotice:
      "गोपनीयता के लिए पेज खुलते ही आवाज़ अपने आप नहीं चलती। सुनने के लिए बाकी हिसाब या सार सुनें दबाएँ।",
  },

  "ta-IN": {
    statusBadges: {
      idle: "பேச அல்லது தட்டச்சு செய்ய தயார்",
      requesting_permission: "மைக்ரோஃபோன் அனுமதி பார்க்கிறது...",
      listening: "இப்போது கேட்கிறது...",
      processing: "நீங்கள் சொன்னதைப் புரிந்துகொள்கிறது...",
      clarifying: "ஒரு சிறிய தகவல் தேவை",
      reviewing_draft: "சேமிக்கும் முன் சரிபார்க்கவும்",
      confirming: "வரைவு உறுதிப்படுத்தப்படுகிறது...",
      saving: "பாஸ்புக்கில் சேமிக்கிறது...",
      saved: "பாஸ்புக்கில் சேமிக்கப்பட்டது",
      speaking_feedback: "குரலில் படிக்கிறது...",
      error_recovery: "குரல் பதிவு முடியவில்லை",
    },
    holdOrTapToSpeak: "பேச தட்டவும்",
    listeningNowHint:
      "நீங்கள் தேர்ந்தெடுத்த மொழியில் இயல்பாகப் பேசுங்கள். முடிந்ததும் நிறுத்தவும், அல்லது எப்போது வேண்டுமானாலும் ரத்து செய்யவும்.",
    stopListeningBtn: "கேட்பதை நிறுத்து",
    cancelVoiceBtn: "ரத்து செய்",
    submitManualTranscriptBtn: "பதிவைச் சரிபார்",
    manualInputLabel: "பதிவு செய்ய வேண்டியதை தட்டச்சு செய்யவும்",
    manualInputPlaceholder:
      "உதாரணம்: இன்று 35 ஜோடி முடித்தேன், நூலுக்கு 40 ரூபாய் செலவானது",
    voiceReviewNote:
      "நீங்கள் விவரங்களைச் சரிபார்த்து உறுதி செய்யும் வரை பாஸ்புக்கில் எதுவும் சேமிக்கப்படாது.",

    micReadyLabel: "உலாவி மைக் தயாராக உள்ளது (தொடங்க பேச தட்டவும்; நேரடி குரல் சேவைக்கு இணையம் தேவைப்படலாம்)",
    micUnavailableInsecure:
      "மைக் பயன்படுத்த localhost அல்லது HTTPS தேவை. கீழே தட்டச்சு அல்லது தொடு பொத்தான்களைப் பயன்படுத்தவும்.",
    micUnsupportedBrowser:
      "இந்த உலாவியில் நேரடி குரல் அடையாளம் இல்லை. கீழே தட்டச்சு அல்லது தொடு பொத்தான்களைப் பயன்படுத்தவும்.",
    micLanguageUnsupported:
      "இந்த சாதன உலாவியில் தமிழ் குரல் அடையாளம் கிடைக்கவில்லை. கீழே தட்டச்சு அல்லது தொடு பொத்தான்களைப் பயன்படுத்தவும்.",
    micDeniedRecovery:
      "மைக் அனுமதி தடுக்கப்பட்டுள்ளது. உலாவி அமைப்பில் அனுமதி வழங்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
    micHardwareUnavailable:
      "மைக்ரோஃபோன் கிடைக்கவில்லை அல்லது வேறு செயலியில் பயன்பாட்டில் உள்ளது. கீழே தட்டச்சு செய்யவும்.",
    micNetworkError:
      "உலாவி நேரடி குரல் அடையாளத்திற்கு இணைய இணைப்பு தேவை; இப்போது கிடைக்கவில்லை. கீழே தட்டச்சு செய்யவும்.",
    micInterruptedMessage:
      "குரல் பதிவு இடையே நின்றது. மீண்டும் பேச தட்டவும், அல்லது கீழே தட்டச்சு செய்யவும்.",
    noSpeechMessage:
      "தெளிவான குரல் கேட்கவில்லை. மீண்டும் பேச தட்டவும், அல்லது கீழே தட்டச்சு செய்யவும்.",
    readSummaryBtn: "சுருக்கத்தைக் கேள்",
    readBalanceBtn: "மீதிக் கணக்கைக் கேள்",
    readAnswerBtn: "பதிலைக் கேள்",
    stopSpeakingBtn: "ஒலியை நிறுத்து",
    muteAudioLabel: "ஒலியை முடக்கு",
    unmuteAudioLabel: "ஒலியை இயக்கு",
    ttsVoiceMissingNote:
      "இந்த சாதனத்தில் இந்த மொழிக்கான குரல் வாசிப்பு இல்லை. அனைத்து விவரங்களும் திரையில் உள்ளன.",

    chooseBatchHeading: "இது எந்த வேலை தொகுதிக்கானது?",
    chooseDateHeading: "தேதியைச் சரிபார்க்கவும் அல்லது தேர்வு செய்யவும்",
    choosePeriodHeading: "எந்தக் கால அளவைப் பற்றி கேட்கிறீர்கள்?",
    choosePersonHeading: "எந்த நபர் / ஒப்பந்ததாரரைப் பற்றி சொல்கிறீர்கள்?",
    clarifyReworkTitle: "திருத்தப் பணிகளில் எத்தனை ஏற்கப்பட்டன அல்லது நிராகரிக்கப்பட்டன?",
    twoFailureTitle: "இரண்டு முறை குரல் தெளிவாக இல்லை — எளிய தொடு படிவத்திற்கு மாறவும்",
    twoFailureBody:
      "உங்கள் தகவல்கள் பாதுகாப்பாக உள்ளன, இன்னும் எதுவும் சேமிக்கப்படவில்லை. கீழே உள்ள விருப்பத்தைத் தேர்வு செய்யவும்.",
    switchToTouchBtn: "தொடு / தட்டச்சு மூலம் திருத்து",
    spokenConfirmHint:
      "இந்த வரைவைச் சேமிக்க \"ஆம், சரி\" எனச் சொல்லவும் அல்லது கீழே உறுதி செய் தட்டவும்.",

    intentLabels: {
      resolve_rework: "திருத்தப் பணியை முடித்தல்",
      close_batch: "தொகுப்பை மூடுதல்",
      reopen_batch: "தொகுப்பை மீண்டும் திறத்தல்",
      query_payments: "பணம் வரவைப் பார்",
      query_rework: "திருத்தப் பணியைப் பார்",
      query_unpaid_work: "பணம் வராத வேலையைப் பார்",
    },
    unresolvedClosureNotice:
      "தீராத விவரங்களுடன் இந்தத் தொகுப்பு மூடப்படும் — நிலுவை கணக்குகள் அனைத்தும் பதிவில் தொடர்ந்து இருக்கும்.",
    followUpAttachedNote:
      "கணக்கு சரியாகப் புதுப்பிக்கப்பட, நீங்கள் தேர்ந்தெடுத்த தொகுப்புடன் இணைக்கப்பட்டது.",

    queryAnswerHeading: "பாஸ்புக் பதில் (பார்க்க மட்டுமே)",
    noAutoplayNotice:
      "தனியுரிமைக்காக பக்கம் திறக்கும்போது ஒலி தானாக இயங்காது. கேட்க விரும்பினால் மீதிக் கணக்கு அல்லது சுருக்கம் பொத்தானைத் தட்டவும்.",
  },

  "te-IN": {
    statusBadges: {
      idle: "మాట్లాడటానికి లేదా టైప్ చేయడానికి సిద్ధం",
      requesting_permission: "మైక్రోఫోన్ అనుమతి తనిఖీ చేస్తోంది...",
      listening: "వింటోంది...",
      processing: "మీరు చెప్పినది అర్థం చేసుకుంటోంది...",
      clarifying: "చిన్న వివరణ అవసరం",
      reviewing_draft: "సేవ్ చేసే ముందు తనిఖీ చేయండి",
      confirming: "వివరాలు నిర్ధారించబడుతున్నాయి...",
      saving: "పాస్‌బుక్‌లో సేవ్ చేస్తోంది...",
      saved: "పాస్‌బుక్‌లో సేవ్ అయింది",
      speaking_feedback: "వాయిస్ చదువుతోంది...",
      error_recovery: "వాయిస్ నమోదు పూర్తి కాలేదు",
    },
    holdOrTapToSpeak: "మాట్లాడటానికి నొక్కండి",
    listeningNowHint:
      "మీ భాషలో స్పష్టంగా మాట్లాడండి. పూర్తయిన తర్వాత ఆపండి లేదా రద్దు చేయండి.",
    stopListeningBtn: "ఆపండి",
    cancelVoiceBtn: "రద్దు",
    submitManualTranscriptBtn: "తనిఖీ చేయండి",
    manualInputLabel: "నమోదు చేయవలసిన వివరాలను టైప్ చేయండి",
    manualInputPlaceholder:
      "ఉదాహరణ: ఈరోజు 35 జతలు కుట్టాను, దారానికి 40 రూపాయలు ఖర్చయింది",
    voiceReviewNote:
      "మీరు వివరాలు తనిఖీ చేసి నిర్ధారించే వరకు ఏదీ సేవ్ కాదు.",

    micReadyLabel: "మైక్ సిద్ధంగా ఉంది (మాట్లాడటానికి నొక్కండి; లైవ్ గుర్తింపుకు ఇంటర్నెట్ అవసరం కావచ్చు)",
    micUnavailableInsecure:
      "మైక్ ఉపయోగించడానికి localhost లేదా HTTPS అవసరం. క్రింద టైప్ చేయండి.",
    micUnsupportedBrowser:
      "ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు లేదు. క్రింద టైప్ చేయండి.",
    micLanguageUnsupported:
      "ఈ పరికరం బ్రౌజర్‌లో తెలుగు వాయిస్ గుర్తింపు అందుబాటులో లేదు. క్రింద టైప్ చేయండి.",
    micDeniedRecovery:
      "మైక్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి.",
    micHardwareUnavailable:
      "మైక్ కనెక్ట్ కాలేదు లేదా మరో యాప్ ఉపయోగిస్తోంది. క్రింద టైప్ చేయండి.",
    micNetworkError:
      "బ్రౌజర్ వాయిస్ గుర్తింపుకు ఇంటర్నెట్ సేవ అవసరం; ప్రస్తుతం అందుబాటులో లేదు. క్రింద టైప్ చేయండి.",
    micInterruptedMessage:
      "మాట్లాడుతున్నప్పుడు మధ్యలో ఆగిపోయింది. మళ్లీ నొక్కండి లేదా క్రింద టైప్ చేయండి.",
    noSpeechMessage:
      "వాయిస్ స్పష్టంగా వినబడలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    readSummaryBtn: "సారాంశం వినండి",
    readBalanceBtn: "బాకీ లెక్క వినండి",
    readAnswerBtn: "సమాధానం వినండి",
    stopSpeakingBtn: "వాయిస్ ఆపండి",
    muteAudioLabel: "మ్యూట్",
    unmuteAudioLabel: "అన్‌మ్యూట్",
    ttsVoiceMissingNote:
      "ఈ పరికరంలో ఈ భాషకు వాయిస్ ప్లేబ్యాక్ లేదు. వివరాలు తెరపై కనిపిస్తాయి.",

    chooseBatchHeading: "ఇది ఏ పని బ్యాచ్‌కు సంబంధించినది?",
    chooseDateHeading: "తేదీని తనిఖీ చేయండి లేదా ఎంచుకోండి",
    choosePeriodHeading: "మీరు ఏ కాలాన్ని ఉద్దేశిస్తున్నారు?",
    choosePersonHeading: "మీరు ఏ వ్యక్తిని ఉద్దేశిస్తున్నారు?",
    clarifyReworkTitle: "రీవర్క్ పీసులలో ఎన్ని ఆమోదించబడ్డాయి లేదా తిరస్కరించబడ్డాయి?",
    twoFailureTitle: "వాయిస్ స్పష్టంగా లేదు — టచ్ ద్వారా నమోదు చేయండి",
    twoFailureBody:
      "మీ వివరాలు సురక్షితంగా ఉన్నాయి, ఇంకా ఏదీ సేవ్ కాలేదు. క్రింది ఎంపికను ఎంచుకోండి.",
    switchToTouchBtn: "టచ్ / టైప్ ద్వారా నమోదు చేయండి",
    spokenConfirmHint:
      "ఈ వివరాలను సేవ్ చేయడానికి \"అవును, సరిగ్గా ఉంది\" అని చెప్పండి లేదా నిర్ధారించండి నొక్కండి.",

    intentLabels: {
      resolve_rework: "రీవర్క్ పరిష్కరించు",
      close_batch: "బ్యాచ్ మూసివేయి",
      reopen_batch: "బ్యాచ్ తిరిగి తెరువు",
      query_payments: "చెల్లింపులు చూడు",
      query_rework: "రీవర్క్ చూడు",
      query_unpaid_work: "చెల్లించని పని చూడు",
    },
    unresolvedClosureNotice:
      "పెండింగ్ వివరాలతో ఈ బ్యాచ్ మూసివేయబడుతుంది — మిగిలిన లెక్కలన్నీ మీ రికార్డులలో స్పష్టంగా ఉంటాయి.",
    followUpAttachedNote:
      "లెక్కలు సరిగ్గా అప్‌డేట్ అయ్యేలా మీ ఎంచుకున్న బ్యాచ్‌కు జతచేయబడింది.",

    queryAnswerHeading: "పాస్‌బుక్ సమాధానం (చూడటానికి మాత్రమే)",
    noAutoplayNotice:
      "గోప్యత కోసం వాయిస్ ఆటోమేటిక్‌గా ప్లే కాదు. వినడానికి బటన్ నొక్కండి.",
  },

  "kn-IN": {
    statusBadges: {
      idle: "ಮಾತನಾಡಲು ಅಥವಾ ಟೈಪ್ ಮಾಡಲು ಸಿದ್ಧ",
      requesting_permission: "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
      listening: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ...",
      processing: "ನೀವು ಹೇಳಿದ್ದನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ...",
      clarifying: "ಚಿಕ್ಕ ವಿವರಣೆ ಅಗತ್ಯವಿದೆ",
      reviewing_draft: "ಉಳಿಸುವ ಮುನ್ನ ಪರಿಶೀಲಿಸಿ",
      confirming: "ವಿವರಗಳನ್ನು ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...",
      saving: "ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
      saved: "ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
      speaking_feedback: "ಓದಲಾಗುತ್ತಿದೆ...",
      error_recovery: "ಧ್ವನಿ ದಾಖಲೆ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ",
    },
    holdOrTapToSpeak: "ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ",
    listeningNowHint:
      "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಸರಳವಾಗಿ ಮಾತನಾಡಿ. ಮುಗಿದ ನಂತರ ನಿಲ್ಲಿಸಿ ಅಥವಾ ರದ್ದುಮಾಡಿ.",
    stopListeningBtn: "ನಿಲ್ಲಿಸಿ",
    cancelVoiceBtn: "ರದ್ದುಮಾಡಿ",
    submitManualTranscriptBtn: "ಪರಿಶೀಲಿಸಿ",
    manualInputLabel: "ದಾಖಲಿಸಬೇಕಾದ ವಿವರಗಳನ್ನು ಟೈಪ್ ಮಾಡಿ",
    manualInputPlaceholder:
      "ಉದಾಹರಣೆ: ಇಂದು 35 ಜೊತೆ ಹೊಲಿದಿದ್ದೇನೆ, ದಾರಕ್ಕೆ 40 ರೂಪಾಯಿ ಖರ್ಚಾಗಿದೆ",
    voiceReviewNote:
      "ನೀವು ಪರಿಶೀಲಿಸಿ ದೃಢೀಕರಿಸುವವರೆಗೆ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಏನೂ ಉಳಿಯುವುದಿಲ್ಲ.",

    micReadyLabel: "ಮೈಕ್ ಸಿದ್ಧವಾಗಿದೆ (ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ; ಲೈವ್ ಗುರುತಿಸುವಿಕೆಗೆ ಇಂಟರ್ನೆಟ್ ಬೇಕಾಗಬಹುದು)",
    micUnavailableInsecure:
      "ಮೈಕ್ ಬಳಸಲು localhost ಅಥವಾ HTTPS ಅಗತ್ಯವಿದೆ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micUnsupportedBrowser:
      "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micLanguageUnsupported:
      "ಈ ಸಾಧನದ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micDeniedRecovery:
      "ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ.",
    micHardwareUnavailable:
      "ಮೈಕ್ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಬೇರೆ ಆ್ಯಪ್ ಬಳಸುತ್ತಿದೆ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micNetworkError:
      "ಬ್ರೌಸರ್ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಗೆ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಬೇಕು; ಈಗ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micInterruptedMessage:
      "ಕೇಳಿಸಿಕೊಳ್ಳುವಾಗ ಮಧ್ಯದಲ್ಲಿ ನಿಂತಿದೆ. ಮತ್ತೆ ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    noSpeechMessage:
      "ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    readSummaryBtn: "ಸಾರಾಂಶ ಕೇಳಿ",
    readBalanceBtn: "ಬಾಕಿ ಲೆಕ್ಕ ಕೇಳಿ",
    readAnswerBtn: "ಉತ್ತರ ಕೇಳಿ",
    stopSpeakingBtn: "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ",
    muteAudioLabel: "ಮ್ಯೂಟ್",
    unmuteAudioLabel: "ಅನ್‌ಮ್ಯೂಟ್",
    ttsVoiceMissingNote:
      "ಈ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಯ ಧ್ವನಿ ಬೆಂಬಲವಿಲ್ಲ. ವಿವರಗಳು ಪರದೆಯ ಮೇಲೆ ಇವೆ.",

    chooseBatchHeading: "ಇದು ಯಾವ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗೆ ಸಂಬಂಧಿಸಿದೆ?",
    chooseDateHeading: "ದಿನಾಂಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ",
    choosePeriodHeading: "ನೀವು ಯಾವ ಅವಧಿಯನ್ನು ಕೇಳುತ್ತಿದ್ದೀರಿ?",
    choosePersonHeading: "ನೀವು ಯಾವ ವ್ಯಕ್ತಿಯ ಬಗ್ಗೆ ಹೇಳುತ್ತಿದ್ದೀರಿ?",
    clarifyReworkTitle: "ಮರುಕೆಲಸದ ಪೀಸ್‌ಗಳಲ್ಲಿ ಎಷ್ಟು ಸ್ವೀಕೃತ ಅಥವಾ ತಿರಸ್ಕೃತವಾದವು?",
    twoFailureTitle: "ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ — ಟಚ್ ಮೂಲಕ ದಾಖಲಿಸಿ",
    twoFailureBody:
      "ನಿಮ್ಮ ವಿವರಗಳು ಸುರಕ್ಷಿತವಾಗಿವೆ, ಇನ್ನೂ ಏನೂ ಉಳಿದಿಲ್ಲ. ಕೆಳಗಿನ ಆಯ್ಕೆ ಬಳಸಿ.",
    switchToTouchBtn: "ಟಚ್ / ಟೈಪ್ ಮೂಲಕ ದಾಖಲಿಸಿ",
    spokenConfirmHint:
      "ಈ ವಿವರಗಳನ್ನು ಉಳಿಸಲು \"ಹೌದು, ಸರಿ\" ಎಂದು ಹೇಳಿ ಅಥವಾ ದೃಢೀಕರಿಸಿ ಟ್ಯಾಪ್ ಮಾಡಿ.",

    intentLabels: {
      resolve_rework: "ಮರುಕೆಲಸ ಇತ್ಯರ್ಥ",
      close_batch: "ಬ್ಯಾಚ್ ಮುಚ್ಚು",
      reopen_batch: "ಬ್ಯಾಚ್ ಮತ್ತೆ ತೆರೆ",
      query_payments: "ಪಾವತಿಗಳನ್ನು ನೋಡಿ",
      query_rework: "ಮರುಕೆಲಸವನ್ನು ನೋಡಿ",
      query_unpaid_work: "ಬಾಕಿ ಇರುವ ಕೆಲಸ ನೋಡಿ",
    },
    unresolvedClosureNotice:
      "ಬಾಕಿ ವಿವರಗಳೊಂದಿಗೆ ಈ ಬ್ಯಾಚ್ ಮುಚ್ಚಲ್ಪಡುತ್ತದೆ — ಎಲ್ಲಾ ಬಾಕಿ ಅಂಕಿಅಂಶಗಳು ನಿಮ್ಮ ದಾಖಲೆಯಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    followUpAttachedNote:
      "ಲೆಕ್ಕಗಳು ಸರಿಯಾಗಿ ಅಪ್‌ಡೇಟ್ ಆಗಲು ನೀವು ಆಯ್ಕೆಮಾಡಿದ ಬ್ಯಾಚ್‌ಗೆ ಜೋಡಿಸಲಾಗಿದೆ.",

    queryAnswerHeading: "ಪಾಸ್‌ಬುಕ್ ಉತ್ತರ (ನೋಡಲು ಮಾತ್ರ)",
    noAutoplayNotice:
      "ಖಾಸಗಿತನಕ್ಕಾಗಿ ಧ್ವನಿ ತಾನಾಗಿಯೇ ಪ್ಲೇ ಆಗುವುದಿಲ್ಲ. ಕೇಳಲು ಬಟನ್ ಒತ್ತಿ.",
  },

  "ml-IN": {
    statusBadges: {
      idle: "സംസാരിക്കാനോ ടൈപ്പ് ചെയ്യാനോ തയ്യാറാണ്",
      requesting_permission: "മൈക്രോഫോൺ അനുമതി പരിശോധിക്കുന്നു...",
      listening: "കേൾക്കുന്നു...",
      processing: "നിങ്ങൾ പറഞ്ഞത് മനസ്സിലാക്കുന്നു...",
      clarifying: "ചെറിയൊരു വിശദീകരണം ആവശ്യമാണ്",
      reviewing_draft: "സേവ് ചെയ്യുന്നതിന് മുമ്പ് പരിശോധിക്കുക",
      confirming: "വിവരങ്ങൾ സ്ഥിരീകരിക്കുന്നു...",
      saving: "പാസ്ബുക്കിലേക്ക് സേവ് ചെയ്യുന്നു...",
      saved: "പാസ്ബുക്കിൽ സേവ് ചെയ്തു",
      speaking_feedback: "വായിക്കുന്നു...",
      error_recovery: "ശബ്ദരേഖ പൂർത്തിയായില്ല",
    },
    holdOrTapToSpeak: "സംസാരിക്കാൻ ടാപ്പ് ചെയ്യുക",
    listeningNowHint:
      "നിങ്ങളുടെ ഭാഷയിൽ സ്വാഭാവികമായി സംസാരിക്കുക. കഴിഞ്ഞാൽ നിർത്തുകയോ റദ്ദാക്കുകയോ ചെയ്യാം.",
    stopListeningBtn: "നിർത്തുക",
    cancelVoiceBtn: "റദ്ദാക്കുക",
    submitManualTranscriptBtn: "പരിശോധിക്കുക",
    manualInputLabel: "രേഖപ്പെടുത്തേണ്ട വിവരങ്ങൾ ടൈപ്പ് ചെയ്യുക",
    manualInputPlaceholder:
      "ഉദാഹരണം: ഇന്ന് 35 ജോഡി തീർത്തു, നൂലിന് 40 രൂപ ചെലവായി",
    voiceReviewNote:
      "നിങ്ങൾ വിവരങ്ങൾ പരിശോധിച്ച് ഉറപ്പാക്കുന്നത് വരെ ഒന്നും സേവ് ചെയ്യില്ല.",

    micReadyLabel: "മൈക്ക് തയ്യാറാണ് (സംസാരിക്കാൻ ടാപ്പ് ചെയ്യുക; തത്സമയ തിരിച്ചറിയലിന് ഇന്റർനെറ്റ് ആവശ്യമായേക്കാം)",
    micUnavailableInsecure:
      "മൈക്ക് ഉപയോഗിക്കാൻ localhost അല്ലെങ്കിൽ HTTPS ആവശ്യമാണ്. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micUnsupportedBrowser:
      "ഈ ബ്രൗസറിൽ ശബ്ദ തിരിച്ചറിയൽ ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micLanguageUnsupported:
      "ഈ ഉപകരണത്തിലെ ബ്രൗസറിൽ മലയാളം ശബ്ദ തിരിച്ചറിയൽ ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micDeniedRecovery:
      "മൈക്ക് അനുമതി നിഷേധിച്ചു. ബ്രൗസർ സെറ്റിംഗ്സിൽ അനുമതി നൽകുക.",
    micHardwareUnavailable:
      "മൈക്ക് കണ്ടെത്താനായില്ല അല്ലെങ്കിൽ മറ്റൊരു ആപ്പ് ഉപയോഗിക്കുന്നു. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micNetworkError:
      "ബ്രൗസർ ശബ്ദ തിരിച്ചറിയലിന് ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്; ഇപ്പോൾ ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micInterruptedMessage:
      "കേൾക്കുന്നതിനിടെ തടസ്സം വന്നു. വീണ്ടും ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ താഴെ ടൈപ്പ് ചെയ്യുക.",
    noSpeechMessage:
      "ശബ്ദം വ്യക്തമായി കേട്ടില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.",
    readSummaryBtn: "സംഗ്രഹം കേൾക്കൂ",
    readBalanceBtn: "ബാക്കി കണക്ക് കേൾക്കൂ",
    readAnswerBtn: "ഉത്തരം കേൾക്കൂ",
    stopSpeakingBtn: "ശബ്ദം നിർത്തുക",
    muteAudioLabel: "മ്യൂട്ട്",
    unmuteAudioLabel: "അൺമ്യൂട്ട്",
    ttsVoiceMissingNote:
      "ഈ ഉപകരണത്തിൽ ഈ ഭാഷയിലുള്ള ശബ്ദ പിന്തുണ ലഭ്യമല്ല. വിവരങ്ങൾ സ്ക്രീനിൽ കാണാം.",

    chooseBatchHeading: "ഇത് ഏത് വർക്ക് ബാച്ചിനെക്കുറിച്ചാണ്?",
    chooseDateHeading: "തീയതി പരിശോധിക്കുക അല്ലെങ്കിൽ തിരഞ്ഞെടുക്കുക",
    choosePeriodHeading: "നിങ്ങൾ ഏത് കാലയളവിനെക്കുറിച്ചാണ് ചോദിക്കുന്നത്?",
    choosePersonHeading: "നിങ്ങൾ ആരെയാണ് ഉദ്ദേശിക്കുന്നത്?",
    clarifyReworkTitle: "റീവർക്ക് പീസുകളിൽ എത്രയെണ്ണം അംഗീകരിക്കുകയോ നിരസിക്കുകയോ ചെയ്തു?",
    twoFailureTitle: "ശബ്ദം വ്യക്തമല്ല — ടച്ച് വഴി രേഖപ്പെടുത്തുക",
    twoFailureBody:
      "നിങ്ങളുടെ വിവരങ്ങൾ സുരക്ഷിതമാണ്, ഒന്നും ഇതുവരെ സേവ് ചെയ്തിട്ടില്ല.",
    switchToTouchBtn: "ടച്ച് / ടൈപ്പ് വഴി രേഖപ്പെടുത്തുക",
    spokenConfirmHint:
      "ഈ വിവരങ്ങൾ സേവ് ചെയ്യാൻ \"അതെ, ശരിയാണ്\" എന്ന് പറയുകയോ സ്ഥിരീകരിക്കുക ടാപ്പ് ചെയ്യുകയോ ചെയ്യുക.",

    intentLabels: {
      resolve_rework: "റീവർക്ക് തീർപ്പാക്കൽ",
      close_batch: "ബാച്ച് അടയ്ക്കൽ",
      reopen_batch: "ബാച്ച് വീണ്ടും തുറക്കൽ",
      query_payments: "പേയ്‌മെന്റുകൾ കാണുക",
      query_rework: "റീവർക്ക് കാണുക",
      query_unpaid_work: "തുക കിട്ടാത്ത ജോലികൾ കാണുക",
    },
    unresolvedClosureNotice:
      "ബാക്കിയുള്ള വിവരങ്ങൾ രേഖപ്പെടുത്തി ഈ ബാച്ച് അടയ്ക്കും — തീർപ്പാക്കാത്ത കണക്കുകളെല്ലാം നിങ്ങളുടെ രേഖകളിൽ സൂക്ഷിക്കും.",
    followUpAttachedNote:
      "കണക്കുകൾ കൃത്യമായി പുതുക്കാൻ നിങ്ങൾ തിരഞ്ഞെടുത്ത ബാച്ചുമായി ബന്ധിപ്പിച്ചു.",

    queryAnswerHeading: "പാസ്ബുക്ക് മറുപടി (കാണാൻ മാത്രം)",
    noAutoplayNotice:
      "സ്വകാര്യതയ്ക്കായി ശബ്ദം തനിയെ പ്ലേ ചെയ്യില്ല. കേൾക്കാൻ ബട്ടൺ അമർത്തുക.",
  },
};

/** Localized labels for the Phase 2 explicit clarification & read-back workflow. */
export interface Phase2WorkflowCopy {
  stageBadges: Record<WorkflowStage, string>;
  personLabel: string;
  batchLabel: string;
  rateLabel: string;
  unitLabel: string;
  resultingBalanceLabel: string;
  confirmedContextHeading: string;
  accessibleReviewCheckboxLabel: string;
  readBackRequiredHint: string;
  readBackCompletedNote: string;
  speechUnavailableDisclosure: string;
}

const DEFAULT_STAGE_BADGES_EN: Record<WorkflowStage, string> = {
  idle: "Ready",
  captured: "Captured",
  needs_clarification: "Needs clarification",
  ready_for_read_back: "Ready for read-back",
  awaiting_confirmation: "Awaiting confirmation",
  confirmed: "Confirmed",
  saving: "Saving",
  saved: "Saved",
  cancelled: "Cancelled",
  validation_failed: "Validation failed",
  save_failed: "Save failed",
};

const PHASE2_WORKFLOW_COPY: Record<SupportedLocale, Phase2WorkflowCopy> = {
  "en-IN": {
    stageBadges: DEFAULT_STAGE_BADGES_EN,
    personLabel: "Person / Contractor",
    batchLabel: "Work batch",
    rateLabel: "Agreed rate",
    unitLabel: "Unit",
    resultingBalanceLabel: "Resulting balance",
    confirmedContextHeading: "Confirmed context",
    accessibleReviewCheckboxLabel:
      "I reviewed the person, batch, amount/quantity, rate, unit, and resulting balance above",
    readBackRequiredHint:
      "Complete spoken read-back or check the accessible fact-review box above before confirming.",
    readBackCompletedNote:
      "Spoken read-back completed for this exact draft. Ready to confirm.",
    speechUnavailableDisclosure:
      "Speech output is unavailable or muted; please check the accessible fact-review confirmation below.",
  },
  "hi-IN": {
    stageBadges: {
      idle: "तैयार",
      captured: "बात दर्ज हुई",
      needs_clarification: "स्पष्टीकरण आवश्यक",
      ready_for_read_back: "सुनने / जांचने के लिए तैयार",
      awaiting_confirmation: "पुष्टि की प्रतीक्षा",
      confirmed: "पुष्ट किया गया",
      saving: "सेव हो रहा है",
      saved: "सेव हो गया",
      cancelled: "रद्द किया गया",
      validation_failed: "जांच विफल",
      save_failed: "सेव विफल",
    },
    personLabel: "व्यक्ति / ठेकेदार",
    batchLabel: "काम बैच",
    rateLabel: "तय दर",
    unitLabel: "इकाई",
    resultingBalanceLabel: "नया हिसाब / बकाया",
    confirmedContextHeading: "पुष्ट संदर्भ",
    accessibleReviewCheckboxLabel:
      "मैंने ऊपर लिखे व्यक्ति, बैच, राशि/मात्रा, दर, इकाई और नए हिसाब की जांच कर ली है",
    readBackRequiredHint:
      "पक्का करने से पहले कृपया पूरा विवरण सुनें या ऊपर जांच बॉक्स पर निशान लगाएँ।",
    readBackCompletedNote:
      "इस सटीक ड्राफ़्ट का बोलकर वाचन पूरा हो गया। अब पक्का कर सकते हैं।",
    speechUnavailableDisclosure:
      "इस डिवाइस/भाषा में आवाज़ उपलब्ध नहीं या म्यूट है; कृपया नीचे दी गई जांच पुष्टि चुनें।",
  },
  "ta-IN": {
    stageBadges: {
      idle: "தயார்",
      captured: "பதிவு எடுக்கப்பட்டது",
      needs_clarification: "தெளிவு தேவை",
      ready_for_read_back: "சரிபார்க்கத் தயார்",
      awaiting_confirmation: "உறுதிப்படுத்தக் காத்திருக்கிறது",
      confirmed: "உறுதிப்படுத்தப்பட்டது",
      saving: "சேமிக்கிறது",
      saved: "சேமிக்கப்பட்டது",
      cancelled: "ரத்து செய்யப்பட்டது",
      validation_failed: "சரிபார்ப்பு தோல்வி",
      save_failed: "சேமிப்பு தோல்வி",
    },
    personLabel: "நபர் / ஒப்பந்ததாரர்",
    batchLabel: "வேலை தொகுதி",
    rateLabel: "ஒப்பந்த விலை",
    unitLabel: "அலகு",
    resultingBalanceLabel: "புதிய மீதி",
    confirmedContextHeading: "உறுதிப்படுத்தப்பட்ட விவரம்",
    accessibleReviewCheckboxLabel:
      "மேலே உள்ள நபர், தொகுதி, தொகை/அளவு, விலை, அலகு மற்றும் மீதியைச் சரிபார்த்துவிட்டேன்",
    readBackRequiredHint:
      "உறுதிப்படுத்துவதற்கு முன் குரலில் கேட்கவும் அல்லது மேலே உள்ள சரிபார்ப்புப் பெட்டியைத் தேர்ந்தெடுக்கவும்.",
    readBackCompletedNote:
      "இந்த வரைவிற்கான குரல் வாசிப்பு முடிந்தது. இப்போது உறுதிப்படுத்தலாம்.",
    speechUnavailableDisclosure:
      "குரல் வெளியீடு கிடைக்கவில்லை அல்லது முடக்கப்பட்டுள்ளது; கீழே உள்ள சரிபார்ப்புப் பெட்டியைத் தேர்ந்தெடுக்கவும்.",
  },
  "te-IN": {
    stageBadges: {
      idle: "సిద్ధం",
      captured: "నమోదైంది",
      needs_clarification: "స్పష్టత అవసరం",
      ready_for_read_back: "వినడానికి / తనిఖీకి సిద్ధం",
      awaiting_confirmation: "నిర్ధారణ కోసం వేచి ఉంది",
      confirmed: "నిర్ధారించబడింది",
      saving: "సేవ్ చేస్తోంది",
      saved: "సేవ్ అయింది",
      cancelled: "రద్దు చేయబడింది",
      validation_failed: "తనిఖీ విఫలమైంది",
      save_failed: "సేవ్ విఫలమైంది",
    },
    personLabel: "వ్యక్తి / కాంట్రాక్టర్",
    batchLabel: "పని బ్యాచ్",
    rateLabel: "ఒప్పుకున్న రేటు",
    unitLabel: "యూనిట్",
    resultingBalanceLabel: "కొత్త బ్యాలెన్స్",
    confirmedContextHeading: "నిర్ధారించిన వివరాలు",
    accessibleReviewCheckboxLabel:
      "పైన చూపిన వ్యక్తి, బ్యాచ్, మొత్తం, రేటు, యూనిట్ మరియు బ్యాలెన్స్ వివరాలను తనిఖీ చేశాను",
    readBackRequiredHint:
      "నిర్ధారించే ముందు దయచేసి వాయిస్ వినండి లేదా పై తనిఖీ బాక్స్‌ను టిక్ చేయండి.",
    readBackCompletedNote:
      "ఈ డ్రాఫ్ట్ చదవడం పూర్తయింది. ఇప్పుడు నిర్ధారించవచ్చు.",
    speechUnavailableDisclosure:
      "వాయిస్ ప్లేబ్యాక్ అందుబాటులో లేదు లేదా మ్యూట్ చేయబడింది; దయచేసి పై తనిఖీ బాక్స్‌ను టిక్ చేయండి.",
  },
  "kn-IN": {
    stageBadges: {
      idle: "ಸಿದ್ಧ",
      captured: "ದಾಖಲಾಗಿದೆ",
      needs_clarification: "ಸ್ಪಷ್ಟನೆ ಅಗತ್ಯವಿದೆ",
      ready_for_read_back: "ಕೇಳಲು / ಪರಿಶೀಲಿಸಲು ಸಿದ್ಧ",
      awaiting_confirmation: "ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ",
      confirmed: "ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      saving: "ಉಳಿಸಲಾಗುತ್ತಿದೆ",
      saved: "ಉಳಿಸಲಾಗಿದೆ",
      cancelled: "ರದ್ದುಮಾಡಲಾಗಿದೆ",
      validation_failed: "ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ",
      save_failed: "ಉಳಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ",
    },
    personLabel: "ವ್ಯಕ್ತಿ / ಗುತ್ತಿಗೆದಾರ",
    batchLabel: "ಕೆಲಸದ ಬ್ಯಾಚ್",
    rateLabel: "ಒಪ್ಪಿದ ದರ",
    unitLabel: "ಘಟಕ",
    resultingBalanceLabel: "ಹೊಸ ಬಾಕಿ",
    confirmedContextHeading: "ದೃಢಪಡಿಸಿದ ಮಾಹಿತಿ",
    accessibleReviewCheckboxLabel:
      "ಮೇಲೆ ತೋರಿಸಿದ ವ್ಯಕ್ತಿ, ಬ್ಯಾಚ್, ಮೊತ್ತ, ದರ, ಘಟಕ ಮತ್ತು ಬಾಕಿಯನ್ನು ನಾನು ಪರಿಶೀಲಿಸಿದ್ದೇನೆ",
    readBackRequiredHint:
      "ದೃಢೀಕರಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಸಾರಾಂಶವನ್ನು ಕೇಳಿ ಅಥವಾ ಮೇಲಿನ ಪರಿಶೀಲನೆ ಬಾಕ್ಸ್ ಅನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    readBackCompletedNote:
      "ಈ ಡ್ರಾಫ್ಟ್ ಓದುವಿಕೆ ಪೂರ್ಣಗೊಂಡಿದೆ. ಈಗ ದೃಢೀಕರಿಸಬಹುದು.",
    speechUnavailableDisclosure:
      "ಧ್ವನಿ ಪ್ಲೇಬ್ಯಾಕ್ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಮ್ಯೂಟ್ ಆಗಿದೆ; ದಯವಿಟ್ಟು ಮೇಲಿನ ಪರಿಶೀಲನೆ ಬಾಕ್ಸ್ ಆಯ್ಕೆಮಾಡಿ.",
  },
  "ml-IN": {
    stageBadges: {
      idle: "തയ്യാറാണ്",
      captured: "രേഖപ്പെടുത്തി",
      needs_clarification: "വ്യക്തത ആവശ്യമാണ്",
      ready_for_read_back: "വായിച്ചു കേൾക്കാൻ / പരിശോധിക്കാൻ തയ്യാർ",
      awaiting_confirmation: "സ്ഥിരീകരണത്തിനായി കാത്തിരിക്കുന്നു",
      confirmed: "സ്ഥിരീകരിച്ചു",
      saving: "സേവ് ചെയ്യുന്നു",
      saved: "സേവ് ചെയ്തു",
      cancelled: "റദ്ദാക്കി",
      validation_failed: "പരിശോധന പരാജയപ്പെട്ടു",
      save_failed: "സേവ് പരാജയപ്പെട്ടു",
    },
    personLabel: "വ്യക്തി / കരാറുകാരൻ",
    batchLabel: "ജോലി ബാച്ച്",
    rateLabel: "നിശ്ചയിച്ച നിരക്ക്",
    unitLabel: "യൂണിറ്റ്",
    resultingBalanceLabel: "പുതിയ ബാക്കി",
    confirmedContextHeading: "ഉറപ്പാക്കിയ വിവരങ്ങൾ",
    accessibleReviewCheckboxLabel:
      "മുകളിൽ കാണിച്ച വ്യക്തി, ബാച്ച്, തുക, നിരക്ക്, യൂണിറ്റ്, പുതിയ ബാക്കി എന്നിവ ഞാൻ പരിശോധിച്ചു",
    readBackRequiredHint:
      "ഉറപ്പാക്കുന്നതിന് മുമ്പ് ശബ്ദത്തിൽ കേൾക്കുക അല്ലെങ്കിൽ മുകളിലെ പരിശോധനാ ബോക്സ് ടിക്ക് ചെയ്യുക.",
    readBackCompletedNote:
      "ഈ ഡ്രാഫ്റ്റിന്റെ വായന പൂർത്തിയായി. ഇപ്പോൾ ഉറപ്പാക്കാം.",
    speechUnavailableDisclosure:
      "ശബ്ദ വായന ലഭ്യമല്ല അല്ലെങ്കിൽ മ്യൂട്ട് ചെയ്തിരിക്കുന്നു; മുകളിലെ പരിശോധനാ ബോക്സ് ടിക്ക് ചെയ്യുക.",
  },
};

/** Returns localized Phase 2 workflow copy for `locale`. */
export function getPhase2WorkflowCopy(locale: SupportedLocale): Phase2WorkflowCopy {
  return PHASE2_WORKFLOW_COPY[locale];
}

/** Returns the localized Phase 4 voice UI copy dictionary for `locale`. */
export function getVoiceCopy(locale: SupportedLocale): VoiceCopy {
  return VOICE_COPY[locale];
}
