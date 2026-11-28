import type { PrimaryTab } from "../app/router";

/** Locales implemented in the M1 shell UI dictionary. */
export type SupportedLocale = "en-IN" | "hi-IN" | "ta-IN";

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
] as const;

/** Per-locale readiness disclosures tracking UI translation independently from STT/TTS. */
export const LOCALE_METADATA: Record<SupportedLocale, LocaleMetadata> = {
  "en-IN": {
    code: "en-IN",
    nativeLabel: "English (India)",
    englishLabel: "English (India)",
    status: "fallback_baseline",
    provisional: false,
    reviewed: true,
    statusTag: "Fallback baseline",
    disclosureNote:
      "Baseline UI copy ready. Live voice recognition and speech playback arrive in Phase 4.",
  },
  "hi-IN": {
    code: "hi-IN",
    nativeLabel: "हिन्दी / Hinglish",
    englishLabel: "Hindi / Hinglish",
    status: "primary_unreviewed",
    provisional: false,
    reviewed: false,
    statusTag: "Unreviewed draft",
    disclosureNote:
      "UI copy is an unreviewed draft pending consenting Hindi/Hinglish speaker verification.",
  },
  "ta-IN": {
    code: "ta-IN",
    nativeLabel: "தமிழ் (Provisional)",
    englishLabel: "Tamil (Provisional)",
    status: "provisional_unreviewed",
    provisional: true,
    reviewed: false,
    statusTag: "Provisional · Unreviewed",
    disclosureNote:
      "Provisional 2nd locale — unreviewed pending consenting Tamil speaker verification (kn-IN swap option retained prior to Phase 3/4).",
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
      persistentSpeakLabel: "Speak (Phase 4)",
    },
    demoBanner: {
      badge: "Synthetic Demo Mode",
      title: "Local synthetic demo workspace — zero real worker records",
      body: "KaamGawah runs locally without API keys, AI logins, or employer accounts. Passbook notes reflect worker-reported records (\"according to your records\"), not legal proof or payroll.",
    },
    languageSwitcher: {
      label: "Language",
      ariaLabel: "Choose passbook display language",
      provisionalBadge: "Provisional",
      unreviewedBadge: "Unreviewed",
      scopeNote:
        "3 UI shell languages are active here (English, Hindi/Hinglish, and provisional Tamil). No 6-language claim is active; Telugu and Marathi remain deferred, and browser speech support is checked separately at runtime.",
    },
    activeBatch: {
      label: "Active batch",
      emptyLabel: "No active work batch selected yet",
      emptyHint:
        "Once Phase 2–3 ledger persistence is connected, your current batch (pairs, rate, and due date) will stay visible here.",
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
        "Live browser speech recognition (SpeechRecognition) and spoken read-back (TTS) will be added in Phase 4. This Foundation release never simulates live mic capture or canned transcripts.",
      microphoneButtonLabel: "Microphone unavailable in M1",
      ledgerHeading: "Deterministic piecework ledger coming next",
      ledgerBody:
        "Authoritative SQLite event storage, atomic progress + expense bundles, 4-way piece reconciliation, and exact integer-paise math arrive in Phases 2–3.",
      workTabHeading: "Work Passbook — Coming in Phases 2–3",
      workTabBody:
        "This route (/work) will list your piecework batches with progress, rate, due date, and quick switching once the server ledger endpoints are connected.",
      workDetailHeading: "Batch Detail & 4-Way Reconciliation",
      workDetailBody:
        "Batch inspection (/work/:id) will display accepted, rework, rejected, and unaccounted counts alongside confirmed vs. conditional totals in Phase 3.",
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
      persistentSpeakLabel: "बोलें (Phase 4)",
    },
    demoBanner: {
      badge: "सिंथेटिक डेमो मोड",
      title: "स्थानीय सिंथेटिक डेमो पासबुक — कोई असली कारीगर डेटा नहीं",
      body: "KaamGawah बिना किसी API की, AI लॉगिन या मालिक के खाते के चलता है। यह सिर्फ 'आपके रिकॉर्ड के अनुसार' निजी हिसाब रखता है — कोई कानूनी प्रमाण या पेरोल नहीं।",
    },
    languageSwitcher: {
      label: "भाषा",
      ariaLabel: "पासबुक दिखाने की भाषा चुनें",
      provisionalBadge: "अस्थायी",
      unreviewedBadge: "स्पीकर जांच बाकी",
      scopeNote:
        "अभी केवल 3 UI भाषाएँ उपलब्ध हैं: English, हिन्दी / Hinglish, और अस्थायी तमिल। 6-भाषा का कोई दावा नहीं है; तेलुगु और मराठी अभी स्थगित हैं, और ब्राउज़र आवाज़ सहायता की जांच अलग से होगी।",
    },
    activeBatch: {
      label: "सक्रिय बैच",
      emptyLabel: "अभी कोई सक्रिय काम बैच चुना नहीं गया है",
      emptyHint:
        "Phase 2–3 में काम का बहीखाता जुड़ने के बाद आपका चालू बैच (जोड़ी, रेट और तारीख) यहाँ दिखेगा।",
      switchActionLabel: "बदलें",
      switchUnavailableNote: "Phase 2–3 में काम बैच बनने के बाद बैच बदलना शुरू होगा।",
    },
    emptyPassbook: {
      eyebrow: "फाउंडेशन पासबुक · खाली स्थिति",
      heading: "आपकी निजी काम पासबुक तैयार है",
      description:
        "अभी कोई काम बैच, डिलीवरी या भुगतान दर्ज नहीं है। Phase 2–3 में बहीखाता जुड़ने पर आप हर एंट्री को जांचकर और पुष्टि करके ही सेव कर पाएँगे।",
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
        "असली ब्राउज़र वॉइस पहचान (SpeechRecognition) और बोलकर पढ़ना (TTS) Phase 4 में जुड़ेंगे। इस M1 रिलीज़ में कोई नकली माइक पहचान नहीं दिखाई जाती।",
      microphoneButtonLabel: "M1 में माइक उपलब्ध नहीं",
      ledgerHeading: "सटीक पीस-रेट बहीखाता अगले चरण में",
      ledgerBody:
        "SQLite लेजर, काम + धागा खर्च एक साथ सेव करने, 4-तरफ़ा पीस मिलान और पैसे-आधारित सटीक गणित Phase 2–3 में जुड़ेंगे।",
      workTabHeading: "काम पासबुक — Phase 2–3 में उपलब्ध",
      workTabBody:
        "सर्वर लेजर जुड़ने के बाद इस पेज (/work) पर आपके सभी काम बैच, प्रगति, रेट और सक्रिय बैच बदलने के विकल्प दिखेंगे।",
      workDetailHeading: "बैच विवरण और 4-तरफ़ा पीस मिलान",
      workDetailBody:
        "Phase 3 में /work/:id पर स्वीकृत, सुधार, अस्वीकृत और हिसाब-बाकी पीस की बड़ी गिनती व पक्का/संभावित हिसाब दिखेगा।",
      earningsTabHeading: "कमाई और खर्च — Phase 2–3 में उपलब्ध",
      earningsTabBody:
        "यहाँ स्वीकृत कमाई, मिला पैसा और बाकी रकम को धागे-सुई के खर्च, शुद्ध नकद और संभावित रकम से अलग दिखाया जाएगा।",
      settingsControlsNote:
        "रिकॉर्ड मिटाना, डेमो रीसेट, ऑफ़लाइन ऑडियो कतार और म्यूट कंट्रोल Phase 2–5 में जुड़ेंगे।",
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
      persistentSpeakLabel: "பேசுக (Phase 4)",
    },
    demoBanner: {
      badge: "மாதிரிச் சோதனை முறை · தற்காலிக தமிழ்",
      title: "உள்ளூர் மாதிரி பாஸ்புக் — உண்மையான தொழிலாளர் தரவு இல்லை",
      body: "KaamGawah எந்த API சாவியும், AI உள்நுழைவும் அல்லது முதலாளி கணக்கும் இன்றி இயங்குகிறது. இவை 'உங்கள் பதிவுகளின்படி' காட்டப்படும் குறிப்புகள் மட்டுமே; சட்டச் சான்று அல்ல. (தமிழ் மொழிபெயர்ப்பு சரிபார்ப்பு நிலுவையில் உள்ளது.)",
    },
    languageSwitcher: {
      label: "மொழி",
      ariaLabel: "பாஸ்புக் காட்சி மொழியைத் தேர்ந்தெடுக்கவும்",
      provisionalBadge: "தற்காலிகம்",
      unreviewedBadge: "சரிபார்க்கப்படாதது",
      scopeNote:
        "இங்கு 3 UI மொழிகள் மட்டுமே உள்ளன: English, हिन्दी / Hinglish, மற்றும் தற்காலிக தமிழ் (பேச்சாளர் சரிபார்ப்பு நிலுவையில்). 6-மொழி ஆதரவு முத்திரை இல்லை; தெலுங்கு மற்றும் மராத்தி ஒத்திவைக்கப்பட்டுள்ளன.",
    },
    activeBatch: {
      label: "செயலில் உள்ள வேலை",
      emptyLabel: "செயலில் உள்ள வேலைத் தொகுப்பு எதுவும் தேர்ந்தெடுக்கப்படவில்லை",
      emptyHint:
        "Phase 2–3 வேலைப் பதிவேடு இணைக்கப்பட்ட பிறகு உங்கள் நடப்பு தொகுப்பு (எண்ணிக்கை, வீதம், தேதி) இங்கே தெரியும்.",
      switchActionLabel: "மாற்று",
      switchUnavailableNote:
        "Phase 2–3-இல் வேலைத் தொகுப்புகள் இணைக்கப்பட்ட பிறகு மாற்றலாம்.",
    },
    emptyPassbook: {
      eyebrow: "அடிப்படைப் பாஸ்புக் (M1) · காலி நிலை",
      heading: "உங்கள் தனிப்பட்ட வேலைப் பாஸ்புக் தயாராக உள்ளது",
      description:
        "இதுவரை எந்த வேலைத் தொகுப்போ பணவரவோ சேமிக்கப்படவில்லை. Phase 2–3-இல் பதிவேடு திறந்த பிறகு ஒவ்வொரு பதிவையும் சரிபார்த்து உறுதிசெய்த பின்னரே சேமிக்க முடியும்.",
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
        "நேரடி உலாவி பேச்சு அறிதல் (SpeechRecognition) மற்றும் குரல் வாசிப்பு (TTS) Phase 4-இல் சேர்க்கப்படும். இந்த M1 பதிப்பில் போலி மைக் பதிவு இயக்கப்படாது.",
      microphoneButtonLabel: "M1-இல் மைக்ரோஃபோன் இல்லை",
      ledgerHeading: "துல்லியமான கணக்குப் பதிவேடு அடுத்து வருகிறது",
      ledgerBody:
        "SQLite நிகழ்வுப் பதிவேடு, வேலை + நூல் செலவு இணைப்பு, 4-வகை எண்ணிக்கை சரிபார்ப்பு மற்றும் பைசா துல்லியக் கணக்கு Phase 2–3-இல் இணைக்கப்படும்.",
      workTabHeading: "வேலைப் பாஸ்புக் — Phase 2–3-இல் வருகிறது",
      workTabBody:
        "பதிவேடு இணைக்கப்பட்ட பிறகு (/work) உங்கள் வேலைத் தொகுப்புகள், முன்னேற்றம், வீதம் மற்றும் தேதிகளை இங்கே பார்க்கலாம்.",
      workDetailHeading: "தொகுப்பு விவரம் மற்றும் 4-வகை சரிபார்ப்பு",
      workDetailBody:
        "Phase 3-இல் /work/:id பக்கத்தில் ஏற்கப்பட்டவை, திருத்தம், நிராகரிக்கப்பட்டவை மற்றும் கணக்கில் சேராதவை தனித்தனியாகக் காட்டப்படும்.",
      earningsTabHeading: "வருமானம் மற்றும் செலவுகள் — Phase 2–3-இல் வருகிறது",
      earningsTabBody:
        "உறுதியான வருமானம், பெற்ற பணம், நிலுவை ஆகியவை நூல் செலவு மற்றும் நிபந்தனை மதிப்புகளிலிருந்து தனித்து இங்கு காட்டப்படும்.",
      settingsControlsNote:
        "பதிவு நீக்கம், மாதிரித் தரவு மீட்டமைப்பு, ஆஃப்லைன் ஒலி வரிசை மற்றும் ஒலி முடக்கக் கட்டுப்பாடுகள் Phase 2–5-இல் சேர்க்கப்படும்.",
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
};

/** Type guard verifying whether a string is a supported M1 shell locale. */
export function isSupportedLocale(value: string): value is SupportedLocale {
  return value === "en-IN" || value === "hi-IN" || value === "ta-IN";
}

/** Returns the localized M1 dictionary for the selected locale. */
export function getStrings(locale: SupportedLocale): AppStrings {
  return STRINGS[locale];
}

/** Returns the BCP-47 language tag for `lang` attributes on localized containers. */
export function getDocumentLang(locale: SupportedLocale): string {
  return locale;
}
