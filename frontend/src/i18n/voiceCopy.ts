/**
 * Localized voice interaction, capability honesty, and query read-back copy
 * for KaamGawah — Bolti Passbook across the 3 active app locales:
 *   - `en-IN` (Fallback baseline)
 *   - `hi-IN` (Unreviewed draft — pending consenting Hindi/Hinglish speaker check)
 *   - `ta-IN` (Provisional 2nd locale & unreviewed — pending consenting Tamil speaker check)
 *
 * Strictly excludes deferred locales (`te-IN`, `mr-IN`) and never claims 6
 * active languages.
 */

import type { VoiceMachineStatus } from "../voice/voiceStateMachine";
import type { SupportedLocale } from "./strings";

/** Complete Phase 4 localized UI dictionary for voice capture, TTS, and fallback. */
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
  micDeniedRecovery: string;
  noSpeechMessage: string;
  readSummaryBtn: string;
  readBalanceBtn: string;
  stopSpeakingBtn: string;
  muteAudioLabel: string;
  unmuteAudioLabel: string;
  ttsVoiceMissingNote: string;

  /** Narrow disambiguation & 2-failure touch/text escalation. */
  chooseBatchHeading: string;
  chooseDateHeading: string;
  twoFailureTitle: string;
  twoFailureBody: string;
  switchToTouchBtn: string;
  spokenConfirmHint: string;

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

    micReadyLabel: "Browser microphone ready (tap Speak to start)",
    micUnavailableInsecure:
      "Microphone capture requires localhost or HTTPS. Type your entry or use the touch buttons below.",
    micUnsupportedBrowser:
      "Live voice recognition is not available in this browser. Type your entry or use the touch buttons below.",
    micDeniedRecovery:
      "Microphone permission is blocked. Allow mic access in browser settings or switch to typing below.",
    noSpeechMessage:
      "No clear speech was heard. Tap Speak to try again, or type your update below.",
    readSummaryBtn: "Read Summary",
    readBalanceBtn: "Read Balance",
    stopSpeakingBtn: "Stop Audio",
    muteAudioLabel: "Mute Audio",
    unmuteAudioLabel: "Unmute Audio",
    ttsVoiceMissingNote:
      "Speech playback voice is unavailable for this language on this device. All details remain shown on screen.",

    chooseBatchHeading: "Which work batch is this for?",
    chooseDateHeading: "Confirm or choose the date",
    twoFailureTitle: "Voice had trouble twice — switch to easy touch entry",
    twoFailureBody:
      "Your details are safe and nothing was saved. Pick a tap option or edit the form directly below.",
    switchToTouchBtn: "Edit with Touch / Text",
    spokenConfirmHint:
      "Say \"Yes, save\" or tap Confirm below to save this exact draft.",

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

    micReadyLabel: "ब्राउज़र माइक तैयार है (शुरू करने के लिए बोलें दबाएँ)",
    micUnavailableInsecure:
      "माइक्रोफ़ोन के लिए localhost या HTTPS ज़रूरी है। नीचे लिखकर या टच बटन से दर्ज करें।",
    micUnsupportedBrowser:
      "इस ब्राउज़र में लाइव आवाज़ पहचान उपलब्ध नहीं है। नीचे लिखकर या टच बटन से दर्ज करें।",
    micDeniedRecovery:
      "माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र सेटिंग से अनुमति दें या नीचे लिखकर दर्ज करें।",
    noSpeechMessage:
      "साफ़ आवाज़ सुनाई नहीं दी। फिर बोलने के लिए टैप करें, या नीचे लिखकर दर्ज करें।",
    readSummaryBtn: "सार सुनें",
    readBalanceBtn: "बाकी हिसाब सुनें",
    stopSpeakingBtn: "आवाज़ रोकें",
    muteAudioLabel: "आवाज़ म्यूट करें",
    unmuteAudioLabel: "आवाज़ चालू करें",
    ttsVoiceMissingNote:
      "इस डिवाइस पर इस भाषा की बोलकर पढ़ने वाली आवाज़ उपलब्ध नहीं है। पूरी जानकारी स्क्रीन पर लिखी है।",

    chooseBatchHeading: "यह किस काम बैच के लिए है?",
    chooseDateHeading: "तारीख जांचें या चुनें",
    twoFailureTitle: "दो बार आवाज़ साफ़ नहीं मिली — आसान टच फ़ॉर्म इस्तेमाल करें",
    twoFailureBody:
      "आपका डेटा सुरक्षित है और अभी कुछ सेव नहीं हुआ। नीचे से विकल्प चुनें या सीधे फ़ॉर्म में बदलें।",
    switchToTouchBtn: "टच / लिखकर बदलें",
    spokenConfirmHint:
      "इस ड्राफ़्ट को सेव करने के लिए \"हाँ, सही है\" बोलें या नीचे पक्का करें दबाएँ।",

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

    micReadyLabel: "உலாவி மைக் தயாராக உள்ளது (தொடங்க பேச தட்டவும்)",
    micUnavailableInsecure:
      "மைக் பயன்படுத்த localhost அல்லது HTTPS தேவை. கீழே தட்டச்சு அல்லது தொடு பொத்தான்களைப் பயன்படுத்தவும்.",
    micUnsupportedBrowser:
      "இந்த உலாவியில் நேரடி குரல் அடையாளம் இல்லை. கீழே தட்டச்சு அல்லது தொடு பொத்தான்களைப் பயன்படுத்தவும்.",
    micDeniedRecovery:
      "மைக் அனுமதி தடுக்கப்பட்டுள்ளது. உலாவி அமைப்பில் அனுமதி வழங்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
    noSpeechMessage:
      "தெளிவான குரல் கேட்கவில்லை. மீண்டும் பேச தட்டவும், அல்லது கீழே தட்டச்சு செய்யவும்.",
    readSummaryBtn: "சுருக்கத்தைக் கேள்",
    readBalanceBtn: "மீதிக் கணக்கைக் கேள்",
    stopSpeakingBtn: "ஒலியை நிறுத்து",
    muteAudioLabel: "ஒலியை முடக்கு",
    unmuteAudioLabel: "ஒலியை இயக்கு",
    ttsVoiceMissingNote:
      "இந்த சாதனத்தில் இந்த மொழிக்கான குரல் வாசிப்பு இல்லை. அனைத்து விவரங்களும் திரையில் உள்ளன.",

    chooseBatchHeading: "இது எந்த வேலை தொகுதிக்கானது?",
    chooseDateHeading: "தேதியைச் சரிபார்க்கவும் அல்லது தேர்வு செய்யவும்",
    twoFailureTitle: "இரண்டு முறை குரல் தெளிவாக இல்லை — எளிய தொடு படிவத்திற்கு மாறவும்",
    twoFailureBody:
      "உங்கள் தகவல்கள் பாதுகாப்பாக உள்ளன, இன்னும் எதுவும் சேமிக்கப்படவில்லை. கீழே உள்ள விருப்பத்தைத் தேர்வு செய்யவும்.",
    switchToTouchBtn: "தொடு / தட்டச்சு மூலம் திருத்து",
    spokenConfirmHint:
      "இந்த வரைவைச் சேமிக்க \"ஆம், சரி\" எனச் சொல்லவும் அல்லது கீழே உறுதி செய் தட்டவும்.",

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

    micReadyLabel: "మైక్ సిద్ధంగా ఉంది (మాట్లాడటానికి నొక్కండి)",
    micUnavailableInsecure:
      "మైక్ ఉపయోగించడానికి localhost లేదా HTTPS అవసరం. క్రింద టైప్ చేయండి.",
    micUnsupportedBrowser:
      "ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు లేదు. క్రింద టైప్ చేయండి.",
    micDeniedRecovery:
      "మైక్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి.",
    noSpeechMessage:
      "వాయిస్ స్పష్టంగా వినబడలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    readSummaryBtn: "సారాంశం వినండి",
    readBalanceBtn: "బాకీ లెక్క వినండి",
    stopSpeakingBtn: "వాయిస్ ఆపండి",
    muteAudioLabel: "మ్యూట్",
    unmuteAudioLabel: "అన్‌మ్యూట్",
    ttsVoiceMissingNote:
      "ఈ పరికరంలో ఈ భాషకు వాయిస్ ప్లేబ్యాక్ లేదు. వివరాలు తెరపై కనిపిస్తాయి.",

    chooseBatchHeading: "ఇది ఏ పని బ్యాచ్‌కు సంబంధించినది?",
    chooseDateHeading: "తేదీని తనిఖీ చేయండి లేదా ఎంచుకోండి",
    twoFailureTitle: "వాయిస్ స్పష్టంగా లేదు — టచ్ ద్వారా నమోదు చేయండి",
    twoFailureBody:
      "మీ వివరాలు సురక్షితంగా ఉన్నాయి, ఇంకా ఏదీ సేవ్ కాలేదు. క్రింది ఎంపికను ఎంచుకోండి.",
    switchToTouchBtn: "టచ్ / టైప్ ద్వారా నమోదు చేయండి",
    spokenConfirmHint:
      "ఈ వివరాలను సేవ్ చేయడానికి \"అవును, సరిగ్గా ఉంది\" అని చెప్పండి లేదా నిర్ధారించండి నొక్కండి.",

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

    micReadyLabel: "ಮೈಕ್ ಸಿದ್ಧವಾಗಿದೆ (ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ)",
    micUnavailableInsecure:
      "ಮೈಕ್ ಬಳಸಲು localhost ಅಥವಾ HTTPS ಅಗತ್ಯವಿದೆ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micUnsupportedBrowser:
      "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
    micDeniedRecovery:
      "ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ.",
    noSpeechMessage:
      "ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    readSummaryBtn: "ಸಾರಾಂಶ ಕೇಳಿ",
    readBalanceBtn: "ಬಾಕಿ ಲೆಕ್ಕ ಕೇಳಿ",
    stopSpeakingBtn: "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ",
    muteAudioLabel: "ಮ್ಯೂಟ್",
    unmuteAudioLabel: "ಅನ್‌ಮ್ಯೂಟ್",
    ttsVoiceMissingNote:
      "ಈ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಯ ಧ್ವನಿ ಬೆಂಬಲವಿಲ್ಲ. ವಿವರಗಳು ಪರದೆಯ ಮೇಲೆ ಇವೆ.",

    chooseBatchHeading: "ಇದು ಯಾವ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗೆ ಸಂಬಂಧಿಸಿದೆ?",
    chooseDateHeading: "ದಿನಾಂಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ",
    twoFailureTitle: "ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ — ಟಚ್ ಮೂಲಕ ದಾಖಲಿಸಿ",
    twoFailureBody:
      "ನಿಮ್ಮ ವಿವರಗಳು ಸುರಕ್ಷಿತವಾಗಿವೆ, ಇನ್ನೂ ಏನೂ ಉಳಿದಿಲ್ಲ. ಕೆಳಗಿನ ಆಯ್ಕೆ ಬಳಸಿ.",
    switchToTouchBtn: "ಟಚ್ / ಟೈಪ್ ಮೂಲಕ ದಾಖಲಿಸಿ",
    spokenConfirmHint:
      "ಈ ವಿವರಗಳನ್ನು ಉಳಿಸಲು \"ಹೌದು, ಸರಿ\" ಎಂದು ಹೇಳಿ ಅಥವಾ ದೃಢೀಕರಿಸಿ ಟ್ಯಾಪ್ ಮಾಡಿ.",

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

    micReadyLabel: "മൈക്ക് തയ്യാറാണ് (സംസാരിക്കാൻ ടാപ്പ് ചെയ്യുക)",
    micUnavailableInsecure:
      "മൈക്ക് ഉപയോഗിക്കാൻ localhost അല്ലെങ്കിൽ HTTPS ആവശ്യമാണ്. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micUnsupportedBrowser:
      "ഈ ബ്രൗസറിൽ ശബ്ദ തിരിച്ചറിയൽ ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്യുക.",
    micDeniedRecovery:
      "മൈക്ക് അനുമതി നിഷേധിച്ചു. ബ്രൗസർ സെറ്റിംഗ്സിൽ അനുമതി നൽകുക.",
    noSpeechMessage:
      "ശബ്ദം വ്യക്തമായി കേട്ടില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.",
    readSummaryBtn: "സംഗ്രഹം കേൾക്കൂ",
    readBalanceBtn: "ബാക്കി കണക്ക് കേൾക്കൂ",
    stopSpeakingBtn: "ശബ്ദം നിർത്തുക",
    muteAudioLabel: "മ്യൂട്ട്",
    unmuteAudioLabel: "അൺമ്യൂട്ട്",
    ttsVoiceMissingNote:
      "ഈ ഉപകരണത്തിൽ ഈ ഭാഷയിലുള്ള ശബ്ദ പിന്തുണ ലഭ്യമല്ല. വിവരങ്ങൾ സ്ക്രീനിൽ കാണാം.",

    chooseBatchHeading: "ഇത് ഏത് വർക്ക് ബാച്ചിനെക്കുറിച്ചാണ്?",
    chooseDateHeading: "തീയതി പരിശോധിക്കുക അല്ലെങ്കിൽ തിരഞ്ഞെടുക്കുക",
    twoFailureTitle: "ശബ്ദം വ്യക്തമല്ല — ടച്ച് വഴി രേഖപ്പെടുത്തുക",
    twoFailureBody:
      "നിങ്ങളുടെ വിവരങ്ങൾ സുരക്ഷിതമാണ്, ഒന്നും ഇതുവരെ സേവ് ചെയ്തിട്ടില്ല.",
    switchToTouchBtn: "ടച്ച് / ടൈപ്പ് വഴി രേഖപ്പെടുത്തുക",
    spokenConfirmHint:
      "ഈ വിവരങ്ങൾ സേവ് ചെയ്യാൻ \"അതെ, ശരിയാണ്\" എന്ന് പറയുകയോ സ്ഥിരീകരിക്കുക ടാപ്പ് ചെയ്യുകയോ ചെയ്യുക.",

    queryAnswerHeading: "പാസ്ബുക്ക് മറുപടി (കാണാൻ മാത്രം)",
    noAutoplayNotice:
      "സ്വകാര്യതയ്ക്കായി ശബ്ദം തനിയെ പ്ലേ ചെയ്യില്ല. കേൾക്കാൻ ബട്ടൺ അമർത്തുക.",
  },
};

/** Returns the localized Phase 4 voice UI copy dictionary for `locale`. */
export function getVoiceCopy(locale: SupportedLocale): VoiceCopy {
  return VOICE_COPY[locale];
}
