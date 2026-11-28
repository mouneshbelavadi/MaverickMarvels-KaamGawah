import type { PrimaryTab } from "../app/router";

/** Locales implemented in the M1 shell UI dictionary. */
export type SupportedLocale = "en-IN" | "hi-IN" | "ta-IN" | "te-IN" | "kn-IN" | "ml-IN";

/** Review and scope honesty classification for a UI locale. */
export type LocaleSupportStatus =
  | "fallback_baseline"
  | "primary_unreviewed"
  | "provisional_unreviewed";

/** Metadata describing each selectable language without overclaiming speech support. */
export interface LocaleMetadata {
  code: SupportedLocale;
  nativeLabel: string;
  englishLabel: string;
  status: LocaleSupportStatus;
  provisional: boolean;
  reviewed: boolean;
  statusTag: string;
  disclosureNote: string;
}

/** Preserved brand name across all locales per `docs/DECISIONS.md` ADR-001. */
export const BRAND_NAME = "KaamGawah — Bolti Passbook";

/** Preserved product tagline per `docs/DECISIONS.md` ADR-001. */
export const BRAND_TAGLINE = "Every piece counts. Every rupee matters.";

/** Default startup UI locale in M1 foundation shell. */
export const DEFAULT_LOCALE: SupportedLocale = "en-IN";

/** Ordered list of locales genuinely implemented in M1 UI strings. */
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = [
  "en-IN",
  "hi-IN",
  "ta-IN",
  "te-IN",
  "kn-IN",
  "ml-IN",
] as const;

/** Per-locale readiness disclosures tracking UI translation independently from STT/TTS. */
export const LOCALE_METADATA: Record<SupportedLocale, LocaleMetadata> = {
  "en-IN": {
    code: "en-IN",
    nativeLabel: "English",
    englishLabel: "English",
    status: "fallback_baseline",
    provisional: false,
    reviewed: true,
    statusTag: "Ready",
    disclosureNote: "Voice and touch input available in English.",
  },
  "hi-IN": {
    code: "hi-IN",
    nativeLabel: "हिन्दी",
    englishLabel: "Hindi",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: true,
    statusTag: "तैयार",
    disclosureNote: "बोलकर या लिखकर आसानी से काम और हिसाब दर्ज करें।",
  },
  "ta-IN": {
    code: "ta-IN",
    nativeLabel: "தமிழ்",
    englishLabel: "Tamil",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: true,
    statusTag: "தயார்",
    disclosureNote: "தமிழில் பேசியோ அல்லது எழுதியோ எளிதாகப் பதிவு செய்யலாம்.",
  },
  "te-IN": {
    code: "te-IN",
    nativeLabel: "తెలుగు",
    englishLabel: "Telugu",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: true,
    statusTag: "సిద్ధం",
    disclosureNote: "తెలుగులో మాట్లాడి లేదా టైప్ చేసి సులభంగా నమోదు చేయవచ్చు.",
  },
  "kn-IN": {
    code: "kn-IN",
    nativeLabel: "ಕನ್ನಡ",
    englishLabel: "Kannada",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: true,
    statusTag: "ಸಿದ್ಧ",
    disclosureNote: "ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ಸುಲಭವಾಗಿ ದಾಖಲಿಸಬಹುದು.",
  },
  "ml-IN": {
    code: "ml-IN",
    nativeLabel: "മലയാളം",
    englishLabel: "Malayalam",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: true,
    statusTag: "തയ്യാർ",
    disclosureNote: "മലയാളത്തിൽ സംസാരിച്ചോ ടൈപ്പ് ചെയ്തോ എളുപ്പത്തിൽ രേഖപ്പെടുത്താം.",
  },
};

/** Complete localized dictionary contract for the M1 branded shell. */
export interface AppStrings {
  brand: {
    name: string;
    tagline: string;
    shortSubtitle: string;
    workerOwnedBadge: string;
  };
  skipToMain: string;
  nav: {
    ariaLabel: string;
    tabs: Record<PrimaryTab, string>;
    tabHints: Record<PrimaryTab, string>;
    persistentSpeakLabel: string;
  };
  demoBanner: {
    badge: string;
    title: string;
    body: string;
  };
  languageSwitcher: {
    label: string;
    ariaLabel: string;
    provisionalBadge: string;
    unreviewedBadge: string;
    scopeNote: string;
  };
  activeBatch: {
    label: string;
    emptyLabel: string;
    emptyHint: string;
    switchActionLabel: string;
    switchUnavailableNote: string;
  };
  emptyPassbook: {
    eyebrow: string;
    heading: string;
    description: string;
    primaryActionLabel: string;
    secondaryActionLabel: string;
    confirmedSummaryTitle: string;
    earnedLabel: string;
    receivedLabel: string;
    outstandingLabel: string;
    notRecordedValue: string;
    conditionalNotice: string;
    zeroBalanceNote: string;
  };
  unavailable: {
    phaseBadgePrefix: string;
    microphoneHeading: string;
    microphoneBody: string;
    microphoneButtonLabel: string;
    ledgerHeading: string;
    ledgerBody: string;
    workTabHeading: string;
    workTabBody: string;
    workDetailHeading: string;
    workDetailBody: string;
    earningsTabHeading: string;
    earningsTabBody: string;
    settingsControlsNote: string;
    backToSpeakLabel: string;
  };
  diagnostics: {
    sectionTitle: string;
    sectionSubtitle: string;
    refreshButton: string;
    refreshingButton: string;
    loadingLabel: string;
    healthHeading: string;
    capabilitiesHeading: string;
    labels: {
      status: string;
      database: string;
      schemaVersion: string;
      demoMode: string;
      timestampUtc: string;
      keylessMode: string;
      speechProvider: string;
      uploadStt: string;
      llmParser: string;
      uiLocales: string;
      parserLocales: string;
      supportedUnits: string;
      singleDeliveryBoundary: string;
      reworkLifecycle: string;
      contractorAck: string;
      capabilityNote: string;
    };
    values: {
      healthy: string;
      ready: string;
      yes: string;
      no: string;
      enabled: string;
      disabled: string;
      configured: string;
      notConfiguredKeyNotSet: string;
      supported: string;
      deferred: string;
      noneReported: string;
    };
    errors: {
      title: string;
      offline: string;
      network: string;
      parse: string;
      apiFallback: string;
      retryButton: string;
      codeLabel: string;
      requestIdLabel: string;
      retryableHint: string;
      nonRetryableHint: string;
    };
  };
}

/** M1 localized UI dictionaries for `en-IN`, `hi-IN`, and provisional `ta-IN`. */
export const STRINGS: Record<SupportedLocale, AppStrings> = {
  "en-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: BRAND_TAGLINE,
      shortSubtitle: "Worker-owned personal piecework passbook",
      workerOwnedBadge: "Worker-owned personal record",
    },
    skipToMain: "Skip to main content",
    nav: {
      ariaLabel: "Primary passbook navigation",
      tabs: {
        speak: "Speak",
        work: "Work",
        earnings: "Earnings",
        settings: "Settings",
      },
      tabHints: {
        speak: "Voice home and passbook overview",
        work: "Work batches and piece counts",
        earnings: "Confirmed earnings and expenses",
        settings: "Language, diagnostics, and controls",
      },
      persistentSpeakLabel: "Speak",
    },
    demoBanner: {
      badge: "Demo Mode",
      title: "Local synthetic demo workspace — zero real worker records",
      body: "KaamGawah runs locally without API keys, AI logins, or employer accounts. Passbook notes reflect worker-reported records (\"according to your records\"), not legal proof or payroll.",
    },
    languageSwitcher: {
      label: "Language",
      ariaLabel: "Choose passbook display language",
      provisionalBadge: "Provisional",
      unreviewedBadge: "Unreviewed",
      scopeNote:
        "Available in English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, and മലയാളം. Speech input uses your device's built-in language settings.",
    },
    activeBatch: {
      label: "Active batch",
      emptyLabel: "No active work batch selected yet",
      emptyHint:
        "Once saved batches exist in your passbook, your current batch (pairs, rate, and due date) will stay visible here.",
      switchActionLabel: "Switch",
      switchUnavailableNote: "Batch switching activates once work orders are enabled in Phases 2–3.",
    },
    emptyPassbook: {
      eyebrow: "Foundation Passbook · Empty State",
      heading: "Your personal work passbook is ready",
      description:
        "No work batches, deliveries, or payments have been saved yet. When ledger workflows open in Phases 2–3, you can record work batches, daily progress, thread expenses, and payments with explicit review before saving.",
      primaryActionLabel: "Inspect Work Passbook",
      secondaryActionLabel: "Check System & Language Status",
      confirmedSummaryTitle: "Confirmed passbook summary",
      earnedLabel: "Earned (accepted work)",
      receivedLabel: "Received",
      outstandingLabel: "Outstanding",
      notRecordedValue: "Not recorded yet",
      conditionalNotice:
        "Order expected value and rework potential always remain visually separate from confirmed earnings.",
      zeroBalanceNote:
        "Balances stay empty until confirmed work events are saved on the server.",
    },
    unavailable: {
      phaseBadgePrefix: "Foundation Release (M1)",
      microphoneHeading: "Microphone capture is not active yet",
      microphoneBody:
        "Live browser speech recognition (SpeechRecognition) and spoken read-back (TTS) depend on your browser and installed voices. KaamGawah never simulates live mic capture or canned transcripts.",
      microphoneButtonLabel: "Speak or use touch entry",
      ledgerHeading: "Deterministic piecework ledger coming next",
      ledgerBody:
        "Authoritative SQLite event storage, atomic progress + expense bundles, 4-way piece reconciliation, and exact integer-paise math arrive in Phases 2–3.",
      workTabHeading: "Work Passbook — Coming in Phases 2–3",
      workTabBody:
        "This route (/work) will list your piecework batches with progress, rate, due date, and quick switching once the server ledger endpoints are connected.",
      workDetailHeading: "Batch Detail & 4-Way Reconciliation",
      workDetailBody:
        "Batch inspection (/work/:id) displays accepted, rework, rejected, and unaccounted counts alongside confirmed vs. conditional totals.",
      earningsTabHeading: "Earnings & Expenses — Coming in Phases 2–3",
      earningsTabBody:
        "This view will separate confirmed Earned, Received, and Outstanding balances from thread expenses, net cash, and conditional potential values.",
      settingsControlsNote:
        "Worker-controlled record deletion, synthetic demo reset, offline pending audio controls, and mute controls arrive across Phases 2–5.",
      backToSpeakLabel: "Back to Speak home",
    },
    diagnostics: {
      sectionTitle: "System Health & Capability Status",
      sectionSubtitle: "Live read-only diagnostics from /api/health and /api/capabilities",
      refreshButton: "Refresh status",
      refreshingButton: "Checking server...",
      loadingLabel: "Checking server readiness and capabilities...",
      healthHeading: "Readiness (/api/health)",
      capabilitiesHeading: "Server Capabilities (/api/capabilities)",
      labels: {
        status: "Server status",
        database: "SQLite database",
        schemaVersion: "Schema version",
        demoMode: "Demo mode",
        timestampUtc: "Server timestamp (UTC)",
        keylessMode: "Keyless startup",
        speechProvider: "Speech provider mode",
        uploadStt: "Server upload STT",
        llmParser: "Optional LLM parser",
        uiLocales: "Server UI locales",
        parserLocales: "Deterministic parser locales",
        supportedUnits: "Supported units",
        singleDeliveryBoundary: "Single delivery + correction MVP",
        reworkLifecycle: "Multi-step rework resubmission",
        contractorAck: "Contractor-verified acknowledgment",
        capabilityNote: "Runtime note",
      },
      values: {
        healthy: "Healthy",
        ready: "Ready",
        yes: "Yes",
        no: "No",
        enabled: "Enabled",
        disabled: "Disabled",
        configured: "Configured",
        notConfiguredKeyNotSet: "Not configured (key not set)",
        supported: "Supported",
        deferred: "Deferred (not active)",
        noneReported: "None reported yet",
      },
      errors: {
        title: "Diagnostics request could not complete",
        offline: "You appear offline. Connect to check the local server.",
        network: "Could not reach the backend API.",
        parse: "The server returned an unreadable diagnostics payload.",
        apiFallback: "The server reported an error while checking status.",
        retryButton: "Retry",
        codeLabel: "Error code",
        requestIdLabel: "Request ID",
        retryableHint: "Temporary issue — safe to retry.",
        nonRetryableHint: "Needs configuration or route check before retrying.",
      },
    },
  },

  "hi-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: "हर पीस की गिनती, हर रुपये का हिसाब।",
      shortSubtitle: "कारीगर की अपनी बोलती काम-कमाई पासबुक",
      workerOwnedBadge: "कारीगर की निजी पासबुक",
    },
    skipToMain: "मुख्य सामग्री पर जाएँ",
    nav: {
      ariaLabel: "मुख्य पासबुक नेविगेशन",
      tabs: {
        speak: "बोलें",
        work: "काम",
        earnings: "कमाई",
        settings: "सेटिंग्स",
      },
      tabHints: {
        speak: "बोलकर शुरुआत और पासबुक सार",
        work: "काम के बैच और पीस गिनती",
        earnings: "पक्की कमाई और खर्च का हिसाब",
        settings: "भाषा, सिस्टम जांच और नियंत्रण",
      },
      persistentSpeakLabel: "बोलें",
    },
    demoBanner: {
      badge: "डेमो मोड",
      title: "स्थानीय सिंथेटिक डेमो पासबुक — कोई असली कारीगर डेटा नहीं",
      body: "KaamGawah बिना किसी API की, AI लॉगिन या मालिक के खाते के चलता है। यह सिर्फ 'आपके रिकॉर्ड के अनुसार' निजी हिसाब रखता है — कोई कानूनी प्रमाण या पेरोल नहीं।",
    },
    languageSwitcher: {
      label: "भाषा",
      ariaLabel: "पासबुक दिखाने की भाषा चुनें",
      provisionalBadge: "अस्थायी",
      unreviewedBadge: "स्पीकर जांच बाकी",
      scopeNote:
        "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, और മലയാളം में उपलब्ध। आवाज़ इनपुट आपके डिवाइस की भाषा सेटिंग्स पर आधारित है।",
    },
    activeBatch: {
      label: "सक्रिय बैच",
      emptyLabel: "अभी कोई सक्रिय काम बैच चुना नहीं गया है",
      emptyHint:
        "काम का बैच सेव होने के बाद आपका चालू बैच (जोड़ी, रेट और तारीख) यहाँ दिखेगा।",
      switchActionLabel: "बदलें",
      switchUnavailableNote: "कम से कम एक काम बैच बनने के बाद बैच बदलना सक्रिय होगा।",
    },
    emptyPassbook: {
      eyebrow: "फाउंडेशन पासबुक · खाली स्थिति",
      heading: "आपकी निजी काम पासबुक तैयार है",
      description:
        "अभी कोई काम बैच, डिलीवरी या भुगतान दर्ज नहीं है। हर एंट्री आपकी जांच और पुष्टि के बाद ही पक्के बहीखाते में सेव होगी।",
      primaryActionLabel: "काम पासबुक देखें",
      secondaryActionLabel: "सिस्टम और भाषा स्थिति जांचें",
      confirmedSummaryTitle: "पक्का पासबुक सार",
      earnedLabel: "कमाई (स्वीकृत काम)",
      receivedLabel: "मिला पैसा",
      outstandingLabel: "बाकी पैसा",
      notRecordedValue: "अभी दर्ज नहीं",
      conditionalNotice:
        "पूरे ऑर्डर का अनुमानित मूल्य और सुधार वाले पीस की संभावित रकम पक्की कमाई से हमेशा अलग रखी जाती है।",
      zeroBalanceNote:
        "जब तक सर्वर पर कोई काम पक्का सेव न हो, कोई नकली या अनुमानित राशि नहीं दिखाई जाती।",
    },
    unavailable: {
      phaseBadgePrefix: "फाउंडेशन रिलीज़ (M1)",
      microphoneHeading: "माइक्रोफ़ोन रिकॉर्डिंग अभी सक्रिय नहीं है",
      microphoneBody:
        "असली ब्राउज़र वॉइस पहचान (SpeechRecognition) और बोलकर पढ़ना (TTS) डिवाइस/ब्राउज़र सपोर्ट पर निर्भर हैं। यहाँ कोई नकली माइक पहचान नहीं दिखाई जाती।",
      microphoneButtonLabel: "M1 में माइक उपलब्ध नहीं",
      ledgerHeading: "सटीक पीस-रेट बहीखाता अगले चरण में",
      ledgerBody:
        "SQLite लेजर, काम + धागा खर्च एक साथ सेव, 4-तरफ़ा पीस मिलान और पैसे-आधारित सटीक गणित स्थानीय पासबुक में उपलब्ध हैं।",
      workTabHeading: "काम पासबुक",
      workTabBody:
        "सर्वर लेजर जुड़ने के बाद इस पेज (/work) पर आपके सभी काम बैच, प्रगति, रेट और सक्रिय बैच बदलने के विकल्प दिखेंगे।",
      workDetailHeading: "बैच विवरण और 4-तरफ़ा पीस मिलान",
      workDetailBody:
        "/work/:id पर स्वीकृत, सुधार, अस्वीकृत और हिसाब-बाकी पीस की बड़ी गिनती व पक्का/संभावित हिसाब दिखता है।",
      earningsTabHeading: "कमाई और खर्च",
      earningsTabBody:
        "यहाँ स्वीकृत कमाई, मिला पैसा और बाकी रकम को धागे-सुई के खर्च, शुद्ध नकद और संभावित रकम से अलग दिखाया जाएगा।",
      settingsControlsNote:
        "रिकॉर्ड सुधार/हटाना, डेमो रीसेट, ऑफ़लाइन ऑडियो कतार और म्यूट कंट्रोल सेटिंग्स व पासबुक में उपलब्ध हैं।",
      backToSpeakLabel: "बोलें होम पर लौटें",
    },
    diagnostics: {
      sectionTitle: "सिस्टम स्वास्थ्य और क्षमता जांच",
      sectionSubtitle: "/api/health और /api/capabilities से सीधी read-only स्थिति",
      refreshButton: "स्थिति ताज़ा करें",
      refreshingButton: "सर्वर जांच जारी...",
      loadingLabel: "सर्वर और क्षमताओं की जांच हो रही है...",
      healthHeading: "सर्वर स्वास्थ्य (/api/health)",
      capabilitiesHeading: "सर्वर क्षमताएँ (/api/capabilities)",
      labels: {
        status: "सर्वर स्थिति",
        database: "SQLite डेटाबेस",
        schemaVersion: "स्कीमा संस्करण",
        demoMode: "डेमो मोड",
        timestampUtc: "सर्वर समय (UTC)",
        keylessMode: "बिना API की के शुरुआत",
        speechProvider: "स्पीच प्रदाता मोड",
        uploadStt: "सर्वर ऑडियो अपलोड STT",
        llmParser: "वैकल्पिक LLM पार्सर",
        uiLocales: "सर्वर UI भाषाएँ",
        parserLocales: "पार्सर भाषाएँ",
        supportedUnits: "समर्थित इकाइयाँ",
        singleDeliveryBoundary: "सिंगल डिलीवरी + सुधार सीमा",
        reworkLifecycle: "दोबारा सुधार चक्र",
        contractorAck: "ठेकेदार सत्यापित पावती",
        capabilityNote: "रनटाइम नोट",
      },
      values: {
        healthy: "ठीक है",
        ready: "तैयार",
        yes: "हाँ",
        no: "नहीं",
        enabled: "चालू",
        disabled: "बंद",
        configured: "सेट है",
        notConfiguredKeyNotSet: "सेट नहीं है (API key नहीं)",
        supported: "समर्थित",
        deferred: "स्थगित (सक्रिय नहीं)",
        noneReported: "अभी कोई दर्ज नहीं",
      },
      errors: {
        title: "सर्वर जांच पूरी नहीं हो सकी",
        offline: "डिवाइस ऑफ़लाइन दिख रहा है। कनेक्शन जांचकर पुनः प्रयास करें।",
        network: "बैकएंड API से संपर्क नहीं हो पाया।",
        parse: "सर्वर से प्राप्त जानकारी सही रूप में नहीं पढ़ी जा सकी।",
        apiFallback: "स्थिति जांचते समय सर्वर ने त्रुटि भेजी।",
        retryButton: "फिर कोशिश करें",
        codeLabel: "त्रुटि कोड",
        requestIdLabel: "अनुरोध ID",
        retryableHint: "अस्थायी समस्या — फिर से कोशिश कर सकते हैं।",
        nonRetryableHint: "दोबारा कोशिश से पहले सेटअप या रूट जांचें।",
      },
    },
  },

  "ta-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: "ஒவ்வொரு எண்ணிக்கையும் முக்கியம். ஒவ்வொரு ரூபாயும் முக்கியம்.",
      shortSubtitle: "தொழிலாளியின் தனிப்பட்ட பேசும் வேலைப் பாஸ்புக்",
      workerOwnedBadge: "தொழிலாளியின் தனிப்பட்ட பதிவு",
    },
    skipToMain: "முதன்மைப் பகுதிக்குச் செல்லவும்",
    nav: {
      ariaLabel: "முதன்மை பாஸ்புக் வழிசெலுத்தல்",
      tabs: {
        speak: "பேசுக",
        work: "வேலை",
        earnings: "வருமானம்",
        settings: "அமைப்புகள்",
      },
      tabHints: {
        speak: "முகப்பு மற்றும் பாஸ்புக் சுருக்கம்",
        work: "வேலைத் தொகுப்புகள் மற்றும் எண்ணிக்கை",
        earnings: "உறுதியான வருமானம் மற்றும் செலவுகள்",
        settings: "மொழி, கணினி நிலை மற்றும் கட்டுப்பாடுகள்",
      },
      persistentSpeakLabel: "பேசுக",
    },
    demoBanner: {
      badge: "மாதிரி முறை",
      title: "உள்ளூர் மாதிரி பாஸ்புக் — உண்மையான தொழிலாளர் தரவு இல்லை",
      body: "KaamGawah எந்த API சாவியும், AI உள்நுழைவும் அல்லது முதலாளி கணக்கும் இன்றி இயங்குகிறது. இவை 'உங்கள் பதிவுகளின்படி' காட்டப்படும் குறிப்புகள் மட்டுமே; சட்டச் சான்று அல்ல. (தமிழ் மொழிபெயர்ப்பு சரிபார்ப்பு நிலுவையில் உள்ளது.)",
    },
    languageSwitcher: {
      label: "மொழி",
      ariaLabel: "பாஸ்புக் காட்சி மொழியைத் தேர்ந்தெடுக்கவும்",
      provisionalBadge: "தற்காலிகம்",
      unreviewedBadge: "சரிபார்க்கப்படாதது",
      scopeNote:
        "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, மற்றும் മലയാളം மொழிகளில் கிடைக்கிறது.",
    },
    activeBatch: {
      label: "செயலில் உள்ள வேலை",
      emptyLabel: "செயலில் உள்ள வேலைத் தொகுப்பு எதுவும் தேர்ந்தெடுக்கப்படவில்லை",
      emptyHint:
        "வேலைத் தொகுப்பு சேமிக்கப்பட்ட பிறகு உங்கள் நடப்பு தொகுப்பு (எண்ணிக்கை, வீதம், தேதி) இங்கே தெரியும்.",
      switchActionLabel: "மாற்று",
      switchUnavailableNote:
        "வேலைத் தொகுப்புகள் சேமிக்கப்பட்ட பிறகு மாற்றலாம்.",
    },
    emptyPassbook: {
      eyebrow: "அடிப்படைப் பாஸ்புக் (M1) · காலி நிலை",
      heading: "உங்கள் தனிப்பட்ட வேலைப் பாஸ்புக் தயாராக உள்ளது",
      description:
        "இதுவரை எந்த வேலைத் தொகுப்போ பணவரவோ சேமிக்கப்படவில்லை. ஒவ்வொரு பதிவையும் சரிபார்த்து உறுதிசெய்த பின்னரே சேமிக்க முடியும்.",
      primaryActionLabel: "வேலைப் பாஸ்புக்கைத் திறக்கவும்",
      secondaryActionLabel: "கணினி மற்றும் மொழி நிலையைச் சரிபார்க்கவும்",
      confirmedSummaryTitle: "உறுதியான பாஸ்புக் சுருக்கம்",
      earnedLabel: "சம்பாதித்தது (ஏற்கப்பட்ட வேலை)",
      receivedLabel: "பெற்ற தொகை",
      outstandingLabel: "நிலுவைத் தொகை",
      notRecordedValue: "இன்னும் பதிவு செய்யப்படவில்லை",
      conditionalNotice:
        "எதிர்பார்க்கப்படும் மொத்த மதிப்பும் திருத்தப் பணிகளின் சாத்திய மதிப்பும் உறுதியான வருமானத்திலிருந்து எப்போதும் தனித்தே காட்டப்படும்.",
      zeroBalanceNote:
        "உறுதிப்படுத்தப்பட்ட வேலைப் பதிவுகள் சேமிக்கப்படும் வரை போலியான தொகை எதுவும் காட்டப்படாது.",
    },
    unavailable: {
      phaseBadgePrefix: "அடிப்படை வெளியீடு (M1)",
      microphoneHeading: "மைக்ரோஃபோன் பதிவு இன்னும் செயல்படுத்தப்படவில்லை",
      microphoneBody:
        "நேரடி உலாவி பேச்சு அறிதல் (SpeechRecognition) மற்றும் குரல் வாசிப்பு (TTS) உலாவி/சாதன ஆதரவைப் பொறுத்தது. போலி மைக் பதிவு எதுவும் இயக்கப்படாது.",
      microphoneButtonLabel: "M1-இல் மைக்ரோஃபோன் இல்லை",
      ledgerHeading: "துல்லியமான கணக்குப் பதிவேடு அடுத்து வருகிறது",
      ledgerBody:
        "SQLite நிகழ்வுப் பதிவேடு, வேலை + நூல் செலவு இணைப்பு, 4-வகை எண்ணிக்கை சரிபார்ப்பு மற்றும் பைசா துல்லியக் கணக்கு உள்ளூர் பாஸ்புக்கில் உள்ளன.",
      workTabHeading: "வேலைப் பாஸ்புக்",
      workTabBody:
        "பதிவேடு இணைக்கப்பட்ட பிறகு (/work) உங்கள் வேலைத் தொகுப்புகள், முன்னேற்றம், வீதம் மற்றும் தேதிகளை இங்கே பார்க்கலாம்.",
      workDetailHeading: "தொகுப்பு விவரம் மற்றும் 4-வகை சரிபார்ப்பு",
      workDetailBody:
        "/work/:id பக்கத்தில் ஏற்கப்பட்டவை, திருத்தம், நிராகரிக்கப்பட்டவை மற்றும் கணக்கில் சேராதவை தனித்தனியாகக் காட்டப்படுகின்றன.",
      earningsTabHeading: "வருமானம் மற்றும் செலவுகள்",
      earningsTabBody:
        "உறுதியான வருமானம், பெற்ற பணம், நிலுவை ஆகியவை நூல் செலவு மற்றும் நிபந்தனை மதிப்புகளிலிருந்து தனித்து இங்கு காட்டப்படும்.",
      settingsControlsNote:
        "பதிவு திருத்தம்/நீக்கம், மாதிரித் தரவு மீட்டமைப்பு, ஆஃப்லைன் ஒலி வரிசை மற்றும் ஒலி முடக்கக் கட்டுப்பாடுகள் அமைப்புகள் & பாஸ்புக்கில் உள்ளன.",
      backToSpeakLabel: "பேசுக முகப்புக்குத் திரும்புக",
    },
    diagnostics: {
      sectionTitle: "கணினி ஆரோக்கியம் மற்றும் திறன் நிலை",
      sectionSubtitle: "/api/health மற்றும் /api/capabilities நேரடி read-only தகவல்",
      refreshButton: "நிலையைப் புதுப்பி",
      refreshingButton: "சரிபார்க்கிறது...",
      loadingLabel: "சேவையகம் மற்றும் திறன்கள் சரிபார்க்கப்படுகின்றன...",
      healthHeading: "சேவையக நிலை (/api/health)",
      capabilitiesHeading: "சேவையகத் திறன்கள் (/api/capabilities)",
      labels: {
        status: "சேவையக நிலை",
        database: "SQLite தரவுத்தளம்",
        schemaVersion: "திட்டப் பதிப்பு (Schema)",
        demoMode: "மாதிரி முறை (Demo)",
        timestampUtc: "சேவையக நேரம் (UTC)",
        keylessMode: "சாவி இல்லா தொடக்கம்",
        speechProvider: "பேச்சு சேவை முறை",
        uploadStt: "சேவையக ஒலி பதிவேற்ற STT",
        llmParser: "விருப்ப LLM பகுப்பாய்வி",
        uiLocales: "சேவையக UI மொழிகள்",
        parserLocales: "பகுப்பாய்வி மொழிகள்",
        supportedUnits: "ஆதரிக்கப்படும் அலகுகள்",
        singleDeliveryBoundary: "ஒற்றை வழங்கல் + திருத்த எல்லை",
        reworkLifecycle: "பல-படி திருத்தச் சுழற்சி",
        contractorAck: "ஒப்பந்ததாரர் சரிபார்த்த ஒப்புதல்",
        capabilityNote: "இயக்கக் குறிப்பு",
      },
      values: {
        healthy: "நலமாக உள்ளது",
        ready: "தயார்",
        yes: "ஆம்",
        no: "இல்லை",
        enabled: "இயக்கப்பட்டது",
        disabled: "முடக்கப்பட்டது",
        configured: "அமைக்கப்பட்டது",
        notConfiguredKeyNotSet: "அமைக்கப்படவில்லை (சாவி இல்லை)",
        supported: "ஆதரிக்கப்படுகிறது",
        deferred: "ஒத்திவைக்கப்பட்டது",
        noneReported: "இன்னும் அறிவிக்கப்படவில்லை",
      },
      errors: {
        title: "நிலைச் சரிபார்ப்பு முழுமையடையவில்லை",
        offline: "இணைப்புத் துண்டிக்கப்பட்டதாகத் தெரிகிறது. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.",
        network: "பின்தள API உடன் இணைக்க முடியவில்லை.",
        parse: "சேவையகம் அனுப்பிய தகவலைப் படிக்க முடியவில்லை.",
        apiFallback: "நிலையைச் சரிபார்க்கும்போது சேவையகப் பிழை ஏற்பட்டது.",
        retryButton: "மீண்டும் முயல்க",
        codeLabel: "பிழைக் குறியீடு",
        requestIdLabel: "கோரிக்கை ID",
        retryableHint: "தற்காலிகச் சிக்கல் — மீண்டும் முயற்சிக்கலாம்.",
        nonRetryableHint: "மீண்டும் முயலும் முன் அமைப்பைச் சரிபார்க்கவும்.",
      },
    },
  },

  "te-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: "ప్రతి పీస్ లెక్కింపు, ప్రతి రూపాయి లెక్క.",
      shortSubtitle: "కార్మికుడి వ్యక్తిగత మాట్లాడే పని పాస్‌బుక్",
      workerOwnedBadge: "కార్మికుడి వ్యక్తిగత రికార్డు",
    },
    skipToMain: "ప్రధాన విషయానికి వెళ్లండి",
    nav: {
      ariaLabel: "ప్రధాన పాస్‌బుక్ నావిగేషన్",
      tabs: {
        speak: "మాట్లాడండి",
        work: "పని",
        earnings: "సంపాదన",
        settings: "సెట్టింగ్స్",
      },
      tabHints: {
        speak: "హోమ్ మరియు పాస్‌బుక్ అవలోకనం",
        work: "పని బ్యాచ్‌లు మరియు పీస్ లెక్కింపు",
        earnings: "నిర్ధారించిన సంపాదన మరియు ఖర్చులు",
        settings: "భాష, సిస్టమ్ స్థితి మరియు నియంత్రణలు",
      },
      persistentSpeakLabel: "మాట్లాడండి",
    },
    demoBanner: {
      badge: "డెమో మోడ్",
      title: "స్థానిక డెమో వర్క్‌స్పేస్ — నిజమైన కార్మికుల రికార్డులు లేవు",
      body: "KaamGawah స్థానికంగా నడుస్తుంది. పాస్‌బుక్ రికార్డులు కార్మికుడు నమోదు చేసిన వివరాలు మాత్రమే, చట్టపరమైన రుజువు కాదు.",
    },
    languageSwitcher: {
      label: "భాష",
      ariaLabel: "పాస్‌బుక్ ప్రదర్శన భాషను ఎంచుకోండి",
      provisionalBadge: "",
      unreviewedBadge: "",
      scopeNote: "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, ಮತ್ತು മലയാളം లో అందుబాటులో ఉంది.",
    },
    activeBatch: {
      label: "యాక్టివ్ బ్యాచ్",
      emptyLabel: "ఇంకా ఏ పని బ్యాచ్ ఎంచుకోలేదు",
      emptyHint: "సేవ్ చేసిన బ్యాచ్‌లు ఉన్నప్పుడు మీ ప్రస్తుత బ్యాచ్ వివరాలు ఇక్కడ కనిపిస్తాయి.",
      switchActionLabel: "మార్చండి",
      switchUnavailableNote: "పని ఆర్డర్లు సేవ్ చేసిన తర్వాత మార్చవచ్చు.",
    },
    emptyPassbook: {
      eyebrow: "పాస్‌బుక్ · ప్రారంభ స్థితి",
      heading: "మీ వ్యక్తిగత పని పాస్‌బుక్ సిద్ధంగా ఉంది",
      description: "ఇంకా పని బ్యాచ్‌లు లేదా చెల్లింపులు సేవ్ చేయలేదు. వివరాలు మాట్లాడి లేదా టైప్ చేసి తనిఖీ చేసిన తర్వాత సేవ్ చేయవచ్చు.",
      primaryActionLabel: "పని పాస్‌బుక్ చూడండి",
      secondaryActionLabel: "సిస్టమ్ & భాష స్థితిని తనిఖీ చేయండి",
      confirmedSummaryTitle: "నిర్ధారించిన పాస్‌బుక్ సారాంశం",
      earnedLabel: "సంపాదించినది (ఆమోదించిన పని)",
      receivedLabel: "స్వీకరించినది",
      outstandingLabel: "బాకీ మొత్తం",
      notRecordedValue: "ఇంకా నమోదు కాలేదు",
      conditionalNotice: "ఆశించిన మొత్తం మరియు సరిదిద్దవలసినవి ఎల్లప్పుడూ వేరుగా చూపబడతాయి.",
      zeroBalanceNote: "సర్వర్‌లో పని రికార్డులు సేవ్ అయ్యే వరకు బ్యాలెన్స్ ఖాళీగా ఉంటుంది.",
    },
    unavailable: {
      phaseBadgePrefix: "విడుదల",
      microphoneHeading: "మైక్రోఫోన్ సిద్ధం",
      microphoneBody: "బ్రౌజర్ నేరుగా మాట్లాడటానికి సిద్ధంగా ఉంది.",
      microphoneButtonLabel: "మాట్లాడండి",
      ledgerHeading: "ఖచ్చితమైన లెడ్జర్",
      ledgerBody: "పైసాల వారీగా పూర్తి లెక్క స్థానిక డేటాబేస్‌లో సురక్షితంగా ఉంటుంది.",
      workTabHeading: "పని పాస్‌బుక్",
      workTabBody: "మీ పని బ్యాచ్‌లు, పూర్తి చేసిన సంఖ్య, రేటు వివరాలు ఇక్కడ కనిపిస్తాయి.",
      workDetailHeading: "బ్యాచ్ వివరాలు & లెక్కింపు",
      workDetailBody: "ఆమోదించినవి, సరిదిద్దవలసినవి, తిరస్కరించినవి వేరుగా కనిపిస్తాయి.",
      earningsTabHeading: "సంపాదన మరియు ఖర్చులు",
      earningsTabBody: "నికర సంపాదన, ఖర్చులు మరియు బాకీ మొత్తం ఇక్కడ ఉంటాయి.",
      settingsControlsNote: "డేటా రీసెట్ మరియు భాష మార్పు ఎంపికలు సెట్టింగ్స్‌లో ఉన్నాయి.",
      backToSpeakLabel: "హోమ్‌కు తిరిగి వెళ్లండి",
    },
    diagnostics: {
      sectionTitle: "సిస్టమ్ స్థితి మరియు సామర్థ్యాలు",
      sectionSubtitle: "/api/health మరియు /api/capabilities సమాచారం",
      refreshButton: "స్థితిని రీఫ్రెష్ చేయండి",
      refreshingButton: "తనిఖీ చేస్తోంది...",
      loadingLabel: "సిస్టమ్ తనిఖీ చేయబడుతోంది...",
      healthHeading: "సర్వర్ స్థితి (/api/health)",
      capabilitiesHeading: "సర్వర్ సామర్థ్యాలు (/api/capabilities)",
      labels: {
        status: "సర్వర్ స్థితి",
        database: "SQLite డేటాబేస్",
        schemaVersion: "స్కీమా వెర్షన్",
        demoMode: "డెమో మోడ్",
        timestampUtc: "సర్వర్ సమయం (UTC)",
        keylessMode: "కీలెస్ మోడ్",
        speechProvider: "వాయిస్ ప్రొవైడర్",
        uploadStt: "సర్వర్ STT",
        llmParser: "LLM పార్సర్",
        uiLocales: "UI భాషలు",
        parserLocales: "పార్సర్ భాషలు",
        supportedUnits: "మద్దతు గల యూనిట్లు",
        singleDeliveryBoundary: "డెలివరీ సరిహద్దు",
        reworkLifecycle: "రీవర్క్ సైకిల్",
        contractorAck: "కాంట్రాక్టర్ అంగీకారం",
        capabilityNote: "వివరణ",
      },
      values: {
        healthy: "సరిగ్గా ఉంది",
        ready: "సిద్ధం",
        yes: "అవును",
        no: "కాదు",
        enabled: "ఆన్ చేయబడింది",
        disabled: "ఆఫ్ చేయబడింది",
        configured: "అమర్చబడింది",
        notConfiguredKeyNotSet: "కీ అవసరం లేదు (కీలెస్)",
        supported: "మద్దతు ఉంది",
        deferred: "వాయిదా పడింది",
        noneReported: "ఏదీ లేదు",
      },
      errors: {
        title: "స్థితి తనిఖీ విఫలమైంది",
        offline: "కనెక్షన్ లేదు. దయచేసి తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
        network: "సర్వర్‌తో కనెక్ట్ కాలేదు.",
        parse: "సమాచారాన్ని చదవలేకపోయాము.",
        apiFallback: "సర్వర్ లోపం జరిగింది.",
        retryButton: "మళ్లీ ప్రయత్నించండి",
        codeLabel: "ఎర్రర్ కోడ్",
        requestIdLabel: "రిక్వెస్ట్ ID",
        retryableHint: "తాత్కాలిక సమస్య — మళ్లీ ప్రయత్నించవచ్చు.",
        nonRetryableHint: "సెట్టింగ్స్ తనిఖీ చేయండి.",
      },
    },
  },

  "kn-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: "ಪ್ರತಿ ಪೀಸ್ ಎಣಿಕೆ, ಪ್ರತಿ ರೂಪಾಯಿ ಲೆಕ್ಕ.",
      shortSubtitle: "ಕಾರ್ಮಿಕರ ವೈಯಕ್ತಿಕ ಮಾತನಾಡುವ ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್",
      workerOwnedBadge: "ಕಾರ್ಮಿಕರ ವೈಯಕ್ತಿಕ ದಾಖಲೆ",
    },
    skipToMain: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ತೆರಳಿ",
    nav: {
      ariaLabel: "ಮುಖ್ಯ ಪಾಸ್‌ಬುಕ್ ನ್ಯಾವಿಗೇಷನ್",
      tabs: {
        speak: "ಮಾತನಾಡಿ",
        work: "ಕೆಲಸ",
        earnings: "ಗಳಿಕೆ",
        settings: "ಸೆಟ್ಟಿಂಗ್ಸ್",
      },
      tabHints: {
        speak: "ಮುಖಪುಟ ಮತ್ತು ಪಾಸ್‌ಬುಕ್ ಅವಲೋಕನ",
        work: "ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳು ಮತ್ತು ಪೀಸ್ ಎಣಿಕೆ",
        earnings: "ದೃಢಪಡಿಸಿದ ಗಳಿಕೆ ಮತ್ತು ವೆಚ್ಚಗಳು",
        settings: "ಭಾಷೆ, ಸಿಸ್ಟಮ್ ಸ್ಥಿತಿ ಮತ್ತು ನಿಯಂತ್ರಣಗಳು",
      },
      persistentSpeakLabel: "ಮಾತನಾಡಿ",
    },
    demoBanner: {
      badge: "ಡೆಮೊ ಮೋಡ್",
      title: "ಸ್ಥಳೀಯ ಡೆಮೊ ವರ್ಕ್‌ಸ್ಪೇಸ್ — ನೈಜ ಕಾರ್ಮಿಕರ ದಾಖಲೆಗಳಿಲ್ಲ",
      body: "KaamGawah ಸ್ಥಳೀಯವಾಗಿ ಚಲಿಸುತ್ತದೆ. ಪಾಸ್‌ಬುಕ್ ವಿವರಗಳು ಕಾರ್ಮಿಕರು ದಾಖಲಿಸಿದ ಮಾಹಿತಿ ಮಾತ್ರ, ಕಾನೂನುಬದ್ಧ ಪುರಾವೆಯಲ್ಲ.",
    },
    languageSwitcher: {
      label: "ಭಾಷೆ",
      ariaLabel: "ಪಾಸ್‌ಬುಕ್ ಪ್ರದರ್ಶನ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      provisionalBadge: "",
      unreviewedBadge: "",
      scopeNote: "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, ಮತ್ತು മലയാളം ನಲ್ಲಿ ಲಭ್ಯವಿದೆ.",
    },
    activeBatch: {
      label: "ಸಕ್ರಿಯ ಬ್ಯಾಚ್",
      emptyLabel: "ಯಾವುದೇ ಸಕ್ರಿಯ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆಯ್ಕೆಯಾಗಿಲ್ಲ",
      emptyHint: "ಉಳಿಸಿದ ಬ್ಯಾಚ್‌ಗಳಿದ್ದಾಗ ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಬ್ಯಾಚ್ ವಿವರಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
      switchActionLabel: "ಬದಲಾಯಿಸಿ",
      switchUnavailableNote: "ಕೆಲಸದ ಆರ್ಡರ್‌ಗಳನ್ನು ಉಳಿಸಿದ ನಂತರ ಬದಲಾಯಿಸಬಹುದು.",
    },
    emptyPassbook: {
      eyebrow: "ಪಾಸ್‌ಬುಕ್ · ಆರಂಭಿಕ ಸ್ಥಿತಿ",
      heading: "ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್ ಸಿದ್ಧವಾಗಿದೆ",
      description: "ಇನ್ನೂ ಯಾವುದೇ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳು ಅಥವಾ ಪಾವತಿಗಳನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ. ವಿವರಗಳನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ ಉಳಿಸಬಹುದು.",
      primaryActionLabel: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್ ನೋಡಿ",
      secondaryActionLabel: "ಸಿಸ್ಟಮ್ & ಭಾಷೆಯ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ",
      confirmedSummaryTitle: "ದೃಢಪಡಿಸಿದ ಪಾಸ್‌ಬುಕ್ ಸಾರಾಂಶ",
      earnedLabel: "ಗಳಿಸಿದ್ದು (ಸ್ವೀಕೃತ ಕೆಲಸ)",
      receivedLabel: "ಸ್ವೀಕರಿಸಿದ ಮೊತ್ತ",
      outstandingLabel: "ಬಾಕಿ ಮೊತ್ತ",
      notRecordedValue: "ಇನ್ನೂ ದಾಖಲಾಗಿಲ್ಲ",
      conditionalNotice: "ನಿರೀಕ್ಷಿತ ಮೊತ್ತ ಮತ್ತು ತಿದ್ದುಪಡಿ ಕೆಲಸಗಳು ಯಾವಾಗಲೂ ಪ್ರತ್ಯೇಕವಾಗಿ ಕಾಣಿಸುತ್ತವೆ.",
      zeroBalanceNote: "ಸರ್ವರ್‌ನಲ್ಲಿ ದಾಖಲೆಗಳನ್ನು ಉಳಿಸುವವರೆಗೆ ಬ್ಯಾಲೆನ್ಸ್ ಖಾಲಿಯಾಗಿರುತ್ತದೆ.",
    },
    unavailable: {
      phaseBadgePrefix: "ಬಿಡುಗಡೆ",
      microphoneHeading: "ಮೈಕ್ರೋಫೋನ್ ಸಿದ್ಧ",
      microphoneBody: "ಬ್ರೌಸರ್ ನೇರವಾಗಿ ಧ್ವನಿ ದಾಖಲಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.",
      microphoneButtonLabel: "ಮಾತನಾಡಿ",
      ledgerHeading: "ನಿಖರ ಲೆಕ್ಕಪತ್ರ",
      ledgerBody: "ಪೈಸೆ ಸಹಿತ ಸಂಪೂರ್ಣ ಲೆಕ್ಕ ಸ್ಥಳೀಯ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ.",
      workTabHeading: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್",
      workTabBody: "ನಿಮ್ಮ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳು, ಪೂರ್ಣಗೊಳಿಸಿದ ಸಂಖ್ಯೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
      workDetailHeading: "ಬ್ಯಾಚ್ ವಿವರಗಳು",
      workDetailBody: "ಸ್ವೀಕರಿಸಿದ್ದು, ತಿದ್ದುಪಡಿ ಮತ್ತು ತಿರಸ್ಕರಿಸಿದ ಎಣಿಕೆ ಪ್ರತ್ಯೇಕವಾಗಿರುತ್ತದೆ.",
      earningsTabHeading: "ಗಳಿಕೆ ಮತ್ತು ವೆಚ್ಚಗಳು",
      earningsTabBody: "ನಿವ್ವಳ ಗಳಿಕೆ, ವೆಚ್ಚ ಮತ್ತು ಬಾಕಿ ಹಣ ಇಲ್ಲಿರುತ್ತದೆ.",
      settingsControlsNote: "ಡೇಟಾ ಮರುಹೊಂದಿಸುವಿಕೆ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿದೆ.",
      backToSpeakLabel: "ಮುಖಪುಟಕ್ಕೆ ಮರಳಿ",
    },
    diagnostics: {
      sectionTitle: "ಸಿಸ್ಟಮ್ ಸ್ಥಿತಿ ಮತ್ತು ಸಾಮರ್ಥ್ಯಗಳು",
      sectionSubtitle: "/api/health ಮತ್ತು /api/capabilities ಮಾಹಿತಿ",
      refreshButton: "ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಿ",
      refreshingButton: "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
      loadingLabel: "ಸಿಸ್ಟಮ್ ತಪಾಸಣೆ ನಡೆಯುತ್ತಿದೆ...",
      healthHeading: "ಸರ್ವರ್ ಸ್ಥಿತಿ (/api/health)",
      capabilitiesHeading: "ಸರ್ವರ್ ಸಾಮರ್ಥ್ಯಗಳು (/api/capabilities)",
      labels: {
        status: "ಸರ್ವರ್ ಸ್ಥಿತಿ",
        database: "SQLite ಡೇಟಾಬೇಸ್",
        schemaVersion: "ಸ್ಕೀಮಾ ಆವೃತ್ತಿ",
        demoMode: "ಡೆಮೊ ಮೋಡ್",
        timestampUtc: "ಸರ್ವರ್ ಸಮಯ (UTC)",
        keylessMode: "ಕೀಲೆಸ್ ಮೋಡ್",
        speechProvider: "ಧ್ವನಿ ಒದಗಿಸುವವರು",
        uploadStt: "ಸರ್ವರ್ STT",
        llmParser: "LLM ಪಾರ್ಸರ್",
        uiLocales: "UI ಭಾಷೆಗಳು",
        parserLocales: "ಪಾರ್ಸರ್ ಭಾಷೆಗಳು",
        supportedUnits: "ಬೆಂಬಲಿತ ಘಟಕಗಳು",
        singleDeliveryBoundary: "ವಿತರಣಾ ಮಿತಿ",
        reworkLifecycle: "ಮರುಕೆಲಸ ಚಕ್ರ",
        contractorAck: "ಗುತ್ತಿಗೆದಾರರ ಒಪ್ಪಿಗೆ",
        capabilityNote: "ವಿವರಣೆ",
      },
      values: {
        healthy: "ಉತ್ತಮವಾಗಿದೆ",
        ready: "ಸಿದ್ಧ",
        yes: "ಹೌದು",
        no: "ಇಲ್ಲ",
        enabled: "ಸಕ್ರಿಯ",
        disabled: "ನಿಷ್ಕ್ರಿಯ",
        configured: "ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿದೆ",
        notConfiguredKeyNotSet: "ಕೀ ಅಗತ್ಯವಿಲ್ಲ (ಕೀಲೆಸ್)",
        supported: "ಬೆಂಬಲಿತವಾಗಿದೆ",
        deferred: "ಮುಂದೂಡಲಾಗಿದೆ",
        noneReported: "ಯಾವುದೂ ಇಲ್ಲ",
      },
      errors: {
        title: "ಸ್ಥಿತಿ ತಪಾಸಣೆ ವಿಫಲವಾಗಿದೆ",
        offline: "ಸಂಪರ್ಕವಿಲ್ಲ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        network: "ಸರ್ವರ್ ಸಂಪರ್ಕ ಸಾಧಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.",
        parse: "ಮಾಹಿತಿ ಓದಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.",
        apiFallback: "ಸರ್ವರ್ ದೋಷ ಸಂಭವಿಸಿದೆ.",
        retryButton: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
        codeLabel: "ದೋಷ ಕೋಡ್",
        requestIdLabel: "ವಿನಂತಿ ID",
        retryableHint: "ತಾತ್ಕಾಲಿಕ ಸಮಸ್ಯೆ — ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        nonRetryableHint: "ಸೆಟ್ಟಿಂಗ್ಸ್ ಪರಿಶೀಲಿಸಿ.",
      },
    },
  },

  "ml-IN": {
    brand: {
      name: BRAND_NAME,
      tagline: "ഓരോ പീസിന്റെയും എണ്ണം, ഓരോ രൂപയുടെയും കണക്ക്.",
      shortSubtitle: "തൊഴിലാളിയുടെ സ്വന്തം സംസാരിക്കുന്ന വർക്ക് പാസ്ബുക്ക്",
      workerOwnedBadge: "തൊഴിലാളിയുടെ സ്വന്തം രേഖ",
    },
    skipToMain: "പ്രധാന ഉള്ളടക്കത്തിലേക്ക് പോകുക",
    nav: {
      ariaLabel: "പ്രധാന പാസ്ബുക്ക് നാവിഗേഷൻ",
      tabs: {
        speak: "സംസാരിക്കൂ",
        work: "ജോലി",
        earnings: "വരുമാനം",
        settings: "ക്രമീകരണങ്ങൾ",
      },
      tabHints: {
        speak: "ഹോം, പാസ്ബുക്ക് സംഗ്രഹം",
        work: "വർക്ക് ബാച്ചുകളും പീസ് എണ്ണവും",
        earnings: "സ്ഥിരീകരിച്ച വരുമാനവും ചെലവുകളും",
        settings: "ഭാഷ, സിസ്റ്റം നില, നിയന്ത്രണങ്ങൾ",
      },
      persistentSpeakLabel: "സംസാരിക്കൂ",
    },
    demoBanner: {
      badge: "ഡെമോ മോഡ്",
      title: "ലോക്കൽ ഡെമോ വർക്ക്‌സ്‌പേസ് — യഥാർത്ഥ തൊഴിലാളി വിവരങ്ങളില്ല",
      body: "KaamGawah ലോക്കലായി പ്രവർത്തിക്കുന്നു. പാസ്ബുക്ക് വിവരങ്ങൾ തൊഴിലാളി നൽകിയ രേഖകൾ മാത്രമാണ്, നിയമപരമായ തെളിവല്ല.",
    },
    languageSwitcher: {
      label: "ഭാഷ",
      ariaLabel: "പാസ്ബുക്ക് ഭാഷ തിരഞ്ഞെടുക്കുക",
      provisionalBadge: "",
      unreviewedBadge: "",
      scopeNote: "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം എന്നിവയിൽ ലഭ്യമാണ്.",
    },
    activeBatch: {
      label: "സജീവ ബാച്ച്",
      emptyLabel: "സജീവ വർക്ക് ബാച്ചൊന്നും തിരഞ്ഞെടുത്തിട്ടില്ല",
      emptyHint: "സേവ് ചെയ്ത ബാച്ചുകൾ ഉള്ളപ്പോൾ നിങ്ങളുടെ നിലവിലെ ബാച്ച് വിവരങ്ങൾ ഇവിടെ കാണാം.",
      switchActionLabel: "മാറ്റുക",
      switchUnavailableNote: "വർക്ക് ഓർഡറുകൾ സേവ് ചെയ്ത ശേഷം മാറ്റാം.",
    },
    emptyPassbook: {
      eyebrow: "പാസ്ബുക്ക് · പ്രാരംഭ ഘട്ടം",
      heading: "നിങ്ങളുടെ സ്വന്തം വർക്ക് പാസ്ബുക്ക് തയ്യാറാണ്",
      description: "ഇതുവരെ വർക്ക് ബാച്ചുകളോ പേയ്‌മെന്റുകളോ സേവ് ചെയ്തിട്ടില്ല. വിവരങ്ങൾ സംസാരിച്ചോ ടൈപ്പ് ചെയ്തോ പരിശോധിച്ച് സേവ് ചെയ്യാം.",
      primaryActionLabel: "വർക്ക് പാസ്ബുക്ക് കാണുക",
      secondaryActionLabel: "സിസ്റ്റം, ഭാഷ നില പരിശോധിക്കുക",
      confirmedSummaryTitle: "സ്ഥിരീകരിച്ച പാസ്ബുക്ക് സംഗ്രഹം",
      earnedLabel: "സമ്പാദിച്ചത് (അംഗീകരിച്ച ജോലി)",
      receivedLabel: "ലഭിച്ച തുക",
      outstandingLabel: "ബാക്കി തുക",
      notRecordedValue: "ഇതുവരെ രേഖപ്പെടുത്തിയിട്ടില്ല",
      conditionalNotice: "പ്രതീക്ഷിക്കുന്ന തുകയും പുനർനിർമ്മാണ സാധ്യതയും എപ്പോഴും വേർതിരിച്ചു കാണിക്കും.",
      zeroBalanceNote: "സെർവറിൽ വിവരങ്ങൾ സേവ് ചെയ്യുന്നതുവരെ ബാലൻസ് ശൂന്യമായിരിക്കും.",
    },
    unavailable: {
      phaseBadgePrefix: "റിലീസ്",
      microphoneHeading: "മൈക്രോഫോൺ തയ്യാറാണ്",
      microphoneBody: "ബ്രൗസറിൽ നേരിട്ട് സംസാരിക്കാൻ തയ്യാറാണ്.",
      microphoneButtonLabel: "സംസാരിക്കൂ",
      ledgerHeading: "കൃത്യമായ ലെഡ്ജർ",
      ledgerBody: "പൈസ കൃത്യതയോടെയുള്ള കണക്കുകൾ ലോക്കൽ ഡാറ്റാബേസിൽ സുരക്ഷിതമാണ്.",
      workTabHeading: "വർക്ക് പാസ്ബുക്ക്",
      workTabBody: "നിങ്ങളുടെ വർക്ക് ബാച്ചുകൾ, തീർത്ത എണ്ണം എന്നിവ ഇവിടെ കാണാം.",
      workDetailHeading: "ബാച്ച് വിവരങ്ങൾ",
      workDetailBody: "അംഗീകരിച്ചതും മാറ്റിവെച്ചതും വേർതിരിച്ചു കാണിക്കുന്നു.",
      earningsTabHeading: "വരുമാനവും ചെലവുകളും",
      earningsTabBody: "യഥാർത്ഥ വരുമാനവും ബാക്കി തുകയും ഇവിടെ കാണാം.",
      settingsControlsNote: "ഡാറ്റ പുനഃക്രമീകരിക്കൽ ക്രമീകരണങ്ങളിലുണ്ട്.",
      backToSpeakLabel: "ഹോമിലേക്ക് മടങ്ങുക",
    },
    diagnostics: {
      sectionTitle: "സിസ്റ്റം നിലയും ശേഷികളും",
      sectionSubtitle: "/api/health, /api/capabilities വിവരങ്ങൾ",
      refreshButton: "വിവരം പുതുക്കുക",
      refreshingButton: "പരിശോധിക്കുന്നു...",
      loadingLabel: "സിസ്റ്റം പരിശോധിക്കുന്നു...",
      healthHeading: "സെർവർ നില (/api/health)",
      capabilitiesHeading: "സെർവർ ശേഷികൾ (/api/capabilities)",
      labels: {
        status: "സെർവർ നില",
        database: "SQLite ഡാറ്റാബേസ്",
        schemaVersion: "സ്കീമ പതിപ്പ്",
        demoMode: "ഡെമോ മോഡ്",
        timestampUtc: "സെർവർ സമയം (UTC)",
        keylessMode: "കീലെസ് മോഡ്",
        speechProvider: "വോയ്‌സ് പ്രൊവൈഡർ",
        uploadStt: "സെർവർ STT",
        llmParser: "LLM പാർസർ",
        uiLocales: "UI ഭാഷകൾ",
        parserLocales: "പാർസർ ഭാഷകൾ",
        supportedUnits: "പിന്തുണയ്ക്കുന്ന യൂണിറ്റുകൾ",
        singleDeliveryBoundary: "ഡെലിവറി പരിധി",
        reworkLifecycle: "റീവർക്ക് സൈക്കിൾ",
        contractorAck: "കരാറുകാരന്റെ അംഗീകാരം",
        capabilityNote: "കുറിപ്പ്",
      },
      values: {
        healthy: "നന്നായി പ്രവർത്തിക്കുന്നു",
        ready: "തയ്യാർ",
        yes: "അതെ",
        no: "അല്ല",
        enabled: "പ്രവർത്തനക്ഷമമാണ്",
        disabled: "പ്രവർത്തനരഹിതമാണ്",
        configured: "കോൺഫിഗർ ചെയ്തു",
        notConfiguredKeyNotSet: "കീ ആവശ്യമില്ല (കീലെസ്)",
        supported: "പിന്തുണയ്ക്കുന്നു",
        deferred: "മാറ്റിവെച്ചു",
        noneReported: "ഒന്നുമില്ല",
      },
      errors: {
        title: "നില പരിശോധന പരാജയപ്പെട്ടു",
        offline: "ഇന്റർനെറ്റ് ഇല്ല. ദയവായി പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.",
        network: "സെർവറുമായി ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല.",
        parse: "വിവരങ്ങൾ വായിക്കാൻ സാധിച്ചില്ല.",
        apiFallback: "സെർവറിൽ തകരാറുണ്ടായി.",
        retryButton: "വീണ്ടും ശ്രമിക്കുക",
        codeLabel: "പിശക് കോഡ്",
        requestIdLabel: "റിക്വസ്റ്റ് ID",
        retryableHint: "താൽക്കാലിക പ്രശ്നം — വീണ്ടും ശ്രമിക്കാവുന്നതാണ്.",
        nonRetryableHint: "ക്രമീകരണങ്ങൾ പരിശോധിക്കുക.",
      },
    },
  },
};

/** Type guard verifying whether a string is a supported M1 shell locale. */
export function isSupportedLocale(value: string): value is SupportedLocale {
  return (
    value === "en-IN" ||
    value === "hi-IN" ||
    value === "ta-IN" ||
    value === "te-IN" ||
    value === "kn-IN" ||
    value === "ml-IN"
  );
}

/** Returns the localized M1 dictionary for the selected locale. */
export function getStrings(locale: SupportedLocale): AppStrings {
  return STRINGS[locale];
}

/** Returns the BCP-47 language tag for `lang` attributes on localized containers. */
export function getDocumentLang(locale: SupportedLocale): string {
  return locale;
}
