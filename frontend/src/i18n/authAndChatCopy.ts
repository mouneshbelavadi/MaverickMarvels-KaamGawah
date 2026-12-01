import type { SupportedLocale } from "./strings";

export interface AuthAndChatCopy {
  login: {
    heading: string;
    subtitle: string;
    hearInstructionsBtn: string;
    stopInstructionsBtn: string;
    spokenInstructions: string;
    savedProfilesHeading: string;
    tapYourNameHint: string;
    tabRegister: string;
    tabSignIn: string;
    nameLabel: string;
    namePlaceholder: string;
    speakNameBtn: string;
    listeningNameBtn: string;
    phoneLabel: string;
    phonePlaceholder: string;
    pinLabel: string;
    pinPlaceholder: string;
    pinRequiredPrompt: string;
    preferencesToggleLabel: string;
    usualWorkLabel: string;
    usualRateLabel: string;
    usualRatePlaceholder: string;
    usualContractorLabel: string;
    usualContractorPlaceholder: string;
    submitRegisterBtn: string;
    submitSignInBtn: string;
    exploreSampleBtn: string;
    sampleCreatingLabel: string;
    switchAccountLabel: string;
    voiceNameErrorFallback: string;
  };
  chat: {
    helperHeading: string;
    helperSubtitle: string;
    hearAppHelpBtn: string;
    spokenAppHelp: string;
    youLabel: string;
    helperLabel: string;
    voiceHintChipsHeading: string;
    voiceHints: readonly string[];
    askPlaceholder: string;
    quickConfirmLabel: string;
    quickChangeLabel: string;
    quickCancelLabel: string;
  };
  simpleSettings: {
    profileHeading: string;
    signedInAsLabel: string;
    phoneFieldLabel: string;
    preferencesHeading: string;
    preferencesHint: string;
    savePreferencesBtn: string;
    savingPreferencesBtn: string;
    savedPreferencesMsg: string;
    signOutBtn: string;
    logoutShortBtn: string;
    switchAccountBtn: string;
    helpHeading: string;
    dataHeading: string;
    dataHint: string;
    clearAllBtn: string;
    clearAllConfirm: string;
    loadSampleBtn: string;
  };
  profileModal: {
    avatarButtonAriaLabel: string;
    modalTitle: string;
    completeProfileHeading: string;
    completeProfileSubtitle: string;
    nameRequiredError: string;
    rateInvalidError: string;
    saveProfileBtn: string;
    savingProfileBtn: string;
    savedProfileMsg: string;
    openFullSettingsBtn: string;
    defaultWorkerName: string;
  };
  notifications: {
    bellAriaLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    overdueAlertTitle: string;
    dueTodayAlertTitle: string;
    flagAlertPrefix: string;
    openBatchAction: string;
    emptyTitle: string;
    emptyBody: string;
  };
}

export const AUTH_CHAT_COPY: Record<SupportedLocale, AuthAndChatCopy> = {
  "en-IN": {
    login: {
      heading: "Welcome to your Bolti Passbook",
      subtitle: "Choose your language, tell us your name, and start keeping track by voice.",
      hearInstructionsBtn: "Tap to Hear Instructions",
      stopInstructionsBtn: "Stop Voice",
      spokenInstructions:
        "Welcome to KaamGawah. First, tap your language at the top. Next, say your name using the mic button or type it below. If you want, pick your usual work and rate so the app remembers it next time. Then tap Start Passbook.",
      savedProfilesHeading: "Tap your name to open",
      tapYourNameHint: "Quick sign in",
      tabRegister: "New Account",
      tabSignIn: "Sign In",
      nameLabel: "Your Name",
      namePlaceholder: "e.g. Lakshmi",
      speakNameBtn: "Speak Name",
      listeningNameBtn: "Listening...",
      phoneLabel: "Phone Number (Optional)",
      phonePlaceholder: "10-digit mobile number",
      pinLabel: "4-Digit PIN (Optional)",
      pinPlaceholder: "4 digits",
      pinRequiredPrompt: "Enter your PIN to open your passbook",
      preferencesToggleLabel: "Set my usual work & rate (Optional — saves time later)",
      usualWorkLabel: "What work do you usually do?",
      usualRateLabel: "Usual rate per piece / pair (₹)",
      usualRatePlaceholder: "Example: 18",
      usualContractorLabel: "Usual contractor name (Optional)",
      usualContractorPlaceholder: "Example: Ramesh",
      submitRegisterBtn: "Start My Passbook",
      submitSignInBtn: "Sign In",
      exploreSampleBtn: "Try Sample Account (Lakshmi)",
      sampleCreatingLabel: "Opening sample...",
      switchAccountLabel: "Other person",
      voiceNameErrorFallback: "Could not hear clearly. Please tap the box and type your name.",
    },
    chat: {
      helperHeading: "Your Voice Assistant",
      helperSubtitle: "Speak naturally to record work, add money, or move to another page.",
      hearAppHelpBtn: "Hear What I Can Do",
      spokenAppHelp:
        "Tap the large Speak button and tell me anything. For example: I finished 35 pairs, Show my earnings, or Open my work. You can always review before saving.",
      youLabel: "You",
      helperLabel: "Passbook Helper",
      voiceHintChipsHeading: "Tap or say an example",
      voiceHints: [
        "New order 100 pairs",
        "Finished 35 pairs today",
        "Show my earnings",
        "Open my work",
      ],
      askPlaceholder: "Speak or type here... (e.g. '100 pairs stitching' or 'Open earnings')",
      quickConfirmLabel: "Yes, confirm",
      quickChangeLabel: "Change",
      quickCancelLabel: "Cancel",
    },
    simpleSettings: {
      profileHeading: "Your Profile & Preferences",
      signedInAsLabel: "Signed in as",
      phoneFieldLabel: "Phone",
      preferencesHeading: "Saved Work Defaults",
      preferencesHint:
        "When you speak a short request, the helper will pre-fill these and ask you to confirm.",
      savePreferencesBtn: "Save Preferences",
      savingPreferencesBtn: "Saving...",
      savedPreferencesMsg: "Preferences saved!",
      signOutBtn: "Sign Out / Switch Person",
      logoutShortBtn: "Log Out",
      switchAccountBtn: "Switch Account",
      helpHeading: "Voice Help",
      dataHeading: "Sample & Test Data",
      dataHint: "Load example data to try the app, or clear all records to start fresh.",
      clearAllBtn: "Clear All My Data",
      clearAllConfirm: "Clear all orders, payments, and local cache to start completely fresh?",
      loadSampleBtn: "Load Sample Data",
    },
    profileModal: {
      avatarButtonAriaLabel: "Open profile, language, and account menu",
      modalTitle: "Profile & Language",
      completeProfileHeading: "Complete Your Profile",
      completeProfileSubtitle:
        "Add your details and usual rate so voice entries fill in faster.",
      nameRequiredError: "Please enter your name.",
      rateInvalidError: "Please enter a rate greater than 0 (e.g. 18).",
      saveProfileBtn: "Save Profile",
      savingProfileBtn: "Saving...",
      savedProfileMsg: "Profile updated!",
      openFullSettingsBtn: "Open Full Settings",
      defaultWorkerName: "Worker",
    },
    notifications: {
      bellAriaLabel: "Open notifications and alerts",
      modalTitle: "Notifications & Alerts",
      modalSubtitle: "Due dates, overdue payments, and batch alerts from your passbook.",
      overdueAlertTitle: "Past due date",
      dueTodayAlertTitle: "Due today",
      flagAlertPrefix: "Batch alert",
      openBatchAction: "Open batch",
      emptyTitle: "No alerts right now",
      emptyBody:
        "When a batch is due today, past its due date, or needs your attention, it will appear here.",
    },
  },

  "hi-IN": {
    login: {
      heading: "आपकी बोलती पासबुक में स्वागत है",
      subtitle: "अपनी भाषा चुनें, अपना नाम बोलें या लिखें, और आवाज़ से हिसाब शुरू करें।",
      hearInstructionsBtn: "निर्देश सुनने के लिए दबाएँ",
      stopInstructionsBtn: "आवाज़ रोकें",
      spokenInstructions:
        "कामगवाह में आपका स्वागत है। ऊपर अपनी भाषा चुनें। फिर माइक बटन दबाकर अपना नाम बोलें या नीचे लिखें। आप चाहें तो अपना आम काम और रेट भी चुन सकते हैं। फिर पासबुक शुरू करें दबाएँ।",
      savedProfilesHeading: "खोलने के लिए अपना नाम चुनें",
      tapYourNameHint: "एक टैप में लॉगिन",
      tabRegister: "नया खाता",
      tabSignIn: "लॉगिन करें",
      nameLabel: "आपका नाम",
      namePlaceholder: "नाम बोलें या लिखें (जैसे: लक्ष्मी)",
      speakNameBtn: "नाम बोलें",
      listeningNameBtn: "सुन रहे हैं...",
      phoneLabel: "फ़ोन नंबर (ज़रूरी नहीं)",
      phonePlaceholder: "10 अंकों का नंबर",
      pinLabel: "4 अंकों का पिन (ज़रूरी नहीं)",
      pinPlaceholder: "4 अंक",
      pinRequiredPrompt: "खोलने के लिए अपना पिन डालें",
      preferencesToggleLabel: "मेरा आम काम और रेट सेव करें (वैकल्पिक)",
      usualWorkLabel: "आप आमतौर पर कौन-सा काम करती हैं?",
      usualRateLabel: "आम रेट प्रति पीस / जोड़ी (₹)",
      usualRatePlaceholder: "जैसे: 18",
      usualContractorLabel: "ठेकेदार का नाम (वैकल्पिक)",
      usualContractorPlaceholder: "जैसे: रमेश",
      submitRegisterBtn: "मेरी पासबुक शुरू करें",
      submitSignInBtn: "लॉगिन करें",
      exploreSampleBtn: "सैंपल खाता देखें (लक्ष्मी)",
      sampleCreatingLabel: "सैंपल खुल रहा है...",
      switchAccountLabel: "दूसरा व्यक्ति",
      voiceNameErrorFallback: "साफ़ सुनाई नहीं दिया। कृपया नाम लिखें।",
    },
    chat: {
      helperHeading: "आपका बोलता सहायक",
      helperSubtitle: "काम लिखवाने, पैसे जोड़ने या किसी भी पेज पर जाने के लिए बस बोलें।",
      hearAppHelpBtn: "कैसे इस्तेमाल करें सुनें",
      spokenAppHelp:
        "बड़ा बोलें (Speak) बटन दबाएँ और बोलें — जैसे: आज 35 जोड़ी पूरे हुए, मेरी कमाई दिखाओ, या काम का पेज खोलो। सेव करने से पहले मैं आपसे हमेशा पूछूँगा।",
      youLabel: "आप",
      helperLabel: "सहायक",
      voiceHintChipsHeading: "बोलें या नीचे दबाएँ",
      voiceHints: [
        "100 जोड़ी सिलाई नया ऑर्डर",
        "आज 35 जोड़ी पूरे हुए",
        "मेरी कमाई दिखाओ",
        "काम का पेज खोलो",
      ],
      askPlaceholder: "बोलें या लिखें... (जैसे: '100 जोड़ी' या 'मेरी कमाई दिखाओ')",
      quickConfirmLabel: "हाँ, पक्का करें",
      quickChangeLabel: "बदलें",
      quickCancelLabel: "रद्द करें",
    },
    simpleSettings: {
      profileHeading: "आपकी प्रोफ़ाइल और पसंद",
      signedInAsLabel: "लॉगिन नाम",
      phoneFieldLabel: "फ़ोन",
      preferencesHeading: "सेव किया हुआ आम काम और रेट",
      preferencesHint: "जब आप छोटा वाक्य बोलेंगी, तो सहायक यह जानकारी अपने-आप भरकर आपसे पक्का पूछेगा।",
      savePreferencesBtn: "पसंद सेव करें",
      savingPreferencesBtn: "सेव हो रहा है...",
      savedPreferencesMsg: "पसंद सेव हो गई!",
      signOutBtn: "लॉग आउट / व्यक्ति बदलें",
      logoutShortBtn: "लॉग आउट",
      switchAccountBtn: "खाता बदलें",
      helpHeading: "बोलती मदद",
      dataHeading: "सैंपल और डेटा रीसेट",
      dataHint: "अभ्यास के लिए सैंपल लोड करें या नया शुरू करने के लिए सब साफ़ करें।",
      clearAllBtn: "सारा डेटा साफ़ करें",
      clearAllConfirm: "क्या आप सभी बैच, भुगतान और कैश साफ़ करके बिल्कुल नए सिरे से शुरू करना चाहती हैं?",
      loadSampleBtn: "सैंपल डेटा लोड करें",
    },
    profileModal: {
      avatarButtonAriaLabel: "प्रोफ़ाइल, भाषा और खाता मेनू खोलें",
      modalTitle: "प्रोफ़ाइल और भाषा",
      completeProfileHeading: "अपनी प्रोफ़ाइल पूरी करें",
      completeProfileSubtitle:
        "अपना नाम, फ़ोन और आम रेट सेव करें ताकि बोलकर एंट्री जल्दी भरे।",
      nameRequiredError: "कृपया अपना नाम लिखें।",
      rateInvalidError: "कृपया 0 से ज़्यादा सही रेट लिखें (जैसे: 18)।",
      saveProfileBtn: "प्रोफ़ाइल सेव करें",
      savingProfileBtn: "सेव हो रहा है...",
      savedProfileMsg: "प्रोफ़ाइल अपडेट हो गई!",
      openFullSettingsBtn: "पूरी सेटिंग्स खोलें",
      defaultWorkerName: "कारीगर",
    },
    notifications: {
      bellAriaLabel: "सूचनाएँ और अलर्ट खोलें",
      modalTitle: "सूचनाएँ और अलर्ट",
      modalSubtitle: "आपकी पासबुक से तय तारीखें, बकाया भुगतान और बैच से जुड़े अलर्ट।",
      overdueAlertTitle: "तय तारीख निकल चुकी है",
      dueTodayAlertTitle: "आज तय तारीख है",
      flagAlertPrefix: "बैच अलर्ट",
      openBatchAction: "बैच खोलें",
      emptyTitle: "अभी कोई अलर्ट नहीं है",
      emptyBody:
        "जब किसी बैच की तय तारीख आज होगी, तारीख निकल जाएगी, या उस पर ध्यान देने की ज़रूरत होगी, तो वह यहाँ दिखेगा।",
    },
  },

  "ta-IN": {
    login: {
      heading: "உங்கள் பேசும் பாஸ்புக்கிற்கு நல்வரவு",
      subtitle: "மொழியைத் தேர்ந்தெடுத்து, உங்கள் பெயரைச் சொல்லித் தொடங்குங்கள்.",
      hearInstructionsBtn: "வழிகாட்டியைக் கேளுங்கள்",
      stopInstructionsBtn: "நிறுத்து",
      spokenInstructions:
        "காம்கவா பாஸ்புக்கிற்கு வரவேற்கிறோம். மேலே உங்கள் மொழியைத் தட்டவும். அடுத்து மைக் பொத்தானை அழுத்தி உங்கள் பெயரைச் சொல்லவும் அல்லது எழுதவும். பின்னர் தொடங்குங்கள் பொத்தானை அழுத்தவும்.",
      savedProfilesHeading: "திறக்க உங்கள் பெயரைத் தட்டவும்",
      tapYourNameHint: "விரைவு உள்நுழைவு",
      tabRegister: "புதிய கணக்கு",
      tabSignIn: "உள்நுழைய",
      nameLabel: "உங்கள் பெயர்",
      namePlaceholder: "பெயரைச் சொல்லவும் அல்லது எழுதவும் (எ.கா: லட்சுமி)",
      speakNameBtn: "பெயரைப் பேசு",
      listeningNameBtn: "கேட்கிறது...",
      phoneLabel: "தொலைபேசி எண் (விருப்பம்)",
      phonePlaceholder: "10 இலக்க எண்",
      pinLabel: "4-இலக்க பின் (விருப்பம்)",
      pinPlaceholder: "4 எண்கள்",
      pinRequiredPrompt: "உள்நுழைய உங்கள் பின் எண்ணை உள்ளிடவும்",
      preferencesToggleLabel: "என் வழக்கமான வேலை & விலையைச் சேமி (விருப்பம்)",
      usualWorkLabel: "நீங்கள் வழக்கமாகச் செய்யும் வேலை?",
      usualRateLabel: "வழக்கமான விலை (₹)",
      usualRatePlaceholder: "எ.கா: 18",
      usualContractorLabel: "ஒப்பந்ததாரர் பெயர் (விருப்பம்)",
      usualContractorPlaceholder: "எ.கா: ரமேஷ்",
      submitRegisterBtn: "பாஸ்புக்கைத் தொடங்கு",
      submitSignInBtn: "உள்நுழையவும்",
      exploreSampleBtn: "மாதிரி கணக்கைப் பார் (லட்சுமி)",
      sampleCreatingLabel: "திறக்கிறது...",
      switchAccountLabel: "வேறு நபர்",
      voiceNameErrorFallback: "தெளிவாகக் கேட்கவில்லை. பெயரை எழுதவும்.",
    },
    chat: {
      helperHeading: "உங்கள் குரல் உதவியாளர்",
      helperSubtitle: "வேலை, பணம் அல்லது வேறு பக்கத்திற்குச் செல்ல இயல்பாகப் பேசுங்கள்.",
      hearAppHelpBtn: "எப்படிப் பயன்படுத்துவது கேள்",
      spokenAppHelp:
        "பெரிய பேசு பொத்தானை அழுத்திப் பேசுங்கள் — உதாரணம்: 35 ஜோடி முடிந்தது, வருமானம் காட்டு, அல்லது வேலைப் பக்கம் திற.",
      youLabel: "நீங்கள்",
      helperLabel: "உதவியாளர்",
      voiceHintChipsHeading: "தட்டவும் அல்லது பேசவும்",
      voiceHints: [
        "100 ஜோடி தையல்",
        "இன்று 35 ஜோடி முடிந்தது",
        "வருமானம் காட்டு",
        "வேலை பக்கம் திற",
      ],
      askPlaceholder: "பேசவும் அல்லது எழுதவும்...",
      quickConfirmLabel: "ஆம், உறுதி செய்",
      quickChangeLabel: "மாற்று",
      quickCancelLabel: "ரத்து",
    },
    simpleSettings: {
      profileHeading: "உங்கள் சுயவிவரம் & விருப்பம்",
      signedInAsLabel: "பெயர்",
      phoneFieldLabel: "தொலைபேசி",
      preferencesHeading: "சேமித்த வேலை விவரங்கள்",
      preferencesHint: "நீங்கள் சுருக்கமாகப் பேசும்போது உதவியாளர் இதை நிரப்பி உறுதி கேட்கும்.",
      savePreferencesBtn: "விருப்பத்தைச் சேமி",
      savingPreferencesBtn: "சேமிக்கிறது...",
      savedPreferencesMsg: "சேமிக்கப்பட்டது!",
      signOutBtn: "வெளியேறு / நபர் மாற்று",
      logoutShortBtn: "வெளியேறு",
      switchAccountBtn: "கணக்கு மாற்று",
      helpHeading: "குரல் உதவி",
      dataHeading: "மாதிரி & தரவு நீக்கம்",
      dataHint: "மாதிரி தரவை ஏற்றவும் அல்லது அனைத்தையும் அழிக்கவும்.",
      clearAllBtn: "அனைத்து தரவையும் அழி",
      clearAllConfirm: "அனைத்து பதிவுகளையும் அழித்துப் புதிதாகத் தொடங்கவா?",
      loadSampleBtn: "மாதிரி தரவை ஏற்று",
    },
    profileModal: {
      avatarButtonAriaLabel: "சுயவிவரம், மொழி மற்றும் கணக்கு மெனுவைத் திற",
      modalTitle: "சுயவிவரம் & மொழி",
      completeProfileHeading: "உங்கள் சுயவிவரத்தை முழுமையாக்குங்கள்",
      completeProfileSubtitle:
        "குரல் பதிவுகள் விரைவாக நிரப்ப உங்கள் விவரங்களையும் வழக்கமான விலையையும் சேமிக்கவும்.",
      nameRequiredError: "தயவுசெய்து உங்கள் பெயரை உள்ளிடவும்.",
      rateInvalidError: "0-ஐ விட அதிகமான சரியான விலையை உள்ளிடவும் (எ.கா: 18).",
      saveProfileBtn: "சுயவிவரத்தைச் சேமி",
      savingProfileBtn: "சேமிக்கிறது...",
      savedProfileMsg: "சுயவிவரம் புதுப்பிக்கப்பட்டது!",
      openFullSettingsBtn: "முழு அமைப்புகளைத் திற",
      defaultWorkerName: "தொழிலாளி",
    },
    notifications: {
      bellAriaLabel: "அறிவிப்புகள் மற்றும் எச்சரிக்கைகளைத் திற",
      modalTitle: "அறிவிப்புகள் & எச்சரிக்கைகள்",
      modalSubtitle:
        "உங்கள் பாஸ்புக்கில் உள்ள கெடு தேதிகள், நிலுவைப் பணம் மற்றும் தொகுப்பு எச்சரிக்கைகள்.",
      overdueAlertTitle: "கெடு தேதி கடந்துள்ளது",
      dueTodayAlertTitle: "இன்று கெடு தேதி",
      flagAlertPrefix: "தொகுப்பு எச்சரிக்கை",
      openBatchAction: "தொகுப்பைத் திற",
      emptyTitle: "இப்போது எச்சரிக்கைகள் எதுவும் இல்லை",
      emptyBody:
        "இன்று கெடு உள்ள, தேதி கடந்த அல்லது உங்கள் கவனம் தேவையான தொகுப்புகள் இங்கே தோன்றும்.",
    },
  },

  "te-IN": {
    login: {
      heading: "మీ మాట్లాడే పాస్‌బుక్‌కు స్వాగతం",
      subtitle: "మీ భాషను ఎంచుకుని, మీ పేరు చెప్పి లేదా టైప్ చేసి ప్రారంభించండి.",
      hearInstructionsBtn: "సూచనలు వినండి",
      stopInstructionsBtn: "ఆపండి",
      spokenInstructions:
        "కామ్‌గవాకు స్వాగతం. పైన మీ భాషను ఎంచుకోండి. ఆ తర్వాత మైక్ నొక్కి మీ పేరు చెప్పండి లేదా టైప్ చేయండి. చివరగా ప్రారంభించండి నొక్కండి.",
      savedProfilesHeading: "తెరవడానికి మీ పేరును నొక్కండి",
      tapYourNameHint: "సులభమైన లాగిన్",
      tabRegister: "కొత్త ఖాతా",
      tabSignIn: "సైన్ ఇన్",
      nameLabel: "మీ పేరు",
      namePlaceholder: "మీ పేరు చెప్పండి లేదా రాయండి",
      speakNameBtn: "పేరు చెప్పండి",
      listeningNameBtn: "వింటోంది...",
      phoneLabel: "ఫోన్ నంబర్ (ఐచ్ఛికం)",
      phonePlaceholder: "10 అంకెల నంబర్",
      pinLabel: "4-అంకెల పిన్ (ఐచ్ఛికం)",
      pinPlaceholder: "4 అంకెలు",
      pinRequiredPrompt: "మీ పిన్ నంబర్ నమోదు చేయండి",
      preferencesToggleLabel: "సాధారణ పని & రేటు సేవ్ చేయండి (ఐచ్ఛికం)",
      usualWorkLabel: "మీరు సాధారణంగా చేసే పని?",
      usualRateLabel: "సాధారణ రేటు (₹)",
      usualRatePlaceholder: "ఉదా: 18",
      usualContractorLabel: "కాంట్రాక్టర్ పేరు (ఐచ్ఛికం)",
      usualContractorPlaceholder: "ఉదా: రమేష్",
      submitRegisterBtn: "పాస్‌బుక్ ప్రారంభించండి",
      submitSignInBtn: "సైన్ ఇన్",
      exploreSampleBtn: "నమూనా ఖాతా చూడండి (లక్ష్మి)",
      sampleCreatingLabel: "తెరుస్తోంది...",
      switchAccountLabel: "మరొక వ్యక్తి",
      voiceNameErrorFallback: "స్పష్టంగా వినబడలేదు. దయచేసి పేరు టైప్ చేయండి.",
    },
    chat: {
      helperHeading: "మీ వాయిస్ సహాయకుడు",
      helperSubtitle: "పని నమోదు చేయడానికి లేదా పేజీ మారడానికి మాట్లాడండి.",
      hearAppHelpBtn: "సహాయం వినండి",
      spokenAppHelp:
        "మైక్ బటన్ నొక్కి మాట్లాడండి — ఉదాహరణకు: 35 జతలు పూర్తయ్యాయి, సంపాదన చూపించు, లేదా పని పేజీ తెరవండి.",
      youLabel: "మీరు",
      helperLabel: "సహాయకుడు",
      voiceHintChipsHeading: "నొక్కండి లేదా చెప్పండి",
      voiceHints: ["100 జతలు కుట్టు", "ఈరోజు 35 జతలు పూర్తయ్యాయి", "నా సంపాదన చూపించు", "పని చూపించు"],
      askPlaceholder: "మాట్లాడండి లేదా టైప్ చేయండి...",
      quickConfirmLabel: "అవును, నిర్ధారించండి",
      quickChangeLabel: "మార్చండి",
      quickCancelLabel: "రద్దు",
    },
    simpleSettings: {
      profileHeading: "మీ ప్రొఫైల్ & ప్రాధాన్యతలు",
      signedInAsLabel: "పేరు",
      phoneFieldLabel: "ఫోన్",
      preferencesHeading: "సేవ్ చేసిన పని వివరాలు",
      preferencesHint: "మీరు మాట్లాడినప్పుడు సహాయకుడు వీటిని ఆటోమేటిక్‌గా పూరించి నిర్ధారణ అడుగుతుంది.",
      savePreferencesBtn: "సేవ్ చేయండి",
      savingPreferencesBtn: "సేవ్ అవుతోంది...",
      savedPreferencesMsg: "సేవ్ చేయబడింది!",
      signOutBtn: "సైన్ అవుట్ / వ్యక్తి మార్చండి",
      logoutShortBtn: "లాగ్ అవుట్",
      switchAccountBtn: "ఖాతా మార్చండి",
      helpHeading: "వాయిస్ సహాయం",
      dataHeading: "నమూనా & డేటా",
      dataHint: "నమూనా డేటాను లోడ్ చేయండి లేదా డేటాను క్లియర్ చేయండి.",
      clearAllBtn: "అన్ని డేటా క్లియర్ చేయండి",
      clearAllConfirm: "మొదటి నుండి ప్రారంభించడానికి అన్ని రికార్డులను తొలగించాలా?",
      loadSampleBtn: "నమూనా డేటా లోడ్ చేయండి",
    },
    profileModal: {
      avatarButtonAriaLabel: "ప్రొఫైల్, భాష మరియు ఖాతా మెను తెరవండి",
      modalTitle: "ప్రొఫైల్ & భాష",
      completeProfileHeading: "మీ ప్రొఫైల్ పూర్తి చేయండి",
      completeProfileSubtitle:
        "వాయిస్ ఎంట్రీలు వేగంగా నిండడానికి మీ వివరాలు మరియు సాధారణ రేటును సేవ్ చేయండి.",
      nameRequiredError: "దయచేసి మీ పేరు నమోదు చేయండి.",
      rateInvalidError: "దయచేసి 0 కంటే ఎక్కువ సరైన రేటు నమోదు చేయండి (ఉదా: 18).",
      saveProfileBtn: "ప్రొఫైల్ సేవ్ చేయండి",
      savingProfileBtn: "సేవ్ అవుతోంది...",
      savedProfileMsg: "ప్రొఫైల్ అప్‌డేట్ చేయబడింది!",
      openFullSettingsBtn: "పూర్తి సెట్టింగ్స్ తెరవండి",
      defaultWorkerName: "కార్మికుడు",
    },
    notifications: {
      bellAriaLabel: "నోటిఫికేషన్‌లు మరియు అలర్ట్‌లను తెరవండి",
      modalTitle: "నోటిఫికేషన్‌లు & అలర్ట్‌లు",
      modalSubtitle: "మీ పాస్‌బుక్‌లోని గడువు తేదీలు, బకాయి చెల్లింపులు మరియు బ్యాచ్ అలర్ట్‌లు.",
      overdueAlertTitle: "గడువు తేదీ దాటింది",
      dueTodayAlertTitle: "ఈరోజే గడువు",
      flagAlertPrefix: "బ్యాచ్ అలర్ట్",
      openBatchAction: "బ్యాచ్ తెరవండి",
      emptyTitle: "ప్రస్తుతం ఎలాంటి అలర్ట్‌లు లేవు",
      emptyBody:
        "ఈరోజు గడువు ఉన్న, తేదీ దాటిన లేదా మీ పరిశీలన అవసరమైన బ్యాచ్‌లు ఇక్కడ కనిపిస్తాయి.",
    },
  },

  "kn-IN": {
    login: {
      heading: "ನಿಮ್ಮ ಮಾತನಾಡುವ ಪಾಸ್‌ಬುಕ್‌ಗೆ ಸ್ವಾಗತ",
      subtitle: "ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ, ಹೆಸರು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ಆರಂಭಿಸಿ.",
      hearInstructionsBtn: "ಸೂಚನೆಗಳನ್ನು ಕೇಳಿ",
      stopInstructionsBtn: "ನಿಲ್ಲಿಸಿ",
      spokenInstructions:
        "ಕಾಮ್‌ಗವಾ ಪಾಸ್‌ಬುಕ್‌ಗೆ ಸ್ವಾಗತ. ಮೇಲೆ ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ. ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಹೆಸರು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ. ನಂತರ ಪ್ರಾರಂಭಿಸಿ ಬಟನ್ ಒತ್ತಿ.",
      savedProfilesHeading: "ತೆರೆಯಲು ನಿಮ್ಮ ಹೆಸರನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ",
      tapYourNameHint: "ತ್ವರಿತ ಲಾಗಿನ್",
      tabRegister: "ಹೊಸ ಖಾತೆ",
      tabSignIn: "ಸೈನ್ ಇನ್",
      nameLabel: "ನಿಮ್ಮ ಹೆಸರು",
      namePlaceholder: "ಹೆಸರು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ",
      speakNameBtn: "ಹೆಸರು ಹೇಳಿ",
      listeningNameBtn: "ಕೇಳುತ್ತಿದೆ...",
      phoneLabel: "ಫೋನ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)",
      phonePlaceholder: "10 ಅಂಕಿಗಳ ಸಂಖ್ಯೆ",
      pinLabel: "4-ಅಂಕಿಯ ಪಿನ್ (ಐಚ್ಛಿಕ)",
      pinPlaceholder: "4 ಅಂಕಿಗಳು",
      pinRequiredPrompt: "ನಿಮ್ಮ ಪಿನ್ ನಮೂದಿಸಿ",
      preferencesToggleLabel: "ಸಾಮಾನ್ಯ ಕೆಲಸ & ದರ ಉಳಿಸಿ (ಐಚ್ಛಿಕ)",
      usualWorkLabel: "ನೀವು ಸಾಮಾನ್ಯವಾಗಿ ಮಾಡುವ ಕೆಲಸ?",
      usualRateLabel: "ಸಾಮಾನ್ಯ ದರ (₹)",
      usualRatePlaceholder: "ಉದಾ: 18",
      usualContractorLabel: "ಗುತ್ತಿಗೆದಾರರ ಹೆಸರು (ಐಚ್ಛಿಕ)",
      usualContractorPlaceholder: "ಉದಾ: ರಮೇಶ್",
      submitRegisterBtn: "ಪಾಸ್‌ಬುಕ್ ಆರಂಭಿಸಿ",
      submitSignInBtn: "ಸೈನ್ ಇನ್",
      exploreSampleBtn: "ಮಾದರಿ ಖಾತೆ ನೋಡಿ (ಲಕ್ಷ್ಮಿ)",
      sampleCreatingLabel: "ತೆರೆಯುತ್ತಿದೆ...",
      switchAccountLabel: "ಬೇರೆ ವ್ಯಕ್ತಿ",
      voiceNameErrorFallback: "ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹೆಸರು ಟೈಪ್ ಮಾಡಿ.",
    },
    chat: {
      helperHeading: "ನಿಮ್ಮ ಧ್ವನಿ ಸಹಾಯಕ",
      helperSubtitle: "ಕೆಲಸ ದಾಖಲಿಸಲು ಅಥವಾ ಪುಟ ಬದಲಾಯಿಸಲು ಮಾತನಾಡಿ.",
      hearAppHelpBtn: "ಸಹಾಯ ಕೇಳಿ",
      spokenAppHelp:
        "ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ ಮಾತನಾಡಿ — ಉದಾಹರಣೆ: 35 ಜೊತೆ ಮುಗಿದಿದೆ, ಗಳಿಕೆ ತೋರಿಸಿ, ಅಥವಾ ಕೆಲಸದ ಪುಟ ತೆರೆಯಿರಿ.",
      youLabel: "ನೀವು",
      helperLabel: "ಸಹಾಯಕ",
      voiceHintChipsHeading: "ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಹೇಳಿ",
      voiceHints: ["100 ಜೊತೆ ಹೊಲಿಗೆ", "ಇಂದು 35 ಜೊತೆ ಮುಗಿದಿದೆ", "ಗಳಿಕೆ ತೋರಿಸಿ", "ಕೆಲಸ ತೋರಿಸಿ"],
      askPlaceholder: "ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ...",
      quickConfirmLabel: "ಹೌದು, ದೃಢೀಕರಿಸಿ",
      quickChangeLabel: "ಬದಲಾಯಿಸಿ",
      quickCancelLabel: "ರದ್ದುಮಾಡಿ",
    },
    simpleSettings: {
      profileHeading: "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ & ಆದ್ಯತೆಗಳು",
      signedInAsLabel: "ಹೆಸರು",
      phoneFieldLabel: "ಫೋನ್",
      preferencesHeading: "ಉಳಿಸಿದ ಕೆಲಸದ ವಿವರಗಳು",
      preferencesHint: "ನೀವು ಮಾತನಾಡಿದಾಗ ಸಹಾಯಕ ಈ ವಿವರಗಳನ್ನು ತುಂಬಿ ಖಚಿತಪಡಿಸಲು ಕೇಳುತ್ತದೆ.",
      savePreferencesBtn: "ಉಳಿಸಿ",
      savingPreferencesBtn: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
      savedPreferencesMsg: "ಉಳಿಸಲಾಗಿದೆ!",
      signOutBtn: "ಸೈನ್ ಔಟ್ / ವ್ಯಕ್ತಿ ಬದಲಾಯಿಸಿ",
      logoutShortBtn: "ಲಾಗ್ ಔಟ್",
      switchAccountBtn: "ಖಾತೆ ಬದಲಾಯಿಸಿ",
      helpHeading: "ಧ್ವನಿ ಸಹಾಯ",
      dataHeading: "ಮಾದರಿ & ಡೇಟಾ",
      dataHint: "ಮಾದರಿ ಡೇಟಾ ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಎಲ್ಲಾ ಡೇಟಾ ತೆರವುಗೊಳಿಸಿ.",
      clearAllBtn: "ಎಲ್ಲಾ ಡೇಟಾ ತೆರವುಗೊಳಿಸಿ",
      clearAllConfirm: "ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ಅಳಿಸಿ ಹೊಸದಾಗಿ ಆರಂಭಿಸಬೇಕೇ?",
      loadSampleBtn: "ಮಾದರಿ ಡೇಟಾ ಲೋಡ್ ಮಾಡಿ",
    },
    profileModal: {
      avatarButtonAriaLabel: "ಪ್ರೊಫೈಲ್, ಭಾಷೆ ಮತ್ತು ಖಾತೆ ಮೆನು ತೆರೆಯಿರಿ",
      modalTitle: "ಪ್ರೊಫೈಲ್ & ಭಾಷೆ",
      completeProfileHeading: "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ",
      completeProfileSubtitle:
        "ಧ್ವನಿ ದಾಖಲೆಗಳು ವೇಗವಾಗಿ ತುಂಬಲು ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಸಾಮಾನ್ಯ ದರವನ್ನು ಉಳಿಸಿ.",
      nameRequiredError: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
      rateInvalidError: "ದಯವಿಟ್ಟು 0 ಗಿಂತ ಹೆಚ್ಚಿನ ಸರಿಯಾದ ದರವನ್ನು ನಮೂದಿಸಿ (ಉದಾ: 18).",
      saveProfileBtn: "ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ",
      savingProfileBtn: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
      savedProfileMsg: "ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಲಾಗಿದೆ!",
      openFullSettingsBtn: "ಪೂರ್ಣ ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಿರಿ",
      defaultWorkerName: "ಕಾರ್ಮಿಕರು",
    },
    notifications: {
      bellAriaLabel: "ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳನ್ನು ತೆರೆಯಿರಿ",
      modalTitle: "ಅಧಿಸೂಚನೆಗಳು & ಎಚ್ಚರಿಕೆಗಳು",
      modalSubtitle:
        "ನಿಮ್ಮ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿರುವ ಗಡುವು ದಿನಾಂಕಗಳು, ಬಾಕಿ ಪಾವತಿಗಳು ಮತ್ತು ಬ್ಯಾಚ್ ಎಚ್ಚರಿಕೆಗಳು.",
      overdueAlertTitle: "ಗಡುವು ದಿನಾಂಕ ಮೀರಿದೆ",
      dueTodayAlertTitle: "ಇಂದು ಗಡುವು",
      flagAlertPrefix: "ಬ್ಯಾಚ್ ಎಚ್ಚರಿಕೆ",
      openBatchAction: "ಬ್ಯಾಚ್ ತೆರೆಯಿರಿ",
      emptyTitle: "ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ",
      emptyBody:
        "ಇಂದು ಗಡುವು ಇರುವ, ದಿನಾಂಕ ಮೀರಿದ ಅಥವಾ ನಿಮ್ಮ ಗಮನ ಬೇಕಾದ ಬ್ಯಾಚ್‌ಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    },
  },

  "ml-IN": {
    login: {
      heading: "നിങ്ങളുടെ സംസാരിക്കുന്ന പാസ്ബുക്കിലേക്ക് സ്വാഗതം",
      subtitle: "ഭാഷ തിരഞ്ഞെടുത്ത്, പേര് പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്ത് തുടങ്ങാം.",
      hearInstructionsBtn: "നിർദ്ദേശങ്ങൾ കേൾക്കൂ",
      stopInstructionsBtn: "നിർത്തുക",
      spokenInstructions:
        "കാംഗവായിലേക്ക് സ്വാഗതം. മുകളിൽ നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക. തുടർന്ന് മൈക്ക് ബട്ടൺ അമർത്തി പേര് പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്ത് തുടങ്ങാം.",
      savedProfilesHeading: "തുറക്കാൻ നിങ്ങളുടെ പേര് ടാപ്പ് ചെയ്യുക",
      tapYourNameHint: "വേഗത്തിലുള്ള ലോഗിൻ",
      tabRegister: "പുതിയ അക്കൗണ്ട്",
      tabSignIn: "സൈൻ ഇൻ",
      nameLabel: "നിങ്ങളുടെ പേര്",
      namePlaceholder: "പേര് പറയുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക",
      speakNameBtn: "പേര് പറയൂ",
      listeningNameBtn: "കേൾക്കുന്നു...",
      phoneLabel: "ഫോൺ നമ്പർ (നിർബന്ധമില്ല)",
      phonePlaceholder: "10 അക്ക നമ്പർ",
      pinLabel: "4-അക്ക പിൻ (നിർബന്ധമില്ല)",
      pinPlaceholder: "4 അക്കങ്ങൾ",
      pinRequiredPrompt: "തുടരാൻ നിങ്ങളുടെ പിൻ നൽകുക",
      preferencesToggleLabel: "സാധാരണ ജോലിയും നിരക്കും സേവ് ചെയ്യുക",
      usualWorkLabel: "നിങ്ങൾ സാധാരണ ചെയ്യുന്ന ജോലി?",
      usualRateLabel: "സാധാരണ നിരക്ക് (₹)",
      usualRatePlaceholder: "ഉദാ: 18",
      usualContractorLabel: "കോൺട്രാക്ടറുടെ പേര് (നിർബന്ധമില്ല)",
      usualContractorPlaceholder: "ഉദാ: രമേഷ്",
      submitRegisterBtn: "പാസ്ബുക്ക് തുടങ്ങുക",
      submitSignInBtn: "സൈൻ ഇൻ",
      exploreSampleBtn: "സാമ്പിൾ അക്കൗണ്ട് കാണുക (ലക്ഷ്മി)",
      sampleCreatingLabel: "തുറക്കുന്നു...",
      switchAccountLabel: "മറ്റൊരാൾ",
      voiceNameErrorFallback: "വ്യക്തമായി കേട്ടില്ല. ദയവായി പേര് ടൈപ്പ് ചെയ്യുക.",
    },
    chat: {
      helperHeading: "നിങ്ങളുടെ വോയ്‌സ് സഹായി",
      helperSubtitle: "ജോലി രേഖപ്പെടുത്താനും പേജ് മാറാനും സംസാരിക്കൂ.",
      hearAppHelpBtn: "സഹായം കേൾക്കൂ",
      spokenAppHelp:
        "മൈക്ക് ബട്ടൺ അമർത്തി സംസാരിക്കൂ — ഉദാഹരണം: 35 ജോഡി തീർത്തു, വരുമാനം കാണിക്കൂ, അല്ലെങ്കിൽ ജോലി പേജ് തുറക്കൂ.",
      youLabel: "നിങ്ങൾ",
      helperLabel: "സഹായി",
      voiceHintChipsHeading: "ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ പറയുക",
      voiceHints: ["100 ജോഡി തയ്യൽ", "ഇന്ന് 35 ജോഡി തീർത്തു", "വരുമാനം കാണിക്കൂ", "ജോലി കാണിക്കൂ"],
      askPlaceholder: "സംസാരിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക...",
      quickConfirmLabel: "അതെ, സ്ഥിരീകരിക്കുക",
      quickChangeLabel: "മാറ്റുക",
      quickCancelLabel: "റദ്ദാക്കുക",
    },
    simpleSettings: {
      profileHeading: "നിങ്ങളുടെ പ്രൊഫൈലും താൽപ്പര്യങ്ങളും",
      signedInAsLabel: "പേര്",
      phoneFieldLabel: "ഫോൺ",
      preferencesHeading: "സേവ് ചെയ്ത ജോലി വിവരങ്ങൾ",
      preferencesHint: "നിങ്ങൾ സംസാരിക്കുമ്പോൾ സഹായി ഇവ സ്വയം ചേർത്ത് ഉറപ്പ് ചോദിക്കും.",
      savePreferencesBtn: "സേവ് ചെയ്യുക",
      savingPreferencesBtn: "സേവ് ചെയ്യുന്നു...",
      savedPreferencesMsg: "സേവ് ചെയ്തു!",
      signOutBtn: "സൈൻ ഔട്ട് / വ്യക്തിയെ മാറ്റുക",
      logoutShortBtn: "ലോഗ് ഔട്ട്",
      switchAccountBtn: "അക്കൗണ്ട് മാറ്റുക",
      helpHeading: "വോയ്‌സ് സഹായം",
      dataHeading: "സാമ്പിളും ഡാറ്റയും",
      dataHint: "സാമ്പിൾ ഡാറ്റ ലോഡ് ചെയ്യുക അല്ലെങ്കിൽ എല്ലാം മായ്ക്കുക.",
      clearAllBtn: "എല്ലാ ഡാറ്റയും മായ്ക്കുക",
      clearAllConfirm: "പുതിയതായി തുടങ്ങാൻ എല്ലാ വിവരങ്ങളും മായ്ക്കണോ?",
      loadSampleBtn: "സാമ്പിൾ ഡാറ്റ ലോഡ് ചെയ്യുക",
    },
    profileModal: {
      avatarButtonAriaLabel: "പ്രൊഫൈൽ, ഭാഷ, അക്കൗണ്ട് മെനു തുറക്കുക",
      modalTitle: "പ്രൊഫൈലും ഭാഷയും",
      completeProfileHeading: "നിങ്ങളുടെ പ്രൊഫൈൽ പൂർത്തിയാക്കുക",
      completeProfileSubtitle:
        "വോയ്‌സ് എൻട്രികൾ വേഗത്തിൽ നിറയാൻ നിങ്ങളുടെ വിവരങ്ങളും സാധാരണ നിരക്കും സേവ് ചെയ്യുക.",
      nameRequiredError: "ദയവായി നിങ്ങളുടെ പേര് നൽകുക.",
      rateInvalidError: "ദയവായി 0-നേക്കാൾ വലിയ ശരിയായ നിരക്ക് നൽകുക (ഉദാ: 18).",
      saveProfileBtn: "പ്രൊഫൈൽ സേവ് ചെയ്യുക",
      savingProfileBtn: "സേവ് ചെയ്യുന്നു...",
      savedProfileMsg: "പ്രൊഫൈൽ പുതുക്കി!",
      openFullSettingsBtn: "മുഴുവൻ ക്രമീകരണങ്ങളും തുറക്കുക",
      defaultWorkerName: "തൊഴിലാളി",
    },
    notifications: {
      bellAriaLabel: "അറിയിപ്പുകളും അലർട്ടുകളും തുറക്കുക",
      modalTitle: "അറിയിപ്പുകളും അലർട്ടുകളും",
      modalSubtitle:
        "നിങ്ങളുടെ പാസ്ബുക്കിലെ അവസാന തീയതികളും കുടിശ്ശിക തുകയും ബാച്ച് അലർട്ടുകളും.",
      overdueAlertTitle: "അവസാന തീയതി കഴിഞ്ഞു",
      dueTodayAlertTitle: "ഇന്ന് അവസാന തീയതി",
      flagAlertPrefix: "ബാച്ച് അലർട്ട്",
      openBatchAction: "ബാച്ച് തുറക്കുക",
      emptyTitle: "ഇപ്പോൾ അലർട്ടുകളൊന്നുമില്ല",
      emptyBody:
        "ഇന്ന് അവസാന തീയതിയുള്ളതോ തീയതി കഴിഞ്ഞതോ നിങ്ങളുടെ ശ്രദ്ധ വേണ്ടതോ ആയ ബാച്ചുകൾ ഇവിടെ കാണാം.",
    },
  },
};

export function getAuthAndChatCopy(locale: SupportedLocale): AuthAndChatCopy {
  return AUTH_CHAT_COPY[locale];
}
