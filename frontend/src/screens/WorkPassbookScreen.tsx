import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  fetchOrderReceipt,
  type ApiClientError,
  type ApiResult,
  type DeleteEventResponse,
  type DeleteOrderResponse,
  type DemoResetResponse,
  type DiscrepancyFlag,
  type OrderDetailResponse,
  type OrderHeader,
  type OrderReconciliationSummary,
  type OrderStatus,
  type OrderWithSummary,
  type ReceiptResponse,
  type WorkEventDTO,
} from "../api/client";
import { buildWorkOrderPath, navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  InfoIcon,
  PassbookIcon,
  RupeeWalletIcon,
  ShieldIcon,
  SwitchArrowsIcon,
} from "../components/Icons";
import type { DraftSessionInput } from "../components/SharedDraftReview";
import { SpeechReadbackBar } from "../components/SpeechReadbackBar";
import { StatusBanner } from "../components/StatusBanner";
import { getResilienceCopy } from "../i18n/resilienceCopy";
import { getVoiceCopy } from "../i18n/voiceCopy";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
  type PassbookCopy,
} from "../i18n/passbookCopy";
import { getStrings, type AppStrings, type SupportedLocale } from "../i18n/strings";
import {
  formatInrFromPaise,
  formatIsoTimestampCompact,
  formatIstDateLabel,
} from "../utils/format";
import { useModalFocus } from "../utils/useModalFocus";

/** Props for the live Phase 3 `/work` and `/work/:id` Work Passbook screen. */
export interface WorkPassbookScreenProps {
  locale: SupportedLocale;
  orderId: string | null;
  orders: readonly OrderWithSummary[];
  activeOrderId: string | null;
  orderDetail: OrderDetailResponse | null;
  isLoadingOrders: boolean;
  isLoadingDetail: boolean;
  ordersError: ApiClientError | null;
  detailError: ApiClientError | null;
  onSelectOrder: (orderId: string) => void;
  onRefresh: () => void;
  onOpenDraft: (session: DraftSessionInput) => void;
  onResetDemo: (
    seedMode: "empty" | "canonical_demo",
  ) => Promise<ApiResult<DemoResetResponse>>;
  onDeleteEvent: (
    eventId: string,
    expectedOrderVersion: number,
  ) => Promise<ApiResult<DeleteEventResponse>>;
  onDeleteOrder: (
    orderId: string,
    expectedOrderVersion: number,
  ) => Promise<ApiResult<DeleteOrderResponse>>;
}

interface WorkLocalCopy {
  pageHeading: string;
  requestedNotFoundTitle: string;
  requestedNotFoundBodyPrefix: string;
  requestedNotFoundBodySuffix: string;
  contractorLabel: string;
  rateLabel: string;
  assignedLabel: string;
  acceptedSummaryLabel: string;
  completedProgressLabel: string;
  deliveredProgressLabel: string;
  remainingLabel: string;
  outstandingLabel: string;
  advanceCreditLabel: string;
  batchStatusLabels: Record<OrderStatus, string>;
  financialStripHeading: string;
  confirmedFinancesHeading: string;
  costsNetHeading: string;
  conditionalValuesHeading: string;
  actionsHeading: string;
  recordPaymentAction: string;
  logRefundAction: string;
  logExpenseAction: string;
  logWorkTimeAction: string;
  noteDiscrepancyAction: string;
  chooseExpenseTimeNotePrompt: string;
  confirmLoadDemoAction: string;
  loadingDemoLabel: string;
  ordersErrorTitle: string;
  detailErrorTitle: string;
  actionErrorTitle: string;
  loadingDetailLabel: string;
  deleteOrderConfirmBody: string;
  deleteEventConfirmBody: string;
  deletingLabel: string;
  receiptLoadingLabel: string;
  receiptErrorTitle: string;
  receiptSourceLabel: string;
  grossLabel: string;
  refundedLabel: string;
  minutesUnit: string;
  allBatchesBackLabel: string;
  selectedDetailLabel: string;
}

const WORK_LOCAL_COPY: Record<SupportedLocale, WorkLocalCopy> = {
  "en-IN": {
    pageHeading: "Work Passbook",
    requestedNotFoundTitle: "Requested work batch not found",
    requestedNotFoundBodyPrefix: "No saved batch matches ID",
    requestedNotFoundBodySuffix:
      "Return to the Work Passbook to select an existing batch or create a new one.",
    contractorLabel: "Contractor",
    rateLabel: "Agreed rate",
    assignedLabel: "Assigned",
    acceptedSummaryLabel: "Accepted",
    completedProgressLabel: "Completed",
    deliveredProgressLabel: "Delivered",
    remainingLabel: "Remaining",
    outstandingLabel: "Outstanding",
    advanceCreditLabel: "Advance / Credit",
    batchStatusLabels: {
      active: "Active",
      completed: "Completed",
      closed: "Closed",
    },
    financialStripHeading: "Per-Batch Financial Breakdown",
    confirmedFinancesHeading: "Confirmed Accepted Earnings & Cash",
    costsNetHeading: "Personal Costs & Net Context",
    conditionalValuesHeading: "Conditional — Pending acceptance",
    actionsHeading: "Update This Batch",
    recordPaymentAction: "Record Payment",
    logRefundAction: "Log Refund",
    logExpenseAction: "Log Expense",
    logWorkTimeAction: "Log Work Time",
    noteDiscrepancyAction: "Note Discrepancy",
    chooseExpenseTimeNotePrompt: "Choose what to log on this batch:",
    confirmLoadDemoAction: "Confirm & Load Sample",
    loadingDemoLabel: "Loading canonical sample...",
    ordersErrorTitle: "Could not load work batches",
    detailErrorTitle: "Could not load batch details",
    actionErrorTitle: "Could not complete action",
    loadingDetailLabel: "Loading batch events and details...",
    deleteOrderConfirmBody:
      "Delete this batch and all its recorded entries from your local passbook?",
    deleteEventConfirmBody:
      "Delete this entry? If it replaced an earlier record, that prior record will be restored when valid.",
    deletingLabel: "Deleting...",
    receiptLoadingLabel: "Preparing read-only receipt preview...",
    receiptErrorTitle: "Could not load receipt preview",
    receiptSourceLabel: "Source",
    grossLabel: "gross",
    refundedLabel: "refunded",
    minutesUnit: "min",
    allBatchesBackLabel: "All batches",
    selectedDetailLabel: "Selected batch",
  },
  "hi-IN": {
    pageHeading: "काम पासबुक",
    requestedNotFoundTitle: "मांगा गया काम बैच नहीं मिला",
    requestedNotFoundBodyPrefix: "इस ID से कोई सेव किया गया बैच नहीं मिला:",
    requestedNotFoundBodySuffix:
      "मौजूदा बैच चुनने या नया बैच बनाने के लिए काम पासबुक पर लौटें।",
    contractorLabel: "ठेकेदार",
    rateLabel: "तय रेट",
    assignedLabel: "कुल मिला काम",
    acceptedSummaryLabel: "स्वीकृत",
    completedProgressLabel: "पूरा हुआ",
    deliveredProgressLabel: "डिलीवर",
    remainingLabel: "बाकी काम",
    outstandingLabel: "बकाया (Outstanding)",
    advanceCreditLabel: "अग्रिम / क्रेडिट",
    batchStatusLabels: {
      active: "सक्रिय",
      completed: "पूरा",
      closed: "बंद",
    },
    financialStripHeading: "इस बैच का हिसाब",
    confirmedFinancesHeading: "पक्की स्वीकृत कमाई और नकद",
    costsNetHeading: "निजी खर्च और शुद्ध हिसाब",
    conditionalValuesHeading: "शर्ती राशि — स्वीकृति बाकी",
    actionsHeading: "इस बैच में नई एंट्री जोड़ें",
    recordPaymentAction: "भुगतान दर्ज करें",
    logRefundAction: "रिफ़ंड दर्ज करें",
    logExpenseAction: "खर्च दर्ज करें",
    logWorkTimeAction: "काम का समय दर्ज करें",
    noteDiscrepancyAction: "अंतर नोट करें",
    chooseExpenseTimeNotePrompt: "इस बैच में क्या दर्ज करना है चुनें:",
    confirmLoadDemoAction: "पुष्टि करें और सैंपल लोड करें",
    loadingDemoLabel: "लक्ष्मी सैंपल लोड हो रहा है...",
    ordersErrorTitle: "काम बैच लोड नहीं हो सके",
    detailErrorTitle: "बैच का पूरा विवरण लोड नहीं हो सका",
    actionErrorTitle: "कार्रवाई पूरी नहीं हो सकी",
    loadingDetailLabel: "बैच की घटनाएँ और विवरण लोड हो रहे हैं...",
    deleteOrderConfirmBody:
      "क्या इस पूरे बैच और इसकी सभी एंट्रियों को अपनी स्थानीय पासबुक से हटाना है?",
    deleteEventConfirmBody:
      "क्या यह एंट्री हटानी है? अगर इसने किसी पुरानी एंट्री को बदला था, तो नियम सही होने पर वह पुरानी एंट्री वापस आ जाएगी।",
    deletingLabel: "हटाया जा रहा है...",
    receiptLoadingLabel: "पढ़ने-योग्य रसीद झलक तैयार हो रही है...",
    receiptErrorTitle: "रसीद झलक लोड नहीं हो सकी",
    receiptSourceLabel: "स्रोत",
    grossLabel: "कुल मिला",
    refundedLabel: "वापस किया",
    minutesUnit: "मिनट",
    allBatchesBackLabel: "सभी बैच",
    selectedDetailLabel: "चुना गया बैच",
  },
  "ta-IN": {
    pageHeading: "வேலைப் பாஸ்புக்",
    requestedNotFoundTitle: "கோரப்பட்ட வேலைத் தொகுப்பு கிடைக்கவில்லை",
    requestedNotFoundBodyPrefix: "இந்த ID-க்கு சேமிக்கப்பட்ட தொகுப்பு இல்லை:",
    requestedNotFoundBodySuffix:
      "இருக்கும் தொகுப்பைத் தேர்ந்தெடுக்க அல்லது புதியதை உருவாக்க வேலைப் பாஸ்புக்கிற்குத் திரும்பவும்.",
    contractorLabel: "ஒப்பந்ததாரர்",
    rateLabel: "ஒப்புக்கொண்ட வீதம்",
    assignedLabel: "ஒதுக்கப்பட்டது",
    acceptedSummaryLabel: "ஏற்கப்பட்டவை",
    completedProgressLabel: "முடிந்தது",
    deliveredProgressLabel: "வழங்கியது",
    remainingLabel: "மீதி வேலை",
    outstandingLabel: "நிலுவை",
    advanceCreditLabel: "முன்பணம் / கடன்",
    batchStatusLabels: {
      active: "நடப்பில்",
      completed: "முடிந்தது",
      closed: "மூடப்பட்டது",
    },
    financialStripHeading: "இந்தத் தொகுப்பின் நிதி விவரம்",
    confirmedFinancesHeading: "உறுதியான வருமானம் & ரொக்கம்",
    costsNetHeading: "தனிப்பட்ட செலவு & நிகர விவரம்",
    conditionalValuesHeading: "நிபந்தனை மதிப்பு — ஏற்பு நிலுவையில்",
    actionsHeading: "இந்தத் தொகுப்பைப் புதுப்பிக்கவும்",
    recordPaymentAction: "பணம் பெற்றதைப் பதிக",
    logRefundAction: "திருப்பிய பணத்தைப் பதிக",
    logExpenseAction: "செலவைப் பதிக",
    logWorkTimeAction: "வேலை நேரத்தைப் பதிக",
    noteDiscrepancyAction: "வேறுபாட்டைக் குறிக்க",
    chooseExpenseTimeNotePrompt: "இந்தத் தொகுப்பில் எதைப் பதிவு செய்ய வேண்டும்:",
    confirmLoadDemoAction: "உறுதிசெய்து மாதிரியை ஏற்றுக",
    loadingDemoLabel: "மாதிரித் தொகுப்பு ஏற்றப்படுகிறது...",
    ordersErrorTitle: "வேலைத் தொகுப்புகளை ஏற்ற முடியவில்லை",
    detailErrorTitle: "தொகுப்பு விவரங்களை ஏற்ற முடியவில்லை",
    actionErrorTitle: "செயலை முடிக்க முடியவில்லை",
    loadingDetailLabel: "தொகுப்புப் பதிவுகள் ஏற்றப்படுகின்றன...",
    deleteOrderConfirmBody:
      "இந்தத் தொகுப்பையும் அதன் அனைத்துப் பதிவுகளையும் உங்கள் உள்ளூர் பாஸ்புக்கிலிருந்து நீக்கவா?",
    deleteEventConfirmBody:
      "இந்தப் பதிவை நீக்கவா? இது முந்தைய பதிவை மாற்றியிருந்தால், விதிகளுக்கு உட்பட்டு பழைய பதிவு மீட்கப்படும்.",
    deletingLabel: "நீக்கப்படுகிறது...",
    receiptLoadingLabel: "ரசீது முன்னோட்டம் தயாராகிறது...",
    receiptErrorTitle: "ரசீது முன்னோட்டத்தை ஏற்ற முடியவில்லை",
    receiptSourceLabel: "மூலம்",
    grossLabel: "மொத்தம்",
    refundedLabel: "திருப்பியது",
    minutesUnit: "நிமிடம்",
    allBatchesBackLabel: "அனைத்துத் தொகுப்புகள்",
    selectedDetailLabel: "தேர்ந்தெடுத்த தொகுப்பு",
  },
  "te-IN": {
    pageHeading: "పని పాస్‌బుక్",
    requestedNotFoundTitle: "పని బ్యాచ్ కనుగొనబడలేదు",
    requestedNotFoundBodyPrefix: "ఈ IDతో బ్యాచ్ లేదు:",
    requestedNotFoundBodySuffix: "పని పాస్‌బుక్‌కు తిరిగి వెళ్లండి.",
    contractorLabel: "కాంట్రాక్టర్",
    rateLabel: "రేటు",
    assignedLabel: "కేటాయించినవి",
    acceptedSummaryLabel: "ఆమోదించినవి",
    completedProgressLabel: "పూర్తయినవి",
    deliveredProgressLabel: "డెలివరీ చేసినవి",
    remainingLabel: "మిగిలినవి",
    outstandingLabel: "బాకీ మొత్తం",
    advanceCreditLabel: "ముందస్తు / క్రెడిట్",
    batchStatusLabels: {
      active: "యాక్టివ్",
      completed: "పూర్తయింది",
      closed: "ముగిసింది",
    },
    financialStripHeading: "ఆర్థిక సారాంశం",
    confirmedFinancesHeading: "నిర్ధారించిన ఆదాయం & నగదు",
    costsNetHeading: "వ్యక్తిగత ఖర్చులు & నికర ఆదాయం",
    conditionalValuesHeading: "పరిశీలనలో ఉన్నవి — ఆమోదం పెండింగ్",
    actionsHeading: "ఈ బ్యాచ్‌ను అప్‌డేట్ చేయండి",
    recordPaymentAction: "చెల్లింపు నమోదు",
    logRefundAction: "వాపసు నమోదు",
    logExpenseAction: "ఖర్చు నమోదు",
    logWorkTimeAction: "పని సమయం నమోదు",
    noteDiscrepancyAction: "తేడా నమోదు",
    chooseExpenseTimeNotePrompt: "ఎంపిక చేయండి",
    confirmLoadDemoAction: "డెమో లోడ్ చేయండి",
    loadingDemoLabel: "లోడ్ అవుతోంది...",
    ordersErrorTitle: "లోడ్ లోపం",
    detailErrorTitle: "వివరాల లోపం",
    actionErrorTitle: "చర్య లోపం",
    loadingDetailLabel: "లోడ్ అవుతోంది...",
    deleteOrderConfirmBody: "ఈ బ్యాచ్‌ను శాశ్వతంగా తొలగించాలా?",
    deleteEventConfirmBody: "ఈ నమోదును తొలగించాలా?",
    deletingLabel: "తొలగిస్తోంది...",
    receiptLoadingLabel: "రసీదు లోడ్ అవుతోంది...",
    receiptErrorTitle: "రసీదు లోపం",
    receiptSourceLabel: "మూలం",
    grossLabel: "మొత్తం",
    refundedLabel: "వాపసు",
    minutesUnit: "నిమి",
    allBatchesBackLabel: "అన్ని బ్యాచ్‌లు",
    selectedDetailLabel: "ఎంచుకున్న బ్యాచ్",
  },
  "kn-IN": {
    pageHeading: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್",
    requestedNotFoundTitle: "ಕೆಲಸದ ಬ್ಯಾಚ್ ಕಂಡುಬಂದಿಲ್ಲ",
    requestedNotFoundBodyPrefix: "ಈ ID ಯೊಂದಿಗೆ ಬ್ಯಾಚ್ ಇಲ್ಲ:",
    requestedNotFoundBodySuffix: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್‌ಗೆ ಮರಳಿ.",
    contractorLabel: "ಗುತ್ತಿಗೆದಾರರು",
    rateLabel: "ದರ",
    assignedLabel: "ನಿಗದಿಪಡಿಸಿದ್ದು",
    acceptedSummaryLabel: "ಸ್ವೀಕೃತ",
    completedProgressLabel: "ಮುಗಿದಿದೆ",
    deliveredProgressLabel: "ವಿತರಿಸಿದ್ದು",
    remainingLabel: "ಉಳಿದಿದೆ",
    outstandingLabel: "ಬಾಕಿ ಮೊತ್ತ",
    advanceCreditLabel: "ಮುಂಗಡ / ಕ್ರೆಡಿಟ್",
    batchStatusLabels: {
      active: "ಸಕ್ರಿಯ",
      completed: "ಪೂರ್ಣಗೊಂಡಿದೆ",
      closed: "ಮುಕ್ತಾಯವಾಗಿದೆ",
    },
    financialStripHeading: "ಆರ್ಥಿಕ ಸಾರಾಂಶ",
    confirmedFinancesHeading: "ದೃಢಪಡಿಸಿದ ಆದಾಯ ಮತ್ತು ನಗದು",
    costsNetHeading: "ವೈಯಕ್ತಿಕ ವೆಚ್ಚಗಳು ಮತ್ತು ನಿವ್ವಳ ಆದಾಯ",
    conditionalValuesHeading: "ಪರಿಶೀಲನೆಯಲ್ಲಿರುವ ಮೌಲ್ಯಗಳು — ಅನುಮೋದನೆ ಬಾಕಿ",
    actionsHeading: "ಈ ಬ್ಯಾಚ್ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ",
    recordPaymentAction: "ಪಾವತಿ ನಮೂದು",
    logRefundAction: "ಮರುಪಾವತಿ ದಾಖಲೆ",
    logExpenseAction: "ವೆಚ್ಚ ದಾಖಲಿಸಿ",
    logWorkTimeAction: "ಸಮಯ ದಾಖಲಿಸಿ",
    noteDiscrepancyAction: "ವ್ಯತ್ಯಾಸ ದಾಖಲಿಸಿ",
    chooseExpenseTimeNotePrompt: "ಆಯ್ಕೆಮಾಡಿ",
    confirmLoadDemoAction: "ಡೆಮೊ ಲೋಡ್ ಮಾಡಿ",
    loadingDemoLabel: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    ordersErrorTitle: "ದೋಷ",
    detailErrorTitle: "ವಿವರಗಳ ದೋಷ",
    actionErrorTitle: "ಕ್ರಿಯೆಯ ದೋಷ",
    loadingDetailLabel: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    deleteOrderConfirmBody: "ಈ ಬ್ಯಾಚ್ ಅನ್ನು ಅಳಿಸಬೇಕೇ?",
    deleteEventConfirmBody: "ಈ ದಾಖಲೆಯನ್ನು ಅಳಿಸಬೇಕೇ?",
    deletingLabel: "ಅಳಿಸಲಾಗುತ್ತಿದೆ...",
    receiptLoadingLabel: "ರಶೀದಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...",
    receiptErrorTitle: "ರಶೀದಿ ದೋಷ",
    receiptSourceLabel: "ಮೂಲ",
    grossLabel: "ಒಟ್ಟು",
    refundedLabel: "ಮರುಪಾವತಿ",
    minutesUnit: "ನಿಮಿಷ",
    allBatchesBackLabel: "ಎಲ್ಲಾ ಬ್ಯಾಚ್‌ಗಳು",
    selectedDetailLabel: "ಆಯ್ಕೆ ಮಾಡಿದ ಬ್ಯಾಚ್",
  },
  "ml-IN": {
    pageHeading: "വർക്ക് പാസ്ബുക്ക്",
    requestedNotFoundTitle: "വർക്ക് ബാച്ച് കണ്ടെത്തിയില്ല",
    requestedNotFoundBodyPrefix: "ഈ ID യിൽ ബാച്ചില്ല:",
    requestedNotFoundBodySuffix: "വർക്ക് പാസ്ബുക്കിലേക്ക് മടങ്ങുക.",
    contractorLabel: "കോൺട്രാക്ടർ",
    rateLabel: "നിരക്ക്",
    assignedLabel: "നൽകിയത്",
    acceptedSummaryLabel: "അംഗീകരിച്ചത്",
    completedProgressLabel: "പൂർത്തിയായി",
    deliveredProgressLabel: "നൽകിയത്",
    remainingLabel: "ബാക്കി",
    outstandingLabel: "ബാക്കി തുക",
    advanceCreditLabel: "അഡ്വാൻസ് / ക്രെഡിറ്റ്",
    batchStatusLabels: {
      active: "സജീവം",
      completed: "പൂർത്തിയായി",
      closed: "അവസാനിച്ചു",
    },
    financialStripHeading: "സാമ്പത്തിക സംഗ്രഹം",
    confirmedFinancesHeading: "സ്ഥിരീകരിച്ച വരുമാനവും പണവും",
    costsNetHeading: "വ്യക്തിഗത ചെലവുകളും യഥാർത്ഥ വരുമാനവും",
    conditionalValuesHeading: "പരിഗണനയിലുള്ള തുക — അംഗീകാരം ബാക്കി",
    actionsHeading: "ഈ ബാച്ച് അപ്ഡേറ്റ് ചെയ്യുക",
    recordPaymentAction: "പേയ്‌മെന്റ് രേഖപ്പെടുത്തുക",
    logRefundAction: "റീഫണ്ട് രേഖപ്പെടുത്തുക",
    logExpenseAction: "ചെലവ് രേഖപ്പെടുത്തുക",
    logWorkTimeAction: "സമയം രേഖപ്പെടുത്തുക",
    noteDiscrepancyAction: "വ്യത്യാസം രേഖപ്പെടുത്തുക",
    chooseExpenseTimeNotePrompt: "തിരഞ്ഞെടുക്കുക",
    confirmLoadDemoAction: "ഡെമോ ലോഡ് ചെയ്യുക",
    loadingDemoLabel: "ലോഡ് ചെയ്യുന്നു...",
    ordersErrorTitle: "പിശക്",
    detailErrorTitle: "വിവരങ്ങളുടെ പിശക്",
    actionErrorTitle: "പ്രവർത്തന പിശക്",
    loadingDetailLabel: "ലോഡ് ചെയ്യുന്നു...",
    deleteOrderConfirmBody: "ഈ ബാച്ച് ഒഴിവാക്കണോ?",
    deleteEventConfirmBody: "ഈ എൻട്രി ഒഴിവാക്കണോ?",
    deletingLabel: "ഒഴിവാക്കുന്നു...",
    receiptLoadingLabel: "രസീത് തയ്യാറാക്കുന്നു...",
    receiptErrorTitle: "രസീത് പിശക്",
    receiptSourceLabel: "ഉറവിടം",
    grossLabel: "ആകെ",
    refundedLabel: "റീഫണ്ട്",
    minutesUnit: "മിനിറ്റ്",
    allBatchesBackLabel: "എല്ലാ ബാച്ചുകളും",
    selectedDetailLabel: "തിരഞ്ഞെടുത്ത ബാച്ച്",
  },
};

function resolveApiErrorMessage(
  error: ApiClientError,
  strings: AppStrings,
): string {
  switch (error.kind) {
    case "offline":
      return strings.diagnostics.errors.offline;
    case "network":
      return strings.diagnostics.errors.network;
    case "parse":
      return strings.diagnostics.errors.parse;
    case "api":
    case "http":
    case "aborted":
      return error.message || strings.diagnostics.errors.apiFallback;
  }
}

function getTodayIstIso(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const shifted = new Date(Date.now() + 330 * 60_000);
    return shifted.toISOString().slice(0, 10);
  }
}

function mapEventKindToPreset(
  kind: WorkEventDTO["event_kind"],
): DraftSessionInput["preset"] | null {
  switch (kind) {
    case "order_created":
      return "create_order";
    case "progress_added":
      return "progress_added";
    case "delivery_classified":
      return "delivery_classified";
    case "payment_received":
      return "payment_received";
    case "payment_refunded":
      return "payment_refunded";
    case "expense_recorded":
      return "expense_recorded";
    case "work_time_recorded":
      return "work_time_recorded";
    case "discrepancy_noted":
      return "discrepancy_noted";
    case "order_amended":
      return null;
  }
}

function formatEventDetails(
  ev: WorkEventDTO,
  unitLabel: string,
  copy: PassbookCopy,
  localCopy: WorkLocalCopy,
): string {
  switch (ev.event_kind) {
    case "order_created":
    case "order_amended": {
      const qtyPart =
        ev.quantity !== null ? `${ev.quantity} ${unitLabel}` : "";
      const ratePart =
        ev.unit_rate_paise !== null
          ? `@ ${formatInrFromPaise(ev.unit_rate_paise)} / ${unitLabel}`
          : "";
      return [qtyPart, ratePart].filter(Boolean).join(" ");
    }
    case "progress_added":
      return ev.quantity !== null ? `+${ev.quantity} ${unitLabel}` : "";
    case "delivery_classified":
      return `${ev.delivered_qty ?? 0} ${unitLabel} (${ev.accepted_qty ?? 0} / ${ev.rework_qty ?? 0} / ${ev.rejected_qty ?? 0} / ${ev.unaccounted_qty ?? 0})`;
    case "payment_received": {
      const amt =
        ev.amount_paise !== null ? formatInrFromPaise(ev.amount_paise) : "";
      const kindLabel = ev.payment_kind
        ? copy.paymentKinds[ev.payment_kind]
        : "";
      return [amt, kindLabel].filter(Boolean).join(" · ");
    }
    case "payment_refunded": {
      const amt =
        ev.amount_paise !== null ? formatInrFromPaise(ev.amount_paise) : "";
      return [amt, copy.paymentKinds.refund].filter(Boolean).join(" · ");
    }
    case "expense_recorded":
      return ev.amount_paise !== null
        ? formatInrFromPaise(ev.amount_paise)
        : "";
    case "work_time_recorded":
      return ev.duration_minutes !== null
        ? `${ev.duration_minutes} ${localCopy.minutesUnit}`
        : "";
    case "discrepancy_noted": {
      const amt =
        ev.amount_paise !== null ? formatInrFromPaise(ev.amount_paise) : "";
      return amt || copy.flagCodes.DISCREPANCY_NOTED;
    }
  }
}

interface ReceiptPreviewModalProps {
  isOpen: boolean;
  locale: SupportedLocale;
  order: OrderHeader | null;
  onClose: () => void;
}

/**
 * In-screen read-only receipt preview modal backed by `GET /api/orders/:id/receipt`.
 *
 * Personal expenses remain unchecked (`false`) by default; copy is explicit
 * and never auto-sends externally.
 */
function ReceiptPreviewModal({
  isOpen,
  locale,
  order,
  onClose,
}: ReceiptPreviewModalProps) {
  const titleId = useId();
  const disclaimerId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const copy = getPassbookCopy(locale);
  const strings = getStrings(locale);
  const localCopy = WORK_LOCAL_COPY[locale];

  const [includeExpenses, setIncludeExpenses] = useState<boolean>(false);
  const [receipt, setReceipt] = useState<ReceiptResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<ApiClientError | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const [shareStatus, setShareStatus] = useState<
    "idle" | "shared" | "cancelled_or_failed" | "downloaded"
  >("idle");
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Reset unchecked-by-default preference each time the modal opens for an order.
  useEffect(() => {
    if (isOpen) {
      setIncludeExpenses(false);
      setCopyStatus("idle");
      setLoadError(null);
    } else {
      setReceipt(null);
    }
  }, [isOpen, order?.id]);

  // Focus dialog, trap Tab/Shift+Tab, bind Escape dismissal, and restore focus on close.
  useModalFocus({
    isOpen,
    containerRef: dialogRef,
    onClose,
  });

  // Fetch read-only receipt preview whenever open, locale, or includeExpenses changes.
  useEffect(() => {
    if (!isOpen || !order) {
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setCopyStatus("idle");

    void fetchOrderReceipt(order.id, {
      locale,
      includeExpenses,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted) {
        return;
      }
      if (!result.ok && result.error.kind === "aborted") {
        return;
      }
      setIsLoading(false);
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setReceipt(result.data);
    });

    return () => {
      controller.abort();
    };
  }, [isOpen, order, locale, includeExpenses, reloadNonce]);

  async function handleCopyReceipt(): Promise<void> {
    if (!receipt) {
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== "function"
    ) {
      setCopyStatus("failed");
      return;
    }
    try {
      await navigator.clipboard.writeText(receipt.rendered_text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  async function handleNativeShareReceipt(): Promise<void> {
    if (!receipt || !order) {
      return;
    }
    setShareStatus("idle");
    if (
      typeof navigator === "undefined" ||
      typeof navigator.share !== "function"
    ) {
      setShareStatus("cancelled_or_failed");
      return;
    }
    try {
      await navigator.share({
        title: copy.workPassbook.receiptPreview.receiptTitle,
        text: receipt.rendered_text,
      });
      setShareStatus("shared");
    } catch {
      // Preserve receipt intact on cancel (AbortError) or unsupported error.
      setShareStatus("cancelled_or_failed");
    }
  }

  function handleDownloadReceiptText(): void {
    if (!receipt || !order) {
      return;
    }
    const blob = new Blob([receipt.rendered_text], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kaamgawah-receipt-${order.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
    setShareStatus("downloaded");
  }

  const resilienceCopy = getResilienceCopy(locale);

  if (!isOpen || !order) {
    return null;
  }

  return (
    <div
      className="kg-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="kg-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={disclaimerId}
        tabIndex={-1}
      >
        <div className="kg-modal-header">
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--kg-space-2)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--kg-space-2)",
              }}
            >
              <span className="kg-pill kg-pill--worker">
                <ShieldIcon size={20} />
                <span>{copy.common.workerReportedBadge}</span>
              </span>
              {order.is_demo_seed ? (
                <span className="kg-pill kg-pill--caution">
                  <AlertTriangleIcon size={20} />
                  <span>{copy.common.demoBadge}</span>
                </span>
              ) : null}
            </div>
            <h2 id={titleId}>{copy.workPassbook.receiptPreview.receiptTitle}</h2>
            <p id={disclaimerId} className="kg-field-help">
              {copy.workPassbook.receiptPreview.workerReportedDisclaimer}
            </p>
          </div>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
            aria-label={copy.workPassbook.receiptPreview.closeAction}
          >
            {copy.workPassbook.receiptPreview.closeAction}
          </button>
        </div>

        <div className="kg-modal-body">
          <label className="kg-checkbox-row">
            <input
              type="checkbox"
              checked={includeExpenses}
              onChange={(event) => setIncludeExpenses(event.target.checked)}
            />
            <span>{copy.workPassbook.receiptPreview.includeExpensesToggle}</span>
          </label>

          {isLoading ? (
            <div className="kg-skeleton" role="status" aria-live="polite">
              <div style={{ padding: "var(--kg-space-4)" }}>
                <p>{localCopy.receiptLoadingLabel}</p>
              </div>
            </div>
          ) : null}

          {loadError ? (
            <StatusBanner
              tone="warning"
              title={localCopy.receiptErrorTitle}
              body={resolveApiErrorMessage(loadError, strings)}
              locale={locale}
              role="alert"
              actions={
                <button
                  type="button"
                  className="kg-btn kg-btn--secondary"
                  onClick={() => setReloadNonce((prev) => prev + 1)}
                >
                  <span>{copy.common.retry}</span>
                </button>
              }
            />
          ) : null}

          {!isLoading && !loadError && receipt ? (
            <div className="kg-receipt-box">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "var(--kg-space-2)",
                }}
              >
                <span className="kg-pill kg-pill--info">
                  <InfoIcon size={20} />
                  <span>
                    {localCopy.receiptSourceLabel}: {receipt.record_source}
                  </span>
                </span>
              </div>

              {receipt.share_disclaimer ? (
                <p className="kg-field-help">{receipt.share_disclaimer}</p>
              ) : null}

              <pre
                style={{
                  margin: 0,
                  fontFamily: "inherit",
                  fontSize: "var(--kg-text-sm)",
                  lineHeight: "var(--kg-leading-body)",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {receipt.rendered_text}
              </pre>
            </div>
          ) : null}

          {copyStatus === "copied" ? (
            <StatusBanner
              tone="ready"
              title={copy.workPassbook.receiptPreview.copiedNotice}
              locale={locale}
              role="status"
            />
          ) : null}

          {copyStatus === "failed" ? (
            <StatusBanner
              tone="caution"
              title={copy.workPassbook.receiptPreview.copyFailedNotice}
              locale={locale}
              role="status"
            />
          ) : null}

          {shareStatus === "cancelled_or_failed" ? (
            <StatusBanner
              tone="caution"
              title={resilienceCopy.receiptShare.shareCancelledOrFailedNotice}
              locale={locale}
              role="status"
            />
          ) : null}

          {shareStatus === "downloaded" ? (
            <StatusBanner
              tone="ready"
              title={resilienceCopy.receiptShare.downloadedNotice}
              locale={locale}
              role="status"
            />
          ) : null}

          <p className="kg-field-hint">
            {resilienceCopy.receiptShare.noVerifiedBadgeDisclaimer}
          </p>
        </div>

        <div className="kg-modal-footer">
          <button
            type="button"
            className="kg-btn kg-btn--primary"
            disabled={!receipt || isLoading}
            onClick={() => {
              void handleCopyReceipt();
            }}
          >
            <span>{copy.workPassbook.receiptPreview.copyReceiptText}</span>
          </button>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            disabled={!receipt || isLoading}
            onClick={() => {
              void handleNativeShareReceipt();
            }}
          >
            <span>{resilienceCopy.receiptShare.nativeShareBtn}</span>
          </button>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            disabled={!receipt || isLoading}
            onClick={handleDownloadReceiptText}
          >
            <span>{resilienceCopy.receiptShare.downloadReceiptBtn}</span>
          </button>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
          >
            <span>{copy.workPassbook.receiptPreview.closeAction}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Live Phase 3 `/work` and `/work/:id` Work Passbook screen connected to the
 * authoritative server SQLite ledger.
 *
 * Displays the batch list/switcher, 4-way piece reconciliation, server-derived
 * confirmed vs. conditional financial breakdown, discrepancy flags, read-only
 * receipt preview, and event history with superseding corrections & deletions.
 */
export function WorkPassbookScreen({
  locale,
  orderId,
  orders,
  activeOrderId,
  orderDetail,
  isLoadingOrders,
  isLoadingDetail,
  ordersError,
  detailError,
  onSelectOrder,
  onRefresh,
  onOpenDraft,
  onResetDemo,
  onDeleteEvent,
  onDeleteOrder,
}: WorkPassbookScreenProps) {
  const pageHeadingId = useId();
  const batchListHeadingId = useId();
  const detailHeadingId = useId();
  const reconHeadingId = useId();
  const financeHeadingId = useId();
  const historyHeadingId = useId();

  const copy = getPassbookCopy(locale);
  const strings = getStrings(locale);
  const localCopy = WORK_LOCAL_COPY[locale];

  const [showDemoConfirm, setShowDemoConfirm] = useState<boolean>(false);
  const [isResettingDemo, setIsResettingDemo] = useState<boolean>(false);
  const [showExpenseChooser, setShowExpenseChooser] = useState<boolean>(false);
  const [showSuperseded, setShowSuperseded] = useState<boolean>(false);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<
    string | null
  >(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState<boolean>(false);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<
    string | null
  >(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiClientError | null>(null);
  const [receiptOpen, setReceiptOpen] = useState<boolean>(false);

  const requestedOrderMatch = useMemo(() => {
    if (!orderId) {
      return null;
    }
    return orders.find((item) => item.order.id === orderId) ?? null;
  }, [orderId, orders]);

  const isRequestedOrderMissing = Boolean(
    orderId && !isLoadingOrders && !ordersError && !requestedOrderMatch,
  );

  const selectedOrderFromList = useMemo(() => {
    if (orderId) {
      return requestedOrderMatch;
    }
    if (activeOrderId) {
      const matched = orders.find((item) => item.order.id === activeOrderId);
      if (matched) {
        return matched;
      }
    }
    return orders[0] ?? null;
  }, [orderId, requestedOrderMatch, activeOrderId, orders]);

  // Prefer fresh server detail when it matches the selected order.
  const matchingDetail =
    selectedOrderFromList &&
      orderDetail &&
      orderDetail.order.id === selectedOrderFromList.order.id
      ? orderDetail
      : null;

  const detailOrder: OrderHeader | null =
    matchingDetail?.order ?? selectedOrderFromList?.order ?? null;
  const detailSummary: OrderReconciliationSummary | null =
    matchingDetail?.summary ?? selectedOrderFromList?.summary ?? null;
  const detailFlags: readonly DiscrepancyFlag[] =
    matchingDetail?.flags ?? selectedOrderFromList?.flags ?? [];
  const detailEvents: readonly WorkEventDTO[] = matchingDetail?.events ?? [];

  const selectedOrderWithSummary: OrderWithSummary | null = useMemo(() => {
    if (!detailOrder || !detailSummary) {
      return null;
    }
    return {
      order: detailOrder,
      summary: detailSummary,
      flags: [...detailFlags],
    };
  }, [detailOrder, detailSummary, detailFlags]);

  const effectiveDeliveryEvent = useMemo(
    () =>
      detailEvents.find(
        (ev) =>
          ev.event_kind === "delivery_classified" && ev.status === "effective",
      ) ?? null,
    [detailEvents],
  );

  const visibleEvents = useMemo(
    () =>
      showSuperseded
        ? detailEvents
        : detailEvents.filter((ev) => ev.status === "effective"),
    [detailEvents, showSuperseded],
  );

  // Reset inline confirmation prompts when switching orders.
  useEffect(() => {
    setConfirmDeleteOrderId(null);
    setConfirmDeleteEventId(null);
    setShowExpenseChooser(false);
    setActionError(null);
  }, [detailOrder?.id]);

  const handleCloseReceipt = useCallback(() => {
    setReceiptOpen(false);
  }, []);

  async function handleConfirmDemoReset(): Promise<void> {
    if (isResettingDemo) {
      return;
    }
    setActionError(null);
    setIsResettingDemo(true);
    const result = await onResetDemo("canonical_demo");
    setIsResettingDemo(false);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setShowDemoConfirm(false);
  }

  async function handleConfirmDeleteOrder(
    targetOrder: OrderHeader,
  ): Promise<void> {
    if (isDeletingOrder) {
      return;
    }
    setActionError(null);
    setIsDeletingOrder(true);
    const result = await onDeleteOrder(targetOrder.id, targetOrder.version);
    setIsDeletingOrder(false);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setConfirmDeleteOrderId(null);
    if (orderId === targetOrder.id) {
      navigateTo(ROUTE_PATHS.work);
    }
  }

  async function handleConfirmDeleteEvent(
    ev: WorkEventDTO,
    orderVersion: number,
  ): Promise<void> {
    if (deletingEventId) {
      return;
    }
    setActionError(null);
    setDeletingEventId(ev.id);
    const result = await onDeleteEvent(ev.id, orderVersion);
    setDeletingEventId(null);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setConfirmDeleteEventId(null);
  }

  const todayIstIso = getTodayIstIso();

  function renderOrderDueBadge(
    order: OrderHeader,
    summary: OrderReconciliationSummary,
  ) {
    if (summary.is_overdue) {
      return (
        <span className="kg-pill kg-pill--caution">
          <AlertTriangleIcon size={20} />
          <span>{copy.workPassbook.overdueBadge}</span>
        </span>
      );
    }
    const isPaymentDueToday =
      order.payment_due_date_ist !== null &&
      order.payment_due_date_ist === todayIstIso &&
      summary.outstanding_paise > 0;
    const isDeliveryDueToday =
      order.delivery_due_date_ist !== null &&
      order.delivery_due_date_ist === todayIstIso &&
      !summary.has_delivery_classified;

    if (isPaymentDueToday || isDeliveryDueToday) {
      return (
        <span className="kg-pill kg-pill--info">
          <InfoIcon size={20} />
          <span>{copy.workPassbook.dueTodayBadge}</span>
        </span>
      );
    }
    return null;
  }

  return (
    <div className="kg-section">
      {/* Page Heading & Top Controls */}
      <div className="kg-section-header">
        <h1 id={pageHeadingId}>{localCopy.pageHeading}</h1>

        <div className="kg-action-group">
          <button
            type="button"
            className="kg-btn kg-btn--primary"
            onClick={() => onOpenDraft({ preset: "create_order" })}
          >
            <PassbookIcon size={20} />
            <span>{copy.workPassbook.actions.newBatch}</span>
          </button>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onRefresh}
            disabled={isLoadingOrders || isLoadingDetail}
          >
            <span>{copy.common.refresh}</span>
          </button>
        </div>
      </div>

      {/* Saved Confirmation Banner rendered globally in App shell */}

      {/* Inline Action Error Banner (Reset / Delete failures) */}
      {actionError ? (
        <StatusBanner
          tone="warning"
          title={localCopy.actionErrorTitle}
          body={resolveApiErrorMessage(actionError, strings)}
          locale={locale}
          role="alert"
          actions={
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={() => setActionError(null)}
            >
              <span>{copy.common.close}</span>
            </button>
          }
        />
      ) : null}

      {/* Missing /work/:id Notice */}
      {isRequestedOrderMissing && orderId ? (
        <StatusBanner
          tone="caution"
          title={localCopy.requestedNotFoundTitle}
          body={`${localCopy.requestedNotFoundBodyPrefix} "${orderId}". ${localCopy.requestedNotFoundBodySuffix}`}
          locale={locale}
          role="status"
          actions={
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={() => navigateTo(ROUTE_PATHS.work)}
            >
              <PassbookIcon size={20} />
              <span>{copy.common.backToPassbook}</span>
            </button>
          }
        />
      ) : null}

      {/* Orders Load Error */}
      {ordersError ? (
        <StatusBanner
          tone="warning"
          title={localCopy.ordersErrorTitle}
          body={resolveApiErrorMessage(ordersError, strings)}
          locale={locale}
          role="alert"
          actions={
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={onRefresh}
            >
              <span>{copy.common.retry}</span>
            </button>
          }
        />
      ) : null}

      {/* Loading Skeleton when initial orders are loading */}
      {isLoadingOrders && orders.length === 0 ? (
        <div
          className="kg-card"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <p style={{ fontWeight: 600 }}>{copy.common.loading}</p>
          <div className="kg-skeleton" aria-hidden="true" />
          <div className="kg-skeleton" aria-hidden="true" />
        </div>
      ) : null}

      {/* Empty Workspace State */}
      {!isLoadingOrders && !ordersError && orders.length === 0 ? (
        <section className="kg-card kg-card--confirmed">
          <div className="kg-section-header">
            <h2>{copy.workPassbook.emptyHeading}</h2>
            <span className="kg-pill kg-pill--worker">
              <ShieldIcon size={20} />
              <span>{strings.brand.workerOwnedBadge}</span>
            </span>
          </div>
          <p>{copy.workPassbook.emptyDescription}</p>

          <div className="kg-action-group">
            <button
              type="button"
              className="kg-btn kg-btn--primary"
              onClick={() => onOpenDraft({ preset: "create_order" })}
            >
              <PassbookIcon size={20} />
              <span>{copy.workPassbook.createBatchCta}</span>
            </button>
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={() => setShowDemoConfirm((prev) => !prev)}
              aria-expanded={showDemoConfirm}
            >
              <span>{copy.workPassbook.loadCanonicalSampleCta}</span>
            </button>
          </div>

          {showDemoConfirm ? (
            <StatusBanner
              tone="caution"
              title={copy.common.demoBadge}
              body={copy.speakHome.demoConfirmPrompt}
              locale={locale}
              role="region"
              actions={
                <>
                  <button
                    type="button"
                    className="kg-btn kg-btn--primary"
                    disabled={isResettingDemo}
                    onClick={() => {
                      void handleConfirmDemoReset();
                    }}
                  >
                    <span>
                      {isResettingDemo
                        ? localCopy.loadingDemoLabel
                        : localCopy.confirmLoadDemoAction}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    disabled={isResettingDemo}
                    onClick={() => setShowDemoConfirm(false)}
                  >
                    <span>{copy.common.cancel}</span>
                  </button>
                </>
              }
            />
          ) : null}
        </section>
      ) : null}

      {/* Master-Detail Work Journal Layout */}
      {orders.length > 0 ? (
        <div className="kg-work-layout">
          <section
            className={
              orderId && detailOrder
                ? "kg-section kg-work-master--detail-open"
                : "kg-section"
            }
            aria-labelledby={batchListHeadingId}
          >
            <div className="kg-section-header">
              <h2 id={batchListHeadingId}>
                {copy.workPassbook.batchListHeading} ({orders.length})
              </h2>
            </div>

            <ul className="kg-batch-list">
              {orders.map((item) => {
                const isActive = item.order.id === activeOrderId;
                const isInspecting = detailOrder?.id === item.order.id;
                const unitLabel = formatUnitLabel(item.order.unit, locale);
                const contractorText =
                  item.order.contractor_alias?.trim() || copy.common.notSet;
                const deepLinkPath = buildWorkOrderPath(item.order.id);

                return (
                  <li
                    key={item.order.id}
                    className={
                      isInspecting
                        ? "kg-batch-row kg-batch-row--selected"
                        : "kg-batch-row"
                    }
                  >
                    <div className="kg-section-header">
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.2rem",
                          minWidth: 0,
                        }}
                      >
                        <h3
                          style={{
                            fontSize: "var(--kg-text-h2)",
                            fontWeight: 700,
                          }}
                        >
                          {formatWorkTypeLabel(item.order.work_type, locale)}
                        </h3>
                        <p className="kg-field-hint kg-num">
                          {contractorText} ·{" "}
                          {formatInrFromPaise(item.order.agreed_rate_paise)} /{" "}
                          {unitLabel}
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "var(--kg-space-1)",
                        }}
                      >
                        {isActive ? (
                          <span className="kg-pill kg-pill--confirmed">
                            <CheckCircleIcon size={20} />
                            <span>{copy.workPassbook.activeBadge}</span>
                          </span>
                        ) : null}
                        {item.order.is_demo_seed ? (
                          <span className="kg-pill kg-pill--caution">
                            <AlertTriangleIcon size={20} />
                            <span>{copy.common.demoBadge}</span>
                          </span>
                        ) : null}
                        {item.summary.is_overdue ? (
                          <span className="kg-pill kg-pill--caution">
                            <AlertTriangleIcon size={20} />
                            <span>{copy.workPassbook.overdueBadge}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="kg-summary-row">
                      <span className="kg-summary-row-label kg-num">
                        {localCopy.completedProgressLabel}:{" "}
                        {item.summary.completed_qty} /{" "}
                        {item.order.assigned_qty} {unitLabel} ·{" "}
                        {localCopy.acceptedSummaryLabel}:{" "}
                        {item.summary.accepted_qty} {unitLabel}
                      </span>
                      <span className="kg-money" style={{ fontWeight: 700 }}>
                        {localCopy.outstandingLabel}:{" "}
                        {formatInrFromPaise(item.summary.outstanding_paise)}
                      </span>
                    </div>

                    {item.summary.advance_or_credit_paise > 0 ? (
                      <p className="kg-field-hint kg-money">
                        {localCopy.advanceCreditLabel}:{" "}
                        {formatInrFromPaise(
                          item.summary.advance_or_credit_paise,
                        )}
                      </p>
                    ) : null}

                    <div className="kg-action-group">
                      <button
                        type="button"
                        className={
                          isActive
                            ? "kg-btn kg-btn--secondary"
                            : "kg-btn kg-btn--primary"
                        }
                        aria-pressed={isActive}
                        onClick={() => onSelectOrder(item.order.id)}
                      >
                        <SwitchArrowsIcon size={20} />
                        <span>
                          {isActive
                            ? copy.workPassbook.activeBadge
                            : copy.workPassbook.actions.setActive}
                        </span>
                      </button>

                      <a
                        href={deepLinkPath}
                        className="kg-btn kg-btn--secondary"
                        aria-current={isInspecting ? "true" : undefined}
                        onClick={(event) => {
                          event.preventDefault();
                          onSelectOrder(item.order.id);
                          navigateTo(deepLinkPath);
                        }}
                      >
                        <PassbookIcon size={20} />
                        <span>{copy.workPassbook.actions.inspectBatch}</span>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Selected Order / Reconciliation Detail View */}
          {detailOrder && detailSummary && selectedOrderWithSummary ? (
            <section className="kg-section" aria-labelledby={detailHeadingId}>
              <div className="kg-detail-transition-bar">
                {orderId ? (
                  <button
                    type="button"
                    className="kg-btn kg-btn--ghost"
                    onClick={() => navigateTo(ROUTE_PATHS.work)}
                  >
                    <ArrowLeftIcon size={20} />
                    <span>{localCopy.allBatchesBackLabel}</span>
                  </button>
                ) : (
                  <span className="kg-field-label">
                    {localCopy.selectedDetailLabel}
                  </span>
                )}
                <span className="kg-field-hint">
                  {formatWorkTypeLabel(detailOrder.work_type, locale)} ·{" "}
                  {detailOrder.contractor_alias?.trim() || copy.common.notSet}
                </span>
              </div>

              {/* Detail Load Error */}
              {detailError ? (
                <StatusBanner
                  tone="warning"
                  title={localCopy.detailErrorTitle}
                  body={resolveApiErrorMessage(detailError, strings)}
                  locale={locale}
                  role="alert"
                  actions={
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      onClick={onRefresh}
                    >
                      <span>{copy.common.retry}</span>
                    </button>
                  }
                />
              ) : null}

              {/* Batch Metadata Header Card */}
              <div className="kg-card kg-card--confirmed">
                <div className="kg-section-header">
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "var(--kg-space-1)",
                      minWidth: 0,
                    }}
                  >
                    <h2 id={detailHeadingId}>
                      {formatWorkTypeLabel(detailOrder.work_type, locale)}
                    </h2>
                    <p className="kg-field-hint">
                      {localCopy.contractorLabel}:{" "}
                      {detailOrder.contractor_alias?.trim() || copy.common.notSet}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "var(--kg-space-2)",
                    }}
                  >
                    <span className="kg-pill kg-pill--worker">
                      <ShieldIcon size={20} />
                      <span>{copy.common.workerReportedBadge}</span>
                    </span>
                    {detailOrder.is_demo_seed ? (
                      <span className="kg-pill kg-pill--caution">
                        <AlertTriangleIcon size={20} />
                        <span>{copy.common.demoBadge}</span>
                      </span>
                    ) : null}
                    <span className="kg-pill kg-pill--info">
                      <span>{localCopy.batchStatusLabels[detailOrder.status]}</span>
                    </span>
                    {renderOrderDueBadge(detailOrder, detailSummary)}
                  </div>
                </div>

                <div className="kg-summary-grid">
                  <div className="kg-metric-tile">
                    <span className="kg-metric-label">{localCopy.rateLabel}</span>
                    <span
                      className="kg-money"
                      style={{ fontSize: "var(--kg-text-h2)", fontWeight: 700 }}
                    >
                      {formatInrFromPaise(detailOrder.agreed_rate_paise)} /{" "}
                      {formatUnitLabel(detailOrder.unit, locale)}
                    </span>
                  </div>
                  <div className="kg-metric-tile">
                    <span className="kg-metric-label">
                      {localCopy.assignedLabel}
                    </span>
                    <span
                      className="kg-num"
                      style={{ fontSize: "var(--kg-text-h2)", fontWeight: 700 }}
                    >
                      {detailOrder.assigned_qty}{" "}
                      {formatUnitLabel(detailOrder.unit, locale)}
                    </span>
                  </div>
                </div>

                {/* IST Due Dates & Blank-Not-Overdue Clarification */}
                <div className="kg-section">
                  <p className="kg-field-label">
                    {copy.workPassbook.dueDatesHeading}
                  </p>
                  <dl>
                    <div className="kg-summary-row">
                      <dt className="kg-summary-row-label">
                        {copy.workPassbook.deliveryDueLabel}
                      </dt>
                      <dd className="kg-num" style={{ fontWeight: 600 }}>
                        {formatIstDateLabel(
                          detailOrder.delivery_due_date_ist,
                          copy.common.notSet,
                        )}
                      </dd>
                    </div>
                    <div className="kg-summary-row">
                      <dt className="kg-summary-row-label">
                        {copy.workPassbook.paymentDueLabel}
                      </dt>
                      <dd className="kg-num" style={{ fontWeight: 600 }}>
                        {formatIstDateLabel(
                          detailOrder.payment_due_date_ist,
                          copy.common.notSet,
                        )}
                      </dd>
                    </div>
                  </dl>
                  <p className="kg-field-hint">
                    {copy.workPassbook.notOverdueBlankNote}
                  </p>
                </div>
              </div>

          {/* Discrepancy Flags */}
      {detailFlags.length > 0 ? (
        <div className="kg-section">
          {detailFlags.map((flag, idx) => (
            <StatusBanner
              key={`${flag.code}-${idx}`}
              tone={flag.severity === "caution" ? "caution" : "info"}
              statusLabel={copy.flagCodes[flag.code]}
              title={flag.message}
              body={
                flag.agreed_due_date_ist
                  ? `${copy.workPassbook.paymentDueLabel}: ${formatIstDateLabel(flag.agreed_due_date_ist, copy.common.notSet)}`
                  : undefined
              }
              locale={locale}
              role="region"
            />
          ))}
        </div>
      ) : null}

      {/* 4-Way Physical Piece Reconciliation Grid */}
      <section className="kg-card" aria-labelledby={reconHeadingId}>
        <div className="kg-section-header">
          <h3 id={reconHeadingId}>
            {copy.workPassbook.reconciliationHeading}
          </h3>
          <span className="kg-pill kg-pill--info kg-num">
            {localCopy.completedProgressLabel}: {detailSummary.completed_qty}{" "}
            / {detailOrder.assigned_qty} ·{" "}
            {localCopy.deliveredProgressLabel}:{" "}
            {detailSummary.delivered_qty} / {detailOrder.assigned_qty}
          </span>
        </div>

        <p className="kg-field-hint kg-num">
          {localCopy.remainingLabel}:{" "}
          {detailSummary.remaining_to_complete_qty}{" "}
          {formatUnitLabel(detailOrder.unit, locale)} ·{" "}
          {copy.workPassbook.conservationRuleLabel}
        </p>

        <div className="kg-piece-grid">
          <div className="kg-piece-card kg-piece-card--accepted">
            <div className="kg-piece-header kg-piece-header--accepted">
              <CheckCircleIcon size={20} />
              <span className="kg-piece-label">
                {copy.workPassbook.buckets.accepted.title}
              </span>
            </div>
            <span className="kg-piece-count kg-num">
              {detailSummary.accepted_qty}
            </span>
            <span className="kg-summary-row-note">
              {copy.workPassbook.buckets.accepted.subtitle}
            </span>
          </div>

          <div className="kg-piece-card kg-piece-card--rework">
            <div className="kg-piece-header kg-piece-header--rework">
              <AlertTriangleIcon size={20} />
              <span className="kg-piece-label">
                {copy.workPassbook.buckets.rework.title}
              </span>
            </div>
            <span className="kg-piece-count kg-num">
              {detailSummary.rework_qty}
            </span>
            <span className="kg-summary-row-note">
              {copy.workPassbook.buckets.rework.subtitle}
            </span>
          </div>

          <div className="kg-piece-card kg-piece-card--rejected">
            <div className="kg-piece-header kg-piece-header--rejected">
              <InfoIcon size={20} />
              <span className="kg-piece-label">
                {copy.workPassbook.buckets.rejected.title}
              </span>
            </div>
            <span className="kg-piece-count kg-num">
              {detailSummary.rejected_qty}
            </span>
            <span className="kg-summary-row-note">
              {copy.workPassbook.buckets.rejected.subtitle}
            </span>
          </div>

            <div className="kg-piece-grid">
              <div className="kg-piece-card kg-piece-card--accepted">
                <div className="kg-piece-header kg-piece-header--accepted">
                  <CheckCircleIcon size={20} />
                  <span className="kg-piece-label">
                    {copy.workPassbook.buckets.accepted.title}
                  </span>
                </div>
                <span className="kg-piece-count kg-num">
                  {detailSummary.accepted_qty}
                </span>
                <span className="kg-summary-row-note">
                  {copy.workPassbook.buckets.accepted.subtitle}
                </span>
              </div>

              <div className="kg-piece-card kg-piece-card--rework">
                <div className="kg-piece-header kg-piece-header--rework">
                  <AlertTriangleIcon size={20} />
                  <span className="kg-piece-label">
                    {copy.workPassbook.buckets.rework.title}
                  </span>
                </div>
                <span className="kg-piece-count kg-num">
                  {detailSummary.rework_qty}
                </span>
                <span className="kg-summary-row-note">
                  {copy.workPassbook.buckets.rework.subtitle}
                </span>
              </div>

              <div className="kg-piece-card kg-piece-card--rejected">
                <div className="kg-piece-header kg-piece-header--rejected">
                  <InfoIcon size={20} />
                  <span className="kg-piece-label">
                    {copy.workPassbook.buckets.rejected.title}
                  </span>
                </div>
                <span className="kg-piece-count kg-num">
                  {detailSummary.rejected_qty}
                </span>
                <span className="kg-summary-row-note">
                  {copy.workPassbook.buckets.rejected.subtitle}
                </span>
              </div>

              <div className="kg-piece-card kg-piece-card--unaccounted">
                <div className="kg-piece-header kg-piece-header--unaccounted">
                  <AlertCircleIcon size={20} />
                  <span className="kg-piece-label">
                    {copy.workPassbook.buckets.unaccounted.title}
                  </span>
                </div>
                <span className="kg-piece-count kg-num">
                  {detailSummary.unaccounted_qty}
                </span>
                <span className="kg-summary-row-note">
                  {copy.workPassbook.buckets.unaccounted.subtitle}
                </span>
              </div>
            </div>
            <span className="kg-piece-count kg-num">
              {detailSummary.unaccounted_qty}
            </span>
            <span className="kg-summary-row-note">
              {copy.workPassbook.buckets.unaccounted.subtitle}
            </span>
          </div>
        </div>
      </section>

              {/* Per-Order Financial Strip (Server-Derived) */}
              <section className="kg-section" aria-labelledby={financeHeadingId}>
                <h3 id={financeHeadingId}>{localCopy.financialStripHeading}</h3>

                {/* Confirmed Balances */}
                <div className="kg-zone-confirmed">
                  <div className="kg-section-header">
                    <p style={{ fontWeight: 700 }}>
                      {localCopy.confirmedFinancesHeading}
                    </p>
                    <span className="kg-pill kg-pill--confirmed">
                      <CheckCircleIcon size={20} />
                      <span>{copy.earnings.zone1Confirmed.badge}</span>
                    </span>
                  </div>

                  <div className="kg-summary-grid">
                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone1Confirmed.acceptedEarned}
                      </span>
                      <span className="kg-amount--confirmed kg-money">
                        {formatInrFromPaise(detailSummary.accepted_gross_paise)}
                      </span>
                      <span className="kg-field-hint">
                        {copy.earnings.zone1Confirmed.acceptedEarnedHint}
                      </span>
                    </div>

                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone1Confirmed.received}
                      </span>
                      <span className="kg-amount--confirmed kg-money">
                        {formatInrFromPaise(detailSummary.net_received_paise)}
                      </span>
                      <span className="kg-field-hint">
                        {copy.earnings.zone1Confirmed.receivedHint}
                      </span>
                      {detailSummary.total_refunded_paise > 0 ? (
                        <span className="kg-field-hint kg-num">
                          {formatInrFromPaise(detailSummary.gross_received_paise)}{" "}
                          {localCopy.grossLabel} ·{" "}
                          {formatInrFromPaise(detailSummary.total_refunded_paise)}{" "}
                          {localCopy.refundedLabel}
                        </span>
                      ) : null}
                    </div>

                    <div className="kg-metric-tile kg-metric-tile--emphasis">
                      <span className="kg-metric-label">
                        {copy.earnings.zone1Confirmed.outstanding}
                      </span>
                      <span className="kg-amount--confirmed kg-money">
                        {formatInrFromPaise(detailSummary.outstanding_paise)}
                      </span>
                      <span className="kg-field-hint">
                        {copy.earnings.zone1Confirmed.outstandingHint}
                      </span>
                    </div>

                    {detailSummary.advance_or_credit_paise > 0 ? (
                      <div className="kg-metric-tile">
                        <span className="kg-metric-label">
                          {copy.earnings.zone1Confirmed.advanceCredit}
                        </span>
                        <span className="kg-amount--confirmed kg-money">
                          {formatInrFromPaise(
                            detailSummary.advance_or_credit_paise,
                          )}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <SpeechReadbackBar
                    text={`${formatWorkTypeLabel(detailOrder.work_type, locale)}: ${copy.earnings.zone1Confirmed.acceptedEarned} ${formatInrFromPaise(detailSummary.accepted_gross_paise)}, ${copy.earnings.zone1Confirmed.received} ${formatInrFromPaise(detailSummary.net_received_paise)}, ${copy.earnings.zone1Confirmed.outstanding} ${formatInrFromPaise(detailSummary.outstanding_paise)}.`}
                    locale={locale}
                    buttonLabel={getVoiceCopy(locale).readBalanceBtn}
                  />
                </div>

                {/* Expenses & Net Context */}
                <div className="kg-zone-costs">
                  <p style={{ fontWeight: 700 }}>{localCopy.costsNetHeading}</p>
                  <div className="kg-summary-grid">
                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone2CostsNet.expenses}
                      </span>
                      <span className="kg-metric-value kg-money">
                        {formatInrFromPaise(detailSummary.expenses_paise)}
                      </span>
                    </div>
                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone2CostsNet.netEarned}
                      </span>
                      <span className="kg-metric-value kg-money">
                        {formatInrFromPaise(detailSummary.net_earned_paise)}
                      </span>
                    </div>
                    <div className="kg-metric-tile">
                      <span className="kg-metric-label">
                        {copy.earnings.zone2CostsNet.netCash}
                      </span>
                      <span className="kg-metric-value kg-money">
                        {formatInrFromPaise(detailSummary.net_cash_paise)}
                      </span>
                    </div>
                  </div>
                  <p className="kg-field-hint">
                    {copy.earnings.zone2CostsNet.expensesRuleNote}
                  </p>
                </div>

                {/* Muted / Dashed Conditional Values */}
                <div className="kg-zone-conditional">
                  <div className="kg-section-header">
                    <p style={{ fontWeight: 700 }}>
                      {localCopy.conditionalValuesHeading}
                    </p>
                    <span className="kg-zone-conditional-tag">
                      {copy.earnings.zone3Conditional.badge}
                    </span>
                  </div>

                  <div className="kg-summary-grid">
                    <div className="kg-metric-tile kg-metric-tile--conditional">
                      <span className="kg-metric-label">
                        {copy.earnings.zone3Conditional.reworkConditionalPotential}
                      </span>
                      <span className="kg-amount--conditional kg-money">
                        {formatInrFromPaise(detailSummary.rework_potential_paise)}
                      </span>
                    </div>
                    <div className="kg-metric-tile kg-metric-tile--conditional">
                      <span className="kg-metric-label">
                        {copy.earnings.zone3Conditional.unaccountedPotential}
                      </span>
                      <span className="kg-amount--conditional kg-money">
                        {formatInrFromPaise(
                          detailSummary.unaccounted_potential_paise,
                        )}
                      </span>
                    </div>
                    <div className="kg-metric-tile kg-metric-tile--conditional">
                      <span className="kg-metric-label">
                        {copy.earnings.zone3Conditional.orderPotentialValue}
                      </span>
                      <span className="kg-amount--conditional kg-money">
                        {formatInrFromPaise(detailSummary.expected_gross_paise)}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Order Action Buttons */}
              <section className="kg-card">
                <h3>{localCopy.actionsHeading}</h3>

                <div className="kg-action-grid">
                  <button
                    type="button"
                    className="kg-btn kg-btn--primary"
                    onClick={() =>
                      onOpenDraft({
                        preset: "progress_expense_bundle",
                        targetOrder: selectedOrderWithSummary,
                      })
                    }
                  >
                    <span>{copy.workPassbook.actions.addProgressExpense}</span>
                  </button>
            </span>
          </div>
          <div className="kg-metric-tile kg-metric-tile--conditional">
            <span className="kg-metric-label">
              {copy.earnings.zone3Conditional.orderPotentialValue}
            </span>
            <span className="kg-amount--conditional kg-money">
              {formatInrFromPaise(detailSummary.expected_gross_paise)}
            </span>
          </div>
        </div>
      </div>
    </section>

                  {detailSummary.has_delivery_classified ? (
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      disabled={!effectiveDeliveryEvent}
                      onClick={() => {
                        if (effectiveDeliveryEvent) {
                          onOpenDraft({
                            preset: "delivery_classified",
                            correctTargetEvent: effectiveDeliveryEvent,
                            targetOrder: selectedOrderWithSummary,
                          });
                        }
                      }}
                    >
                      <span>{copy.workPassbook.actions.correctDeliverySplit}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="kg-btn kg-btn--secondary"
                      onClick={() =>
                        onOpenDraft({
                          preset: "delivery_classified",
                          targetOrder: selectedOrderWithSummary,
                        })
                      }
                    >
                      <span>{copy.workPassbook.actions.recordDeliverySplit}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() =>
                      onOpenDraft({
                        preset: "payment_received",
                        targetOrder: selectedOrderWithSummary,
                      })
                    }
                  >
                    <RupeeWalletIcon size={20} />
                    <span>{localCopy.recordPaymentAction}</span>
                  </button>

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() =>
                      onOpenDraft({
                        preset: "payment_refunded",
                        targetOrder: selectedOrderWithSummary,
                      })
                    }
                  >
                    <span>{localCopy.logRefundAction}</span>
                  </button>

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    aria-expanded={showExpenseChooser}
                    onClick={() => setShowExpenseChooser((prev) => !prev)}
                  >
                    <span>{copy.workPassbook.actions.logExpenseTimeNote}</span>
                  </button>

                  <button
                    type="button"
                    className="kg-btn kg-btn--secondary"
                    onClick={() => setReceiptOpen(true)}
                  >
                    <span>{copy.workPassbook.actions.sharePreviewReceipt}</span>
                  </button>

                  <button
                    type="button"
                    className="kg-btn kg-btn--danger"
                    aria-expanded={confirmDeleteOrderId === detailOrder.id}
                    onClick={() =>
                      setConfirmDeleteOrderId((prev) =>
                        prev === detailOrder.id ? null : detailOrder.id,
                      )
                    }
                  >
                    <span>{copy.workPassbook.actions.deleteBatch}</span>
                  </button>
                </div>

                {showExpenseChooser ? (
                  <div className="kg-review-summary">
                    <p className="kg-field-label">
                      {localCopy.chooseExpenseTimeNotePrompt}
                    </p>
                    <div className="kg-action-group">
                      <button
                        type="button"
                        className="kg-btn kg-btn--secondary"
                        onClick={() => {
                          setShowExpenseChooser(false);
                          onOpenDraft({
                            preset: "expense_recorded",
                            targetOrder: selectedOrderWithSummary,
                          });
                        }}
                      >
                        <span>{localCopy.logExpenseAction}</span>
                      </button>
                      <button
                        type="button"
                        className="kg-btn kg-btn--secondary"
                        onClick={() => {
                          setShowExpenseChooser(false);
                          onOpenDraft({
                            preset: "work_time_recorded",
                            targetOrder: selectedOrderWithSummary,
                          });
                        }}
                      >
                        <span>{localCopy.logWorkTimeAction}</span>
                      </button>
                      <button
                        type="button"
                        className="kg-btn kg-btn--secondary"
                        onClick={() => {
                          setShowExpenseChooser(false);
                          onOpenDraft({
                            preset: "discrepancy_noted",
                            targetOrder: selectedOrderWithSummary,
                          });
                        }}
                      >
                        <span>{localCopy.noteDiscrepancyAction}</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {confirmDeleteOrderId === detailOrder.id ? (
                  <StatusBanner
                    tone="warning"
                    title={copy.workPassbook.actions.deleteBatch}
                    body={localCopy.deleteOrderConfirmBody}
                    locale={locale}
                    role="region"
                    actions={
                      <>
                        <button
                          type="button"
                          className="kg-btn kg-btn--danger"
                          disabled={isDeletingOrder}
                          onClick={() => {
                            void handleConfirmDeleteOrder(detailOrder);
                          }}
                        >
                          <span>
                            {isDeletingOrder
                              ? localCopy.deletingLabel
                              : copy.common.confirmDeleteOrder}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="kg-btn kg-btn--secondary"
                          disabled={isDeletingOrder}
                          onClick={() => setConfirmDeleteOrderId(null)}
                        >
                          <span>{copy.common.cancelDelete}</span>
                        </button>
                      </>
                    }
                  />
                ) : null}
              </section>

              {/* Event History Timeline */}
              <section className="kg-card" aria-labelledby={historyHeadingId}>
                <div className="kg-section-header">
                  <h3 id={historyHeadingId}>
                    {copy.workPassbook.eventHistory.heading}
                  </h3>
                  <label className="kg-checkbox-row">
                    <input
                      type="checkbox"
                      checked={showSuperseded}
                      onChange={(event) => setShowSuperseded(event.target.checked)}
                    />
                    <span>{copy.workPassbook.eventHistory.showSupersededToggle}</span>
                  </label>
                </div>

                {isLoadingDetail && !matchingDetail ? (
                  <div className="kg-skeleton" role="status" aria-live="polite">
                    <div style={{ padding: "var(--kg-space-4)" }}>
                      <p>{localCopy.loadingDetailLabel}</p>
                    </div>
                  </div>
                ) : visibleEvents.length === 0 ? (
                  <p className="kg-field-hint">
                    {copy.workPassbook.eventHistory.emptyEvents}
                  </p>
                ) : (
                  <ol className="kg-timeline-list">
                    {visibleEvents.map((ev) => {
                      const isSuperseded = ev.status === "superseded";
                      const unitLabel = formatUnitLabel(detailOrder.unit, locale);
                      const summaryLine = formatEventDetails(
                        ev,
                        unitLabel,
                        copy,
                        localCopy,
                      );
                      const correctPreset = mapEventKindToPreset(ev.event_kind);
                      const canCorrect = !isSuperseded && correctPreset !== null;
                      const canDelete =
                        !isSuperseded && ev.event_kind !== "order_created";
                      const isDeletingThis = deletingEventId === ev.id;

                      return (
                        <li
                          key={ev.id}
                          className={
                            isSuperseded
                              ? "kg-timeline-item kg-timeline-item--superseded"
                              : "kg-timeline-item"
                          }
                        >
                          <div className="kg-section-header">
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "var(--kg-space-2)",
                              }}
                            >
                              <span style={{ fontWeight: 700 }}>
                                {copy.eventKinds[ev.event_kind]}
                              </span>
                              {summaryLine ? (
                                <span className="kg-num">{summaryLine}</span>
                              ) : null}
                            </div>

                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "var(--kg-space-2)",
                              }}
                            >
                              <span
                                className={
                                  isSuperseded
                                    ? "kg-pill kg-pill--neutral"
                                    : "kg-pill kg-pill--info"
                                }
                              >
                                <span>
                                  {isSuperseded
                                    ? copy.eventKinds.superseded
                                    : copy.eventKinds.effective}
                                </span>
                              </span>
                            </div>
                          </div>

                          <p className="kg-field-hint kg-num">
                            {formatIstDateLabel(
                              ev.occurred_date_ist,
                              copy.common.notSet,
                            )}{" "}
                            · {formatIsoTimestampCompact(ev.occurred_at_utc)}
                          </p>

                          {ev.note ? <p className="kg-field-help">{ev.note}</p> : null}

                          {isSuperseded && ev.superseded_by_event_id ? (
                            <p className="kg-field-hint">
                              {copy.workPassbook.eventHistory.supersededByPrefix}:{" "}
                              {ev.superseded_by_event_id}
                            </p>
                          ) : null}

                          {canCorrect || canDelete ? (
                            <div className="kg-action-group">
                              {canCorrect && correctPreset ? (
                                <button
                                  type="button"
                                  className="kg-btn kg-btn--secondary"
                                  onClick={() =>
                                    onOpenDraft({
                                      preset: correctPreset,
                                      correctTargetEvent: ev,
                                      targetOrder: selectedOrderWithSummary,
                                    })
                                  }
                                >
                                  <span>
                                    {copy.workPassbook.eventHistory.correctAction}
                                  </span>
                                </button>
                              ) : null}

                              {canDelete ? (
                                <button
                                  type="button"
                                  className="kg-btn kg-btn--danger"
                                  aria-expanded={confirmDeleteEventId === ev.id}
                                  onClick={() =>
                                    setConfirmDeleteEventId((prev) =>
                                      prev === ev.id ? null : ev.id,
                                    )
                                  }
                                >
                                  <span>
                                    {copy.workPassbook.eventHistory.deleteAction}
                                  </span>
                                </button>
                              ) : null}
                            </div>
                          ) : null}

                          {confirmDeleteEventId === ev.id ? (
                            <StatusBanner
                              tone="warning"
                              title={copy.workPassbook.eventHistory.deleteAction}
                              body={localCopy.deleteEventConfirmBody}
                              locale={locale}
                              role="region"
                              actions={
                                <>
                                  <button
                                    type="button"
                                    className="kg-btn kg-btn--danger"
                                    disabled={isDeletingThis}
                                    onClick={() => {
                                      void handleConfirmDeleteEvent(
                                        ev,
                                        detailOrder.version,
                                      );
                                    }}
                                  >
                                    <span>
                                      {isDeletingThis
                                        ? localCopy.deletingLabel
                                        : copy.common.confirmDeleteEvent}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kg-btn kg-btn--secondary"
                                    disabled={isDeletingThis}
                                    onClick={() => setConfirmDeleteEventId(null)}
                                  >
                                    <span>{copy.common.cancelDelete}</span>
                                  </button>
                                </>
                              }
                            />
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </section>
          ) : null}
        </div>
      ) : null}

<ReceiptPreviewModal
  isOpen={receiptOpen}
  locale={locale}
  order={detailOrder}
  onClose={handleCloseReceipt}
/>
    </div >
  );
}
