import type { SupportedLocale } from "./strings";

/** Canonical work types supported in KaamGawah piecework passbooks. */
export type WorkTypeKey =
  | "stitching"
  | "hemming"
  | "packing"
  | "beading"
  | "piecework";

/** Canonical piecework units supported without silent factor conversion. */
export type UnitKey = "pair" | "piece" | "dozen" | "bundle";

/** Canonical payment and refund classification kinds. */
export type PaymentKindKey = "advance" | "partial" | "final" | "refund";

/** Canonical ledger event kinds recorded in `WorkEvent`. */
export type EventKindKey =
  | "order_created"
  | "progress_added"
  | "delivery_classified"
  | "payment_received"
  | "payment_refunded"
  | "expense_recorded"
  | "work_time_recorded"
  | "discrepancy_noted"
  | "order_amended";

/** Non-accusatory discrepancy flag codes returned by the server ledger. */
export type FlagCodeKey =
  | "OVERDUE_BALANCE"
  | "UNACCOUNTED_PIECES"
  | "REWORK_PENDING"
  | "DISCREPANCY_NOTED";

/** Validation subcodes explained in plain worker language during Draft Review. */
export type ValidationSubcodeKey =
  | "QUANTITY_CONSERVATION_ERROR"
  | "REFUND_EXCEEDS_RECEIVED"
  | "PROGRESS_EXCEEDS_ASSIGNED"
  | "DECREASED_CUMULATIVE_PROGRESS"
  | "INVALID_DECIMAL_SCALE"
  | "OUT_OF_RANGE";

/** IST period filter keys used in the Earnings screen. */
export type PeriodFilterKey = "all" | "today" | "this_month" | "custom";

/** Labeled non-live sample phrase sent through `/api/voice/parse`. */
export interface SampleUtteranceItem {
  id: "create_order" | "progress_expense" | "delivery" | "payment";
  label: string;
  transcript: string;
  hint: string;
}

/** Field label and plain-language inline help pair for Draft Review forms. */
export interface FieldCopy {
  label: string;
  help: string;
  placeholder?: string;
}

/** 4-way physical piece reconciliation bucket copy. */
export interface ReconciliationBucketCopy {
  title: string;
  subtitle: string;
}

/** Complete Phase 3 localized copy dictionary complementing `strings.ts`. */
export interface PassbookCopy {
  common: {
    activeBatchStripLabel: string;
    noActiveBatch: string;
    switchBatchAction: string;
    loading: string;
    retry: string;
    refresh: string;
    backToPassbook: string;
    notSet: string;
    workerReportedBadge: string;
    demoBadge: string;
    savedBadge: string;
    cancel: string;
    close: string;
    confirmSave: string;
    editCorrect: string;
    saving: string;
    requiredField: string;
    confirmDeleteOrder: string;
    confirmDeleteEvent: string;
    cancelDelete: string;
  };
  workTypes: Record<WorkTypeKey, string>;
  units: Record<UnitKey, string>;
  paymentKinds: Record<PaymentKindKey, string>;
  eventKinds: Record<EventKindKey, string> & {
    effective: string;
    superseded: string;
  };
  flagCodes: Record<FlagCodeKey, string>;
  speakHome: {
    heroMicHeading: string;
    heroMicDisabledNotice: string;
    heroMicButtonLabel: string;
    quickActionsHeading: string;
    quickActions: {
      newOrder: string;
      progressExpense: string;
      delivery: string;
      payment: string;
      expenseTimeNote: string;
    };
    activeBatchSummaryCta: string;
    createFirstBatch: string;
    loadDemoBatchLabel: string;
    demoConfirmPrompt: string;
    sampleSection: {
      title: string;
      disclaimer: string;
      samples: readonly SampleUtteranceItem[];
    };
  };
  draftReview: {
    modeTitles: {
      create: string;
      update: string;
      correct: string;
    };
    step1Label: string;
    step2Label: string;
    confirmAction: string;
    correctAction: string;
    cancelAction: string;
    backToEditAction: string;
    bundleSummaryHeading: string;
    projectedPreviewHeading: string;
    warningsHeading: string;
    conservationReminder: string;
    rateVsTotalNote: string;
    deltaVsCumulativeNote: string;
    optionalDueDateNote: string;
    optionalExpenseBundleNote: string;
    fields: {
      batchOrder: FieldCopy;
      workType: FieldCopy;
      unit: FieldCopy;
      contractorAlias: FieldCopy;
      assignedQty: FieldCopy;
      unitRateRupees: FieldCopy;
      deliveryDueDateIst: FieldCopy;
      paymentDueDateIst: FieldCopy;
      progressMode: FieldCopy & {
        deltaOption: string;
        cumulativeOption: string;
      };
      progressQty: FieldCopy;
      includeExpenseToggle: string;
      expenseAmountRupees: FieldCopy;
      expenseNote: FieldCopy;
      deliveredQty: FieldCopy;
      acceptedQty: FieldCopy;
      reworkQty: FieldCopy;
      rejectedQty: FieldCopy;
      unaccountedQty: FieldCopy;
      paymentKind: FieldCopy;
      paymentAmountRupees: FieldCopy;
      workDurationMinutes: FieldCopy;
      discrepancyAmountRupees: FieldCopy;
      discrepancyNote: FieldCopy;
      occurredDateIst: FieldCopy;
      note: FieldCopy;
    };
    validationSubcodes: Record<ValidationSubcodeKey, string>;
    genericValidationError: string;
    staleVersionTitle: string;
    staleVersionBody: string;
    refreshOrderAction: string;
    failedSaveRetainedNote: string;
    savedOnServerPrefix: string;
    dismissSuccessAction: string;
  };
  workPassbook: {
    batchListHeading: string;
    activeBadge: string;
    emptyHeading: string;
    emptyDescription: string;
    createBatchCta: string;
    loadCanonicalSampleCta: string;
    batchSwitcherTitle: string;
    batchSwitcherHint: string;
    reconciliationHeading: string;
    conservationRuleLabel: string;
    buckets: {
      accepted: ReconciliationBucketCopy;
      rework: ReconciliationBucketCopy;
      rejected: ReconciliationBucketCopy;
      unaccounted: ReconciliationBucketCopy;
    };
    dueDatesHeading: string;
    deliveryDueLabel: string;
    paymentDueLabel: string;
    notOverdueBlankNote: string;
    dueTodayBadge: string;
    overdueBadge: string;
    actions: {
      addProgressExpense: string;
      recordDeliverySplit: string;
      correctDeliverySplit: string;
      recordPaymentRefund: string;
      logExpenseTimeNote: string;
      sharePreviewReceipt: string;
      deleteBatch: string;
      setActive: string;
      inspectBatch: string;
      newBatch: string;
    };
    eventHistory: {
      heading: string;
      showSupersededToggle: string;
      correctAction: string;
      deleteAction: string;
      supersededByPrefix: string;
      emptyEvents: string;
    };
    receiptPreview: {
      receiptTitle: string;
      workerReportedDisclaimer: string;
      includeExpensesToggle: string;
      copyReceiptText: string;
      copiedNotice: string;
      copyFailedNotice: string;
      closeAction: string;
    };
  };
  earnings: {
    pageHeading: string;
    periodSelector: {
      all: string;
      today: string;
      this_month: string;
      custom: string;
      fromDateLabel: string;
      toDateLabel: string;
      applyRange: string;
    };
    zone1Confirmed: {
      heading: string;
      badge: string;
      rule: string;
      acceptedEarned: string;
      received: string;
      outstanding: string;
      advanceCredit: string;
    };
    zone2CostsNet: {
      heading: string;
      expenses: string;
      expensesRuleNote: string;
      netEarned: string;
      netCash: string;
      effectiveHourlyIncome: string;
      workingHoursNotRecorded: string;
      minutesRecordedPrefix: string;
    };
    zone3Conditional: {
      heading: string;
      badge: string;
      explanation: string;
      orderPotentialValue: string;
      reworkConditionalPotential: string;
      unaccountedPotential: string;
    };
    activeOrdersBreakdownLink: string;
  };
  settings: {
    syntheticDemoCard: {
      heading: string;
      description: string;
      loadCanonicalDemoBtn: string;
      resetEmptyBtn: string;
      confirmResetMessage: string;
      lastResetSuccess: string;
    };
    privacyNoAutoplay: {
      heading: string;
      notice: string;
    };
    languageCoverage: {
      heading: string;
      notice: string;
    };
    diagnostics: {
      heading: string;
      subtitle: string;
    };
  };
}


type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends unknown[]
  ? T[P]
  : T[P] extends readonly unknown[]
  ? T[P]
  : T[P] extends object
  ? DeepPartial<T[P]>
  : T[P];
};

function deepMerge<T extends Record<string, any>>(target: T, source?: Record<string, any>): T {
  if (!source) return target;
  const result: any = { ...target };
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (val !== undefined) {
      if (
        typeof val === "object" &&
        val !== null &&
        !Array.isArray(val) &&
        typeof target[key] === "object" &&
        target[key] !== null
      ) {
        result[key] = deepMerge(target[key], val);
      } else {
        result[key] = val;
      }
    }
  }
  return result;
}

function createDerivedPassbookCopy(
  overrides: DeepPartial<PassbookCopy>,
  base: PassbookCopy,
): PassbookCopy {
  return deepMerge(base, overrides as any);
}

const TE_PASSBOOK_OVERRIDES: DeepPartial<PassbookCopy> = {
  common: {
    activeBatchStripLabel: "యాక్టివ్ బ్యాచ్",
    noActiveBatch: "యాక్టివ్ బ్యాచ్ ఎంచుకోలేదు",
    switchBatchAction: "బ్యాచ్ మార్చండి",
    loading: "పాస్‌బుక్ రికార్డులు లోడ్ అవుతున్నాయి...",
    retry: "మళ్లీ ప్రయత్నించండి",
    refresh: "రీఫ్రెష్",
    backToPassbook: "పని పాస్‌బుక్‌కు తిరిగి వెళ్లండి",
    notSet: "అమర్చలేదు",
    workerReportedBadge: "కార్మికుడు నమోదు చేసినది",
    demoBadge: "డెమో మోడ్",
    savedBadge: "సర్వర్‌లో సేవ్ అయింది",
    cancel: "రద్దు",
    close: "మూసివేయి",
    confirmSave: "నిర్ధారించి సేవ్ చేయండి",
    editCorrect: "సవరించు / మార్చు",
    saving: "పాస్‌బుక్‌లో సేవ్ చేస్తోంది...",
    requiredField: "తప్పనిసరి",
    confirmDeleteOrder: "బ్యాచ్ తొలగింపు నిర్ధారించండి",
    confirmDeleteEvent: "నమోదు తొలగింపు నిర్ధారించండి",
    cancelDelete: "రికార్డు ఉంచండి",
  },
  workTypes: {
    stitching: "కుట్టు పని (Stitching)",
    hemming: "మడత కుట్టు (Hemming)",
    packing: "ప్యాకింగ్",
    beading: "పూసల పని (Beading)",
    piecework: "పీస్ పని",
  },
  units: {
    pair: "జత / pair",
    piece: "పీస్ / piece",
    dozen: "డజన్ / dozen",
    bundle: "కట్ట / bundle",
  },
  paymentKinds: {
    advance: "ముందస్తు మొత్తం (Advance)",
    partial: "పాక్షిక చెల్లింపు",
    final: "పూర్తి చెల్లింపు",
    refund: "తిరిగి ఇచ్చిన మొత్తం (Refund)",
  },
  eventKinds: {
    order_created: "కొత్త పని బ్యాచ్ ప్రారంభించబడింది",
    progress_added: "పూర్తయిన పీస్ నమోదు",
    delivery_classified: "డెలివరీ వర్గీకరణ నమోదు",
    payment_received: "చెల్లింపు స్వీకరించబడింది",
    payment_refunded: "చెల్లింపు వాపసు నమోదు",
    expense_recorded: "ఖర్చు నమోదు చేయబడింది",
    work_time_recorded: "పని సమయం నమోదు",
    discrepancy_noted: "వ్యత్యాసం గుర్తించబడింది",
    order_amended: "బ్యాచ్ వివరాలు సవరించబడ్డాయి",
    effective: "ఖచ్చితమైనది",
    superseded: "సవరించబడింది",
  },
  flagCodes: {
    OVERDUE_BALANCE: "గడువు ముగిసిన బాకీ",
    UNACCOUNTED_PIECES: "లెక్క తేలని పీసులు",
    REWORK_PENDING: "రీవర్క్ పెండింగ్",
    DISCREPANCY_NOTED: "వ్యత్యాసం నమోదు",
  },
  speakHome: {
    heroMicHeading: "మీ పనిని మీ మాటల్లో రికార్డ్ చేయండి",
    heroMicButtonLabel: "మాట్లాడటానికి నొక్కండి",
    quickActionsHeading: "త్వరిత నమోదు",
    quickActions: {
      newOrder: "కొత్త పని బ్యాచ్",
      progressExpense: "పూర్తయిన పని + ఖర్చు",
      delivery: "డెలివరీ రికార్డ్",
      payment: "చెల్లింపు నమోదు",
      expenseTimeNote: "ఖర్చు లేదా సమయం",
    },
    createFirstBatch: "మొదటి పని బ్యాచ్ ప్రారంభించండి",
    sampleSection: {
      title: "మాట్లాడే నమూనాలు",
      disclaimer: "నమూనా వాక్యాన్ని నొక్కి ప్రయత్నించండి",
      samples: [
        {
          id: "create_order",
          label: "కొత్త బ్యాచ్",
          transcript: "కుట్టు పని 100 జతలు ఒక్కో జతకు 18 రూపాయలు రమేష్",
          hint: "పని రకం, పీసులు, రేటు మరియు కాంట్రాక్టర్ పేరు",
        },
        {
          id: "progress_expense",
          label: "పని మరియు ఖర్చు",
          transcript: "ఈరోజు 35 జతలు పూర్తి చేశాను మరియు దారానికి 40 రూపాయలు ఖర్చయింది",
          hint: "పూర్తయిన పీసులు మరియు దారం ఖర్చు",
        },
        {
          id: "delivery",
          label: "డెలివరీ",
          transcript: "80 ఆమోదించారు 15 రీవర్క్ 5 లెక్క తేలలేదు",
          hint: "ఆమోదించినవి, రీవర్క్ మరియు తేలనివి",
        },
        {
          id: "payment",
          label: "చెల్లింపు",
          transcript: "రమేష్ నుండి 1000 రూపాయలు చెల్లింపు వచ్చింది",
          hint: "స్వీకరించిన మొత్తం",
        },
      ],
    },
  },
  workPassbook: {
    batchListHeading: "పని పాస్‌బుక్",
    emptyHeading: "ఇంకా పని బ్యాచ్‌లు లేవు",
    emptyDescription: "వాయిస్ లేదా క్రింది బటన్ ద్వారా మీ మొదటి పని బ్యాచ్‌ను ప్రారంభించండి.",
    createBatchCta: "కొత్త బ్యాచ్ ప్రారంభించండి",
    actions: {
      inspectBatch: "పని చూడండి",
    },
  },
  earnings: {
    pageHeading: "సంపాదన మరియు ఖర్చులు",
    zone1Confirmed: {
      heading: "నిర్ధారించిన సంపాదన & చెల్లింపులు",
    },
    zone2CostsNet: {
      heading: "ఖర్చులు & నికర ఆదాయం",
    },
    zone3Conditional: {
      heading: "షరతులతో కూడిన విలువలు (నిర్ధారించబడనివి)",
    },
    activeOrdersBreakdownLink: "వర్క్ పాస్‌బుక్‌లో బ్యాచ్ వివరాలు చూడండి",
  },
};

const KN_PASSBOOK_OVERRIDES: DeepPartial<PassbookCopy> = {
  common: {
    activeBatchStripLabel: "ಸಕ್ರಿಯ ಬ್ಯಾಚ್",
    noActiveBatch: "ಸಕ್ರಿಯ ಬ್ಯಾಚ್ ಆಯ್ಕೆಯಾಗಿಲ್ಲ",
    switchBatchAction: "ಬ್ಯಾಚ್ ಬದಲಾಯಿಸಿ",
    loading: "ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    refresh: "ನವೀಕರಿಸಿ",
    backToPassbook: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್‌ಗೆ ಮರಳಿ",
    notSet: "ಹೊಂದಿಸಿಲ್ಲ",
    workerReportedBadge: "ಕಾರ್ಮಿಕರು ದಾಖಲಿಸಿದ್ದು",
    demoBadge: "ಡೆಮೊ ಮೋಡ್",
    savedBadge: "ಸರ್ವರ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
    cancel: "ರದ್ದುಮಾಡಿ",
    close: "ಮುಚ್ಚಿ",
    confirmSave: "ದೃಢೀಕರಿಸಿ ಉಳಿಸಿ",
    editCorrect: "ತಿದ್ದುಪಡಿ / ಬದಲಾಯಿಸಿ",
    saving: "ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
    requiredField: "ಅಗತ್ಯವಿದೆ",
    confirmDeleteOrder: "ಬ್ಯಾಚ್ ಅಳಿಸುವಿಕೆ ದೃಢೀಕರಿಸಿ",
    confirmDeleteEvent: "ದಾಖಲೆ ಅಳಿಸುವಿಕೆ ದೃಢೀಕರಿಸಿ",
    cancelDelete: "ದಾಖಲೆ ಉಳಿಸಿಕೊಳ್ಳಿ",
  },
  workTypes: {
    stitching: "ಹೊಲಿಗೆ (Stitching)",
    hemming: "ಅಂಚು ಹೊಲಿಗೆ (Hemming)",
    packing: "ಪ್ಯಾಕಿಂಗ್",
    beading: "ಮಣಿ ಕೆಲಸ (Beading)",
    piecework: "ಪೀಸ್ ಕೆಲಸ",
  },
  units: {
    pair: "ಜೊತೆ / pair",
    piece: "ಪೀಸ್ / piece",
    dozen: "ಡಜನ್ / dozen",
    bundle: "ಕಟ್ಟು / bundle",
  },
  paymentKinds: {
    advance: "ಮುಂಗಡ ಹಣ (Advance)",
    partial: "ಭಾಗಶಃ ಪಾವತಿ",
    final: "ಅಂತಿಮ ಪಾವತಿ",
    refund: "ಮರುಪಾವತಿ (Refund)",
  },
  eventKinds: {
    order_created: "ಹೊಸ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆರಂಭ",
    progress_added: "ಮುಗಿದ ಪೀಸ್ ದಾಖಲೆ",
    delivery_classified: "ವಿತರಣಾ ವರ್ಗೀಕರಣ ದಾಖಲೆ",
    payment_received: "ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ",
    payment_refunded: "ಮರುಪಾವತಿ ದಾಖಲೆ",
    expense_recorded: "ವೆಚ್ಚ ದಾಖಲಿಸಲಾಗಿದೆ",
    work_time_recorded: "ಕೆಲಸದ ಸಮಯ ದಾಖಲೆ",
    discrepancy_noted: "ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಲಾಗಿದೆ",
    order_amended: "ಬ್ಯಾಚ್ ತಿದ್ದುಪಡಿ ಮಾಡಲಾಗಿದೆ",
    effective: "ನಿಖರ",
    superseded: "ತಿದ್ದುಪಡಿಗೊಂಡಿದೆ",
  },
  flagCodes: {
    OVERDUE_BALANCE: "ಬಾಕಿ ಹಣದ ಅವಧಿ ಮೀರಿದೆ",
    UNACCOUNTED_PIECES: "ಲೆಕ್ಕವಿಲ್ಲದ ಪೀಸ್‌ಗಳು",
    REWORK_PENDING: "ಮರುಕೆಲಸ ಬಾಕಿ",
    DISCREPANCY_NOTED: "ವ್ಯತ್ಯಾಸ ದಾಖಲಾಗಿದೆ",
  },
  speakHome: {
    heroMicHeading: "ನಿಮ್ಮ ಕೆಲಸವನ್ನು ನಿಮ್ಮದೇ ಧ್ವನಿಯಲ್ಲಿ ದಾಖಲಿಸಿ",
    heroMicButtonLabel: "ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ",
    quickActionsHeading: "ತ್ವರಿತ ನಮೂದು",
    quickActions: {
      newOrder: "ಹೊಸ ಕೆಲಸದ ಬ್ಯಾಚ್",
      progressExpense: "ಮುಗಿದ ಕೆಲಸ + ವೆಚ್ಚ",
      delivery: "ವಿತರಣೆ ದಾಖಲೆ",
      payment: "ಪಾವತಿ ನಮೂದು",
      expenseTimeNote: "ವೆಚ್ಚ ಅಥವಾ ಸಮಯ",
    },
    createFirstBatch: "ಮೊದಲ ಕೆಲಸದ ಬ್ಯಾಚ್ ಪ್ರಾರಂಭಿಸಿ",
    sampleSection: {
      title: "ಮಾತನಾಡುವ ಮಾದರಿಗಳು",
      disclaimer: "ಪ್ರಯತ್ನಿಸಲು ಮಾದರಿ ವಾಕ್ಯವನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ",
      samples: [
        {
          id: "create_order",
          label: "ಹೊಸ ಬ್ಯಾಚ್",
          transcript: "ಹೊಲಿಗೆ ಕೆಲಸ 100 ಜೊತೆ ಒಂದಕ್ಕೆ 18 ರೂಪಾಯಿ ರಮೇಶ್",
          hint: "ಕೆಲಸದ ವಿಧ, ಸಂಖ್ಯೆ, ದರ ಮತ್ತು ಗುತ್ತಿಗೆದಾರರ ಹೆಸರು",
        },
        {
          id: "progress_expense",
          label: "ಕೆಲಸ ಮತ್ತು ವೆಚ್ಚ",
          transcript: "ಇಂದು 35 ಜೊತೆ ಮುಗಿಸಿದೆ ಮತ್ತು ದಾರಕ್ಕೆ 40 ರೂಪಾಯಿ ಖರ್ಚಾಯಿತು",
          hint: "ಮುಗಿದ ಪೀಸ್‌ಗಳು ಮತ್ತು ದಾರದ ವೆಚ್ಚ",
        },
        {
          id: "delivery",
          label: "ವಿತರಣೆ",
          transcript: "80 ಸ್ವೀಕೃತ 15 ಮರುಕೆಲಸ 5 ಲೆಕ್ಕವಿಲ್ಲ",
          hint: "ಸ್ವೀಕೃತ, ಮರುಕೆಲಸ ಮತ್ತು ಲೆಕ್ಕವಿಲ್ಲದ ಸಂಖ್ಯೆ",
        },
        {
          id: "payment",
          label: "ಪಾವತಿ",
          transcript: "ರಮೇಶ್ ಅವರಿಂದ 1000 ರೂಪಾಯಿ ಪಾವತಿ ಬಂದಿದೆ",
          hint: "ಸ್ವೀಕರಿಸಿದ ಮೊತ್ತ",
        },
      ],
    },
  },
  workPassbook: {
    batchListHeading: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್",
    emptyHeading: "ಇನ್ನೂ ಯಾವುದೇ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳಿಲ್ಲ",
    emptyDescription: "ಧ್ವನಿ ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಬಳಸಿ ನಿಮ್ಮ ಮೊದಲ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆರಂಭಿಸಿ.",
    createBatchCta: "ಹೊಸ ಬ್ಯಾಚ್ ಪ್ರಾರಂಭಿಸಿ",
    actions: {
      inspectBatch: "ಕೆಲಸ ನೋಡಿ",
    },
  },
  earnings: {
    pageHeading: "ಗಳಿಕೆ ಮತ್ತು ವೆಚ್ಚಗಳು",
    zone1Confirmed: {
      heading: "ದೃಢಪಡಿಸಿದ ಗಳಿಕೆ ಮತ್ತು ಪಾವತಿ",
    },
    zone2CostsNet: {
      heading: "ವೆಚ್ಚಗಳು ಮತ್ತು ನಿವ್ವಳ ಆದಾಯ",
    },
    zone3Conditional: {
      heading: "ಷರತ್ತುಬದ್ಧ ಮೌಲ್ಯಗಳು (ದೃಢಪಡದ)",
    },
    activeOrdersBreakdownLink: "ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ವಿವರ ನೋಡಿ",
  },
};

const ML_PASSBOOK_OVERRIDES: DeepPartial<PassbookCopy> = {
  common: {
    activeBatchStripLabel: "സജീവ ബാച്ച്",
    noActiveBatch: "സജീവ ബാച്ച് തിരഞ്ഞെടുത്തിട്ടില്ല",
    switchBatchAction: "ബാച്ച് മാറ്റുക",
    loading: "വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...",
    retry: "വീണ്ടും ശ്രമിക്കുക",
    refresh: "പുതുക്കുക",
    backToPassbook: "വർക്ക് പാസ്ബുക്കിലേക്ക് മടങ്ങുക",
    notSet: "നൽകിയിട്ടില്ല",
    workerReportedBadge: "തൊഴിലാളി രേഖപ്പെടുത്തിയത്",
    demoBadge: "ഡെമോ മോഡ്",
    savedBadge: "സെർവറിൽ സേവ് ചെയ്തു",
    cancel: "റദ്ദാക്കുക",
    close: "അടയ്ക്കുക",
    confirmSave: "സ്ഥിരീകരിച്ച് സേവ് ചെയ്യുക",
    editCorrect: "തിരുത്തുക / മാറ്റുക",
    saving: "പാസ്ബുക്കിലേക്ക് സേവ് ചെയ്യുന്നു...",
    requiredField: "ആവശ്യമാണ്",
    confirmDeleteOrder: "ബാച്ച് ഒഴിവാക്കൽ സ്ഥിരീകരിക്കുക",
    confirmDeleteEvent: "എൻട്രി ഒഴിവാക്കൽ സ്ഥിരീകരിക്കുക",
    cancelDelete: "രേഖ സൂക്ഷിക്കുക",
  },
  workTypes: {
    stitching: "തയ്യൽ (Stitching)",
    hemming: "മടക്കിത്തയ്യൽ (Hemming)",
    packing: "പാക്കിംഗ്",
    beading: "മുത്തു തയ്യൽ (Beading)",
    piecework: "പീസ് വർക്ക്",
  },
  units: {
    pair: "ജോഡി / pair",
    piece: "പീസ് / piece",
    dozen: "ഡസൻ / dozen",
    bundle: "കെട്ട് / bundle",
  },
  paymentKinds: {
    advance: "അഡ്വാൻസ് തുക (Advance)",
    partial: "ഭാഗിക പേയ്‌മെന്റ്",
    final: "മുഴുവൻ തുക",
    refund: "തിരിച്ചടച്ച തുക (Refund)",
  },
  eventKinds: {
    order_created: "പുതിയ വർക്ക് ബാച്ച് തുടങ്ങി",
    progress_added: "തീർത്ത എണ്ണം രേഖപ്പെടുത്തി",
    delivery_classified: "ഡെലിവറി വർഗ്ഗീകരണം രേഖപ്പെടുത്തി",
    payment_received: "തുക ലഭിച്ചു",
    payment_refunded: "തുക തിരികെ നൽകി",
    expense_recorded: "ചെലവ് രേഖപ്പെടുത്തി",
    work_time_recorded: "ജോലി സമയം രേഖപ്പെടുത്തി",
    discrepancy_noted: "വ്യത്യാസം രേഖപ്പെടുത്തി",
    order_amended: "ബാച്ച് വിവരങ്ങൾ തിരുത്തി",
    effective: "കൃത്യം",
    superseded: "തിരുത്തപ്പെട്ടു",
  },
  flagCodes: {
    OVERDUE_BALANCE: "തുക കുടിശ്ശിക",
    UNACCOUNTED_PIECES: "കണക്കിൽപ്പെടാത്ത പീസുകൾ",
    REWORK_PENDING: "റീവർക്ക് ബാക്കി",
    DISCREPANCY_NOTED: "വ്യത്യാസം രേഖപ്പെടുത്തി",
  },
  speakHome: {
    heroMicHeading: "നിങ്ങളുടെ ജോലി സ്വന്തം ശബ്ദത്തിൽ രേഖപ്പെടുത്തുക",
    heroMicButtonLabel: "സംസാരിക്കാൻ ടാപ്പ് ചെയ്യുക",
    quickActionsHeading: "പെട്ടെന്നുള്ള വിവരങ്ങൾ",
    quickActions: {
      newOrder: "പുതിയ വർക്ക് ബാച്ച്",
      progressExpense: "തീർത്ത ജോലി + ചെലവ്",
      delivery: "ഡെലിവറി വിവരങ്ങൾ",
      payment: "പേയ്‌മെന്റ് വിവരങ്ങൾ",
      expenseTimeNote: "ചെലവ് അല്ലെങ്കിൽ സമയം",
    },
    createFirstBatch: "ആദ്യത്തെ വർക്ക് ബാച്ച് തുടങ്ങുക",
    sampleSection: {
      title: "സംസാരിക്കാനുള്ള ഉദാഹരണങ്ങൾ",
      disclaimer: "പരീക്ഷിക്കാൻ ഉദാഹരണത്തിൽ ടാപ്പ് ചെയ്യുക",
      samples: [
        {
          id: "create_order",
          label: "പുതിയ ബാച്ച്",
          transcript: "തയ്യൽ 100 ജോഡി ഒന്നിന് 18 രൂപ രമേഷ്",
          hint: "ജോലി, എണ്ണം, നിരക്ക്, കോൺട്രാക്ടറുടെ പേര്",
        },
        {
          id: "progress_expense",
          label: "ജോലിയും ചെലവും",
          transcript: "ഇന്ന് 35 ജോഡി തീർത്തു നൂലിന് 40 രൂപ ചെലവായി",
          hint: "തീർത്ത എണ്ണവും നൂലിന്റെ ചെലവും",
        },
        {
          id: "delivery",
          label: "ഡെലിവറി",
          transcript: "80 എണ്ണം അംഗീകരിച്ചു 15 മാറ്റിവെച്ചു 5 എണ്ണം കണക്കിലില്ല",
          hint: "അംഗീകരിച്ചതും മാറ്റിവെച്ചതും",
        },
        {
          id: "payment",
          label: "പേയ്‌മെന്റ്",
          transcript: "രമേഷിൽ നിന്ന് 1000 രൂപ ലഭിച്ചു",
          hint: "ലഭിച്ച തുക",
        },
      ],
    },
  },
  workPassbook: {
    batchListHeading: "വർക്ക് പാസ്ബുക്ക്",
    emptyHeading: "ഇതുവരെ വർക്ക് ബാച്ചുകളൊന്നുമില്ല",
    emptyDescription: "ശബ്ദം വഴിയോ താഴെയുള്ള ബട്ടൺ വഴിയോ ആദ്യ ബാച്ച് ആരംഭിക്കുക.",
    createBatchCta: "പുതിയ ബാച്ച് തുടങ്ങുക",
    actions: {
      inspectBatch: "ജോലി കാണുക",
    },
  },
  earnings: {
    pageHeading: "വരുമാനവും ചെലവുകളും",
    zone1Confirmed: {
      heading: "സ്ഥിരീകരിച്ച വരുമാനവും പണവും",
    },
    zone2CostsNet: {
      heading: "ചെലവുകളും യഥാർത്ഥ വരുമാനവും",
    },
    zone3Conditional: {
      heading: "ഉറപ്പിക്കാത്ത തുകകൾ",
    },
    activeOrdersBreakdownLink: "വർക്ക് പാസ്ബുക്കിൽ ബാച്ച് വിവരങ്ങൾ കാണുക",
  },
};

const BASE_PASSBOOK_COPY: Record<"en-IN" | "hi-IN" | "ta-IN", PassbookCopy> = {
  "en-IN": {
    common: {
      activeBatchStripLabel: "Active batch",
      noActiveBatch: "No active batch selected",
      switchBatchAction: "Switch batch",
      loading: "Loading passbook records...",
      retry: "Retry",
      refresh: "Refresh",
      backToPassbook: "Back to Work Passbook",
      notSet: "Not set",
      workerReportedBadge: "Worker-reported",
      demoBadge: "Synthetic Demo",
      savedBadge: "Saved on server",
      cancel: "Cancel",
      close: "Close",
      confirmSave: "Confirm & Save",
      editCorrect: "Edit / Correct",
      saving: "Saving to passbook...",
      requiredField: "Required",
      confirmDeleteOrder: "Confirm delete batch",
      confirmDeleteEvent: "Confirm delete entry",
      cancelDelete: "Keep record",
    },
    workTypes: {
      stitching: "Stitching",
      hemming: "Hemming",
      packing: "Packing",
      beading: "Beading",
      piecework: "Piecework",
    },
    units: {
      pair: "pair",
      piece: "piece",
      dozen: "dozen",
      bundle: "bundle",
    },
    paymentKinds: {
      advance: "Advance",
      partial: "Partial payment",
      final: "Final payment",
      refund: "Refund returned",
    },
    eventKinds: {
      order_created: "Work batch created",
      progress_added: "Completed pieces logged",
      delivery_classified: "Delivery pieces checked",
      payment_received: "Payment received",
      payment_refunded: "Cash refunded",
      expense_recorded: "Material expense logged",
      work_time_recorded: "Work hours logged",
      discrepancy_noted: "Record difference noted",
      order_amended: "Batch details updated",
      effective: "Active record",
      superseded: "Superseded",
    },
    flagCodes: {
      OVERDUE_BALANCE: "Past agreed payment date — unpaid balance",
      UNACCOUNTED_PIECES: "Unaccounted pieces — needs clarification",
      REWORK_PENDING: "Pieces returned for correction / rework",
      DISCREPANCY_NOTED: "Difference noted in your records",
    },
    speakHome: {
      heroMicHeading: "Log piecework & review your passbook",
      heroMicDisabledNotice:
        "Use the browser microphone or type/paste spoken phrases above, or enter work batches anytime through touch controls and the labeled sample inputs below.",
      heroMicButtonLabel: "Use touch entry",
      quickActionsHeading: "Quick shortcuts",
      quickActions: {
        newOrder: "New Work Batch",
        progressExpense: "Progress + Expense",
        delivery: "Delivery Split",
        payment: "Payment / Refund",
        expenseTimeNote: "Expense / Time / Note",
      },
      activeBatchSummaryCta: "View active batch",
      createFirstBatch: "Create your first work batch",
      loadDemoBatchLabel: "Load synthetic Lakshmi sample",
      demoConfirmPrompt:
        "Load the synthetic Lakshmi sample batch (100 pairs @ ₹18, 35+45 completed, ₹40 thread, 80/15/0/5 delivery, ₹1,000 received)? This uses illustrative data only.",
      sampleSection: {
        title: "Sample input — not live speech",
        disclaimer:
          "These buttons send non-live test phrases to /api/voice/parse for structured draft review. Clicking a sample never uses a microphone or simulates live speech recognition.",
        samples: [
          {
            id: "create_order",
            label: "Create 100 pairs @ ₹18",
            transcript: "New order: 100 pairs stitching at ₹18 per pair",
            hint: "Opens a new batch draft (100 pairs × ₹18 = ₹1,800 expected).",
          },
          {
            id: "progress_expense",
            label: "Log 35 pairs + ₹40 thread",
            transcript: "Completed 35 pairs today and spent ₹40 on thread",
            hint: "Creates an atomic bundle: +35 completed pairs and ₹40 thread expense.",
          },
          {
            id: "delivery",
            label: "Classify 80 / 15 / 0 / 5 delivery",
            transcript: "Delivered 100 pairs, 80 accepted, 15 rework, 0 rejected",
            hint: "Splits 100 delivered into 80 accepted, 15 rework, 0 rejected, 5 unaccounted.",
          },
          {
            id: "payment",
            label: "Record ₹1,000 payment",
            transcript: "Received ₹1000 payment",
            hint: "Drafts a ₹1,000 partial payment against the active batch.",
          },
        ],
      },
    },
    draftReview: {
      modeTitles: {
        create: "New Work Entry — Draft Review",
        update: "Update Active Batch — Draft Review",
        correct: "Correct Saved Entry — Draft Review",
      },
      step1Label: "Step 1: Enter Details",
      step2Label: "Step 2: Review & Confirm",
      confirmAction: "Confirm & Save",
      correctAction: "Correct Details",
      cancelAction: "Cancel",
      backToEditAction: "Back to Step 1",
      bundleSummaryHeading: "Entries in this confirmation bundle",
      projectedPreviewHeading: "Projected batch balance after saving",
      warningsHeading: "Please double-check before saving",
      conservationReminder:
        "Physical conservation: Delivered = Accepted + Rework + Rejected + Unaccounted",
      rateVsTotalNote:
        "Enter the rate for 1 unit (for example, ₹18 per pair), not the full batch total.",
      deltaVsCumulativeNote:
        "Today's new work adds to your running count; Cumulative total replaces the total completed so far.",
      optionalDueDateNote:
        "Due dates are optional. Leaving payment due date blank means this batch is never flagged overdue.",
      optionalExpenseBundleNote:
        "Optional: include thread or material spent in the same save. Expenses lower net earned, never contractor balance due.",
      fields: {
        batchOrder: {
          label: "Target work batch",
          help: "Choose which open batch this entry belongs to.",
        },
        workType: {
          label: "Work type",
          help: "Choose the piecework activity (e.g., Stitching, Hemming, Packing).",
          placeholder: "e.g., stitching",
        },
        unit: {
          label: "Unit",
          help: "Units stay exact (no silent ×12 or ×2 conversion).",
        },
        contractorAlias: {
          label: "Contractor / agent name (optional)",
          help: "Personal alias for your own reference only.",
          placeholder: "e.g., Ambur Agent (optional)",
        },
        assignedQty: {
          label: "Assigned quantity",
          help: "Whole number of pieces/pairs given in this batch (1 to 10,00,000).",
          placeholder: "e.g., 100",
        },
        unitRateRupees: {
          label: "Agreed rate per unit (₹)",
          help: "Rate for 1 unit with up to 2 decimal places (e.g., 18 or 18.50), not the whole order value.",
          placeholder: "e.g., 18",
        },
        deliveryDueDateIst: {
          label: "Delivery due date (IST, optional)",
          help: "Optional calendar date (YYYY-MM-DD in IST).",
        },
        paymentDueDateIst: {
          label: "Payment due date (IST, optional)",
          help: "Leave blank if unknown — blank dates are never marked overdue.",
        },
        progressMode: {
          label: "Progress entry type",
          help: "Choose whether this number is new work added now or your total completed so far.",
          deltaOption: "New work completed now (adds to total)",
          cumulativeOption: "Total completed so far (cumulative)",
        },
        progressQty: {
          label: "Completed quantity",
          help: "Whole count within the assigned batch quantity.",
          placeholder: "e.g., 35",
        },
        includeExpenseToggle: "Also log a material expense (e.g., thread) in this save",
        expenseAmountRupees: {
          label: "Expense amount (₹)",
          help: "Up to 2 decimals (e.g., 40 or 40.50). Reduces Net Earned and Net Cash only.",
          placeholder: "e.g., 40",
        },
        expenseNote: {
          label: "Expense item note (optional)",
          help: "Short note such as thread, needles, or transport.",
          placeholder: "e.g., thread / dhaga",
        },
        deliveredQty: {
          label: "Total delivered quantity",
          help: "Total pieces/pairs handed back (must not exceed assigned quantity).",
          placeholder: "e.g., 100",
        },
        acceptedQty: {
          label: "Accepted quantity",
          help: "Pieces accepted by the contractor. Only accepted pieces generate confirmed earnings.",
          placeholder: "e.g., 80",
        },
        reworkQty: {
          label: "Correction / rework quantity",
          help: "Pieces returned for fixing. Potential value stays conditional until accepted.",
          placeholder: "e.g., 15",
        },
        rejectedQty: {
          label: "Rejected quantity",
          help: "Pieces permanently not accepted.",
          placeholder: "e.g., 0",
        },
        unaccountedQty: {
          label: "Unaccounted quantity (auto-remainder)",
          help: "Delivered − (Accepted + Rework + Rejected). Kept neutral for clarification.",
        },
        paymentKind: {
          label: "Payment type",
          help: "Advance, partial, or final count as cash received; Refund records cash returned.",
        },
        paymentAmountRupees: {
          label: "Amount (₹)",
          help: "Positive rupee amount with at most 2 decimals (e.g., 1000 or 250.50).",
          placeholder: "e.g., 1000",
        },
        workDurationMinutes: {
          label: "Working time (minutes)",
          help: "Optional whole minutes worked (used only when calculating hourly income).",
          placeholder: "e.g., 240",
        },
        discrepancyAmountRupees: {
          label: "Noted difference amount (₹, optional)",
          help: "Optional rupee difference you want noted in your records.",
          placeholder: "e.g., 90",
        },
        discrepancyNote: {
          label: "Record note",
          help: "Calm factual note describing what differed according to your records.",
          placeholder: "e.g., 5 pairs unaccounted at handover",
        },
        occurredDateIst: {
          label: "Event date (IST)",
          help: "Optional IST date for period tracking; defaults to today in IST.",
        },
        note: {
          label: "Note (optional)",
          help: "Optional personal passbook note.",
          placeholder: "Optional note",
        },
      },
      validationSubcodes: {
        QUANTITY_CONSERVATION_ERROR:
          "Accepted + Rework + Rejected cannot be more than Delivered. Check the piece counts so every delivered item is accounted for.",
        REFUND_EXCEEDS_RECEIVED:
          "Cash refunded cannot exceed the total confirmed payments received on this batch.",
        PROGRESS_EXCEEDS_ASSIGNED:
          "Completed pieces cannot exceed the assigned quantity on this batch.",
        DECREASED_CUMULATIVE_PROGRESS:
          "Cumulative total completed cannot be lower than pieces already logged. Use Edit / Correct on an earlier entry if a past count was wrong.",
        INVALID_DECIMAL_SCALE:
          "Enter rupees with at most 2 decimal places (for example, 18 or 18.50).",
        OUT_OF_RANGE:
          "Entered quantity or rupee value is outside the allowed safe passbook range.",
      },
      genericValidationError: "Please check the highlighted fields and try again.",
      staleVersionTitle: "This batch was updated elsewhere",
      staleVersionBody:
        "Someone or another tab saved a newer entry on this batch. Refresh the latest batch details and review your draft before saving.",
      refreshOrderAction: "Refresh batch & re-review",
      failedSaveRetainedNote:
        "Not saved yet — your draft details are still kept here so you can fix and retry.",
      savedOnServerPrefix: "Confirmed and saved on server",
      dismissSuccessAction: "Done",
    },
    workPassbook: {
      batchListHeading: "Work Batches",
      activeBadge: "Active",
      emptyHeading: "No work batches recorded yet",
      emptyDescription:
        "Create your first piecework batch or load the synthetic Lakshmi sample to inspect 4-way piece reconciliation and confirmed vs. conditional earnings.",
      createBatchCta: "Create Work Batch",
      loadCanonicalSampleCta: "Load Canonical Lakshmi Sample",
      batchSwitcherTitle: "Choose Active Work Batch",
      batchSwitcherHint:
        "Switching active batch targets future quick entries and summaries to that batch.",
      reconciliationHeading: "4-Way Piece Reconciliation",
      conservationRuleLabel:
        "Delivered = Accepted + Rework + Rejected + Unaccounted",
      buckets: {
        accepted: {
          title: "Accepted",
          subtitle: "Confirmed for earned pay",
        },
        rework: {
          title: "Correction / Rework",
          subtitle: "Returned to fix (conditional)",
        },
        rejected: {
          title: "Rejected",
          subtitle: "Not accepted",
        },
        unaccounted: {
          title: "Unaccounted",
          subtitle: "Needs clarification",
        },
      },
      dueDatesHeading: "Agreed Dates & Status",
      deliveryDueLabel: "Delivery due (IST)",
      paymentDueLabel: "Payment due (IST)",
      notOverdueBlankNote: "No payment due date set — not marked overdue.",
      dueTodayBadge: "Due today",
      overdueBadge: "Past payment due date",
      actions: {
        addProgressExpense: "Add Progress + Expense",
        recordDeliverySplit: "Record Delivery Split",
        correctDeliverySplit: "Correct Delivery Split",
        recordPaymentRefund: "Record Payment / Refund",
        logExpenseTimeNote: "Log Expense / Time / Note",
        sharePreviewReceipt: "Share Preview Receipt",
        deleteBatch: "Delete Batch",
        setActive: "Set Active",
        inspectBatch: "View work",
        newBatch: "New Work Batch",
      },
      eventHistory: {
        heading: "Passbook Event History",
        showSupersededToggle: "Show superseded history",
        correctAction: "Correct",
        deleteAction: "Delete",
        supersededByPrefix: "Superseded by",
        emptyEvents: "No events logged on this batch yet.",
      },
      receiptPreview: {
        receiptTitle: "Worker-Reported Passbook Summary",
        workerReportedDisclaimer:
          "Worker-reported personal record only — not contractor-verified or legal proof.",
        includeExpensesToggle: "Include personal expenses in copied text (off by default)",
        copyReceiptText: "Copy receipt text",
        copiedNotice: "Receipt summary copied to clipboard.",
        copyFailedNotice: "Could not copy automatically — please select and copy the text below.",
        closeAction: "Close",
      },
    },
    earnings: {
      pageHeading: "Earnings & Expenses",
      periodSelector: {
        all: "All time",
        today: "Today (IST)",
        this_month: "This month (IST)",
        custom: "Custom IST range",
        fromDateLabel: "From (IST)",
        toDateLabel: "To (IST)",
        applyRange: "Apply range",
      },
      zone1Confirmed: {
        heading: "Confirmed earnings and payments",
        badge: "Confirmed",
        rule: "Period flow reflects acceptance & payment dates in IST; Outstanding & Advance/Credit show current standing across batches.",
        acceptedEarned: "Accepted Earned",
        received: "Received",
        outstanding: "Outstanding",
        advanceCredit: "Advance / Credit",
      },
      zone2CostsNet: {
        heading: "Expenses and net income",
        expenses: "Expenses",
        expensesRuleNote:
          "Expenses reduce your Net Earned and Net Cash, never the contractor's unpaid balance.",
        netEarned: "Net Earned",
        netCash: "Net Cash",
        effectiveHourlyIncome: "Effective Hourly Income",
        workingHoursNotRecorded: "Working hours not recorded",
        minutesRecordedPrefix: "Based on recorded work time:",
      },
      zone3Conditional: {
        heading: "Conditional values (not confirmed payable)",
        badge: "Conditional — Not Confirmed Income",
        explanation:
          "Potential values depend on future acceptance or clarification and are never summed into Confirmed Earned or Outstanding.",
        orderPotentialValue: "Order Potential Value",
        reworkConditionalPotential: "Rework Conditional Potential",
        unaccountedPotential: "Unaccounted Potential",
      },
      activeOrdersBreakdownLink: "View per-batch breakdown in Work Passbook",
    },
    settings: {
      syntheticDemoCard: {
        heading: "Synthetic Demo Workspace",
        description:
          "Load the illustrative Lakshmi dataset or clear the workspace back to an empty passbook. Startup never overwrites your saved entries automatically.",
        loadCanonicalDemoBtn: "Load Canonical Lakshmi Demo",
        resetEmptyBtn: "Reset to Empty Workspace",
        confirmResetMessage:
          "Confirm workspace reset? Existing synthetic demo entries in this local passbook will be replaced.",
        lastResetSuccess: "Workspace reset completed.",
      },
      privacyNoAutoplay: {
        heading: "Privacy & Audio Playback Control",
        notice:
          "Private balances never autoplay on screen load. Records remain locally in SQLite inside this container with worker-controlled deletion.",
      },
      languageCoverage: {
        heading: "Supported Languages (6 Locales)",
        notice:
          "Available in English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, and മലയാളം. Browser speech recognition and playback support depend on your device.",
      },
      diagnostics: {
        heading: "Server Diagnostics & Capabilities",
        subtitle: "Live read-only readiness from /api/health and /api/capabilities",
      },
    },
  },

  "hi-IN": {
    common: {
      activeBatchStripLabel: "सक्रिय बैच",
      noActiveBatch: "कोई सक्रिय बैच चुना नहीं गया",
      switchBatchAction: "बैच बदलें",
      loading: "पासबुक रिकॉर्ड लोड हो रहे हैं...",
      retry: "फिर कोशिश करें",
      refresh: "ताज़ा करें",
      backToPassbook: "काम पासबुक पर लौटें",
      notSet: "सेट नहीं",
      workerReportedBadge: "कारीगर द्वारा दर्ज",
      demoBadge: "सिंथेटिक डेमो",
      savedBadge: "सर्वर पर सेव",
      cancel: "रद्द करें",
      close: "बंद करें",
      confirmSave: "पुष्टि करें और सेव करें",
      editCorrect: "सुधारें / बदलें",
      saving: "पासबुक में सेव हो रहा है...",
      requiredField: "ज़रूरी",
      confirmDeleteOrder: "बैच हटाने की पुष्टि करें",
      confirmDeleteEvent: "एंट्री हटाने की पुष्टि करें",
      cancelDelete: "रिकॉर्ड रखें",
    },
    workTypes: {
      stitching: "सिलाई (Stitching)",
      hemming: "हेमिंग / तुरपाई",
      packing: "पैकिंग",
      beading: "मोती / जरी काम",
      piecework: "पीस-रेट काम",
    },
    units: {
      pair: "जोड़ी / pair",
      piece: "नग / piece",
      dozen: "दर्जन / dozen",
      bundle: "बंडल / bundle",
    },
    paymentKinds: {
      advance: "एडवांस (पेशगी)",
      partial: "आंशिक भुगतान",
      final: "अंतिम भुगतान",
      refund: "वापस दिया पैसा (रिफ़ंड)",
    },
    eventKinds: {
      order_created: "नया काम बैच बना",
      progress_added: "तैयार पीस दर्ज हुए",
      delivery_classified: "डिलीवरी पीस मिलान हुआ",
      payment_received: "भुगतान मिला",
      payment_refunded: "पैसा वापस दिया",
      expense_recorded: "सामान / धागा खर्च दर्ज",
      work_time_recorded: "काम का समय दर्ज",
      discrepancy_noted: "हिसाब में अंतर नोट हुआ",
      order_amended: "बैच विवरण बदला गया",
      effective: "सक्रिय रिकॉर्ड",
      superseded: "पुराना (बदला गया)",
    },
    flagCodes: {
      OVERDUE_BALANCE: "तय तारीख निकल चुकी है — बकाया राशि बाकी",
      UNACCOUNTED_PIECES: "हिसाब-बाकी पीस — स्पष्टीकरण ज़रूरी",
      REWORK_PENDING: "सुधार / रीवर्क के लिए लौटाए गए पीस",
      DISCREPANCY_NOTED: "आपके रिकॉर्ड में अंतर दर्ज है",
    },
    speakHome: {
      heroMicHeading: "काम दर्ज करें और पासबुक देखें",
      heroMicDisabledNotice:
        "ऊपर माइक या टाइप करके बोलें, या नीचे दिए गए टच बटन और लेबल किए हुए नमूना वाक्यों से हर एंट्री बिना किसी API कुंजी के दर्ज करें।",
      heroMicButtonLabel: "टच से दर्ज करें",
      quickActionsHeading: "तुरंत टच एंट्री",
      quickActions: {
        newOrder: "नया काम बैच",
        progressExpense: "प्रगति + धागा खर्च",
        delivery: "डिलीवरी मिलान",
        payment: "भुगतान / रिफ़ंड",
        expenseTimeNote: "खर्च / समय / नोट",
      },
      activeBatchSummaryCta: "सक्रिय बैच खोलें",
      createFirstBatch: "अपना पहला काम बैच बनाएँ",
      loadDemoBatchLabel: "लक्ष्मी सिंथेटिक सैंपल लोड करें",
      demoConfirmPrompt:
        "क्या आप सिंथेटिक लक्ष्मी सैंपल बैच लोड करना चाहते हैं (100 जोड़ी @ ₹18, 35+45 पूरे, ₹40 धागा, 80/15/0/5 डिलीवरी, ₹1,000 मिले)? यह केवल उदाहरण डेटा है।",
      sampleSection: {
        title: "नमूना इनपुट — लाइव आवाज़ नहीं (Sample input — not live speech)",
        disclaimer:
          "ये बटन लाइव माइक नहीं चलाते — ये केवल पहले से लिखे परीक्षण वाक्य /api/voice/parse पर भेजते हैं ताकि आप ड्राफ्ट रिव्यू जांच सकें।",
        samples: [
          {
            id: "create_order",
            label: "100 जोड़ी @ ₹18 नया बैच बनाएँ",
            transcript: "Mujhe 100 jodi silai mili hai 18 rupaye prati jodi",
            hint: "नए बैच का ड्राफ्ट खोलता है (100 जोड़ी × ₹18 = ₹1,800 अनुमानित)।",
          },
          {
            id: "progress_expense",
            label: "35 जोड़ी + ₹40 धागा दर्ज करें",
            transcript: "Aaj 35 jodi complete ki aur dhage ke liye 40 rupaye kharch hue",
            hint: "एक साथ सेव होगा: +35 तैयार जोड़ी और ₹40 धागा खर्च।",
          },
          {
            id: "delivery",
            label: "80 / 15 / 0 / 5 डिलीवरी मिलान",
            transcript: "100 jodi de di: 80 accept, 15 correction, 0 reject",
            hint: "100 में से 80 स्वीकृत, 15 सुधार, 0 अस्वीकृत, 5 हिसाब-बाकी दिखाता है।",
          },
          {
            id: "payment",
            label: "₹1,000 भुगतान दर्ज करें",
            transcript: "1000 rupaye payment mile",
            hint: "सक्रिय बैच पर ₹1,000 प्राप्त भुगतान का ड्राफ्ट बनाता है।",
          },
        ],
      },
    },
    draftReview: {
      modeTitles: {
        create: "नई काम एंट्री — ड्राफ्ट जांच",
        update: "सक्रिय बैच अपडेट — ड्राफ्ट जांच",
        correct: "पुरानी एंट्री सुधारें — ड्राफ्ट जांच",
      },
      step1Label: "चरण 1: विवरण भरें",
      step2Label: "चरण 2: जांचें और पुष्टि करें",
      confirmAction: "पुष्टि करें और सेव करें",
      correctAction: "विवरण सुधारें",
      cancelAction: "रद्द करें",
      backToEditAction: "चरण 1 पर लौटें",
      bundleSummaryHeading: "इस पुष्टि बंडल की एंट्रियाँ",
      projectedPreviewHeading: "सेव करने के बाद अनुमानित बैच हिसाब",
      warningsHeading: "सेव करने से पहले ध्यान से जांचें",
      conservationReminder:
        "भौतिक मिलान नियम: दिए गए पीस = स्वीकृत + सुधार + अस्वीकृत + हिसाब-बाकी",
      rateVsTotalNote:
        "यहाँ 1 इकाई (1 जोड़ी या 1 नग) का रेट लिखें (जैसे ₹18), पूरे बैच की कुल कीमत नहीं।",
      deltaVsCumulativeNote:
        "'आज का नया काम' पुरानी गिनती में जुड़ता है; 'अब तक कुल तैयार' कुल गिनती को बदलता है।",
      optionalDueDateNote:
        "तारीख भरना वैकल्पिक है। भुगतान तारीख खाली होने पर बैच कभी ओवरड्यू नहीं दिखेगा।",
      optionalExpenseBundleNote:
        "वैकल्पिक: इसी सेव में धागा या सामान का खर्च जोड़ें। खर्च शुद्ध कमाई घटाता है, ठेकेदार का बकाया नहीं।",
      fields: {
        batchOrder: {
          label: "लक्ष्य काम बैच",
          help: "चुनें कि यह एंट्री किस चालू बैच के लिए है।",
        },
        workType: {
          label: "काम का प्रकार",
          help: "काम चुनें (जैसे सिलाई, हेमिंग, पैकिंग)।",
          placeholder: "जैसे stitching",
        },
        unit: {
          label: "इकाई (Unit)",
          help: "इकाइयाँ जैसी हैं वैसी ही रहती हैं (अपने-आप ×12 या ×2 बदलाव नहीं होता)।",
        },
        contractorAlias: {
          label: "ठेकेदार / एजेंट का नाम (वैकल्पिक)",
          help: "केवल आपकी अपनी याददाश्त के लिए उपनाम।",
          placeholder: "जैसे अम्बूर एजेंट (वैकल्पिक)",
        },
        assignedQty: {
          label: "मिला हुआ कुल काम",
          help: "इस बैच में मिली पूरी संख्या (1 से 10,00,000 के बीच)।",
          placeholder: "जैसे 100",
        },
        unitRateRupees: {
          label: "तय रेट प्रति इकाई (₹)",
          help: "1 जोड़ी/नग का रेट (अधिकतम 2 दशमलव, जैसे 18 या 18.50), कुल कीमत नहीं।",
          placeholder: "जैसे 18",
        },
        deliveryDueDateIst: {
          label: "डिलीवरी की तारीख (IST, वैकल्पिक)",
          help: "वैकल्पिक कैलेंडर तारीख (YYYY-MM-DD)।",
        },
        paymentDueDateIst: {
          label: "भुगतान की तारीख (IST, वैकल्पिक)",
          help: "अनिश्चित हो तो खाली छोड़ें — खाली तारीख पर ओवरड्यू नहीं दिखता।",
        },
        progressMode: {
          label: "प्रगति दर्ज करने का तरीका",
          help: "बताएँ कि यह संख्या आज का नया काम है या अब तक का कुल काम।",
          deltaOption: "नया काम (पहले वाली गिनती में जुड़ेगा)",
          cumulativeOption: "अब तक कुल तैयार (कुल गिनती)",
        },
        progressQty: {
          label: "तैयार संख्या",
          help: "दिए गए काम के भीतर पूर्ण संख्या दर्ज करें।",
          placeholder: "जैसे 35",
        },
        includeExpenseToggle: "इसी के साथ धागा / सामान का खर्च भी जोड़ें",
        expenseAmountRupees: {
          label: "खर्च राशि (₹)",
          help: "अधिकतम 2 दशमलव (जैसे 40 या 40.50)। यह केवल शुद्ध कमाई और शुद्ध नकद घटाता है।",
          placeholder: "जैसे 40",
        },
        expenseNote: {
          label: "खर्च विवरण (वैकल्पिक)",
          help: "जैसे धागा, सुई या आना-जाना।",
          placeholder: "जैसे धागा / dhaga",
        },
        deliveredQty: {
          label: "कुल दिए गए पीस (डिलीवर)",
          help: "वापस सौंपे गए कुल पीस (मिले हुए काम से अधिक नहीं)।",
          placeholder: "जैसे 100",
        },
        acceptedQty: {
          label: "स्वीकृत पीस (Accepted)",
          help: "पास हुए पीस। केवल स्वीकृत पीस से ही पक्की कमाई बनती है।",
          placeholder: "जैसे 80",
        },
        reworkQty: {
          label: "सुधार / रीवर्क पीस",
          help: "ठीक करने के लिए लौटाए गए पीस। इनकी संभावित रकम पक्की कमाई नहीं मानी जाती।",
          placeholder: "जैसे 15",
        },
        rejectedQty: {
          label: "अस्वीकृत पीस (Rejected)",
          help: "स्थायी रूप से अस्वीकृत पीस।",
          placeholder: "जैसे 0",
        },
        unaccountedQty: {
          label: "हिसाब-बाकी पीस (अपने-आप शेष)",
          help: "डिलीवर − (स्वीकृत + सुधार + अस्वीकृत)। स्पष्टीकरण के लिए अलग दिखता है।",
        },
        paymentKind: {
          label: "भुगतान का प्रकार",
          help: "एडवांस, आंशिक या अंतिम को प्राप्त पैसे में गिना जाता है; रिफ़ंड लौटाया पैसा है।",
        },
        paymentAmountRupees: {
          label: "राशि (₹)",
          help: "सकारात्मक राशि अधिकतम 2 दशमलव के साथ (जैसे 1000 या 250.50)।",
          placeholder: "जैसे 1000",
        },
        workDurationMinutes: {
          label: "काम का समय (मिनट)",
          help: "वैकल्पिक पूरे मिनट (प्रति घंटा कमाई निकालने के लिए)।",
          placeholder: "जैसे 240",
        },
        discrepancyAmountRupees: {
          label: "अंतर राशि (₹, वैकल्पिक)",
          help: "यदि कोई रकम का अंतर नोट करना हो तो लिखें।",
          placeholder: "जैसे 90",
        },
        discrepancyNote: {
          label: "रिकॉर्ड नोट",
          help: "तथ्य के अनुसार शांत शब्दों में लिखें कि आपके रिकॉर्ड से क्या अलग था।",
          placeholder: "जैसे 5 जोड़ी का हिसाब स्पष्ट होना बाकी",
        },
        occurredDateIst: {
          label: "एंट्री की तारीख (IST)",
          help: "वैकल्पिक IST तारीख; खाली रहने पर आज की IST तारीख लगेगी।",
        },
        note: {
          label: "नोट (वैकल्पिक)",
          help: "वैकल्पिक निजी पासबुक नोट।",
          placeholder: "वैकल्पिक नोट",
        },
      },
      validationSubcodes: {
        QUANTITY_CONSERVATION_ERROR:
          "स्वीकृत + सुधार + अस्वीकृत की गिनती डिलीवर किए गए पीस से ज़्यादा नहीं हो सकती। संख्या फिर जांचें।",
        REFUND_EXCEEDS_RECEIVED:
          "वापस किया गया पैसा (रिफ़ंड) इस बैच पर मिले कुल पक्के भुगतान से ज़्यादा नहीं हो सकता।",
        PROGRESS_EXCEEDS_ASSIGNED:
          "तैयार पीस की गिनती इस बैच में मिले कुल काम से ज़्यादा नहीं हो सकती।",
        DECREASED_CUMULATIVE_PROGRESS:
          "अब तक का कुल तैयार काम पहले से दर्ज गिनती से कम नहीं हो सकता। पुरानी गलती ठीक करने के लिए 'सुधारें' का उपयोग करें।",
        INVALID_DECIMAL_SCALE:
          "रुपये अधिक से अधिक 2 दशमलव तक ही लिखें (जैसे 18 या 18.50)।",
        OUT_OF_RANGE:
          "लिखी गई संख्या या राशि पासबुक की सुरक्षित सीमा से बाहर है।",
      },
      genericValidationError: "कृपया चिह्नित किए गए फ़ील्ड जांचकर फिर से प्रयास करें।",
      staleVersionTitle: "यह बैच दूसरी जगह अपडेट हो गया है",
      staleVersionBody:
        "किसी अन्य टैब या डिवाइस से इस बैच में नई एंट्री सेव हो चुकी है। सेव करने से पहले ताज़ा विवरण लोड करके फिर से जांचें।",
      refreshOrderAction: "बैच ताज़ा करें और जांचें",
      failedSaveRetainedNote:
        "अभी सेव नहीं हुआ — आपका भरा हुआ ड्राफ्ट सुरक्षित है, आप ठीक करके फिर से कोशिश कर सकते हैं।",
      savedOnServerPrefix: "सर्वर पर पुष्टि के साथ सेव हो गया",
      dismissSuccessAction: "ठीक है",
    },
    workPassbook: {
      batchListHeading: "काम के बैच",
      activeBadge: "सक्रिय",
      emptyHeading: "अभी कोई काम बैच दर्ज नहीं है",
      emptyDescription:
        "अपना पहला पीस-रेट बैच बनाएँ या 4-तरफ़ा पीस मिलान और पक्की बनाम संभावित कमाई देखने के लिए लक्ष्मी सैंपल लोड करें।",
      createBatchCta: "नया काम बैच बनाएँ",
      loadCanonicalSampleCta: "लक्ष्मी सिंथेटिक सैंपल लोड करें",
      batchSwitcherTitle: "सक्रिय काम बैच चुनें",
      batchSwitcherHint:
        "सक्रिय बैच बदलने पर आगे की तुरंत एंट्रियाँ और हिसाब उसी बैच में जुड़ेंगे।",
      reconciliationHeading: "4-तरफ़ा पीस मिलान",
      conservationRuleLabel: "डिलीवर = स्वीकृत + सुधार + अस्वीकृत + हिसाब-बाकी",
      buckets: {
        accepted: {
          title: "स्वीकृत",
          subtitle: "पक्की कमाई में गिने गए",
        },
        rework: {
          title: "सुधार / रीवर्क",
          subtitle: "ठीक करने को लौटाए (संभावित)",
        },
        rejected: {
          title: "अस्वीकृत",
          subtitle: "स्वीकार नहीं हुए",
        },
        unaccounted: {
          title: "हिसाब-बाकी",
          subtitle: "स्पष्टीकरण ज़रूरी",
        },
      },
      dueDatesHeading: "तय तारीखें और स्थिति",
      deliveryDueLabel: "डिलीवरी तारीख (IST)",
      paymentDueLabel: "भुगतान तारीख (IST)",
      notOverdueBlankNote: "भुगतान तारीख तय नहीं — ओवरड्यू नहीं माना जाएगा।",
      dueTodayBadge: "आज देय",
      overdueBadge: "भुगतान तारीख निकल चुकी है",
      actions: {
        addProgressExpense: "प्रगति + खर्च जोड़ें",
        recordDeliverySplit: "डिलीवरी मिलान दर्ज करें",
        correctDeliverySplit: "डिलीवरी मिलान सुधारें",
        recordPaymentRefund: "भुगतान / रिफ़ंड दर्ज करें",
        logExpenseTimeNote: "खर्च / समय / नोट दर्ज करें",
        sharePreviewReceipt: "रसीद प्रीव्यू शेयर करें",
        deleteBatch: "बैच हटाएँ",
        setActive: "सक्रिय बनाएँ",
        inspectBatch: "काम देखें",
        newBatch: "नया काम बैच",
      },
      eventHistory: {
        heading: "पासबुक एंट्री इतिहास",
        showSupersededToggle: "बदला गया पुराना इतिहास दिखाएँ",
        correctAction: "सुधारें",
        deleteAction: "हटाएँ",
        supersededByPrefix: "इस एंट्री से बदला गया:",
        emptyEvents: "इस बैच में अभी कोई एंट्री दर्ज नहीं है।",
      },
      receiptPreview: {
        receiptTitle: "कारीगर द्वारा दर्ज पासबुक सार",
        workerReportedDisclaimer:
          "यह केवल कारीगर का निजी रिकॉर्ड है — ठेकेदार द्वारा सत्यापित या कानूनी प्रमाण नहीं।",
        includeExpensesToggle: "कॉपी टेक्स्ट में निजी खर्च शामिल करें (डिफ़ॉल्ट बंद)",
        copyReceiptText: "रसीद टेक्स्ट कॉपी करें",
        copiedNotice: "रसीद सार क्लिपबोर्ड पर कॉपी हो गया।",
        copyFailedNotice: "अपने-आप कॉपी नहीं हो सका — कृपया नीचे दिया टेक्स्ट चुनकर कॉपी करें।",
        closeAction: "बंद करें",
      },
    },
    earnings: {
      pageHeading: "कमाई और खर्च",
      periodSelector: {
        all: "पूरा समय",
        today: "आज (IST)",
        this_month: "इस महीने (IST)",
        custom: "कस्टम IST अवधि",
        fromDateLabel: "से (IST)",
        toDateLabel: "तक (IST)",
        applyRange: "अवधि लागू करें",
      },
      zone1Confirmed: {
        heading: "पक्की कमाई और भुगतान",
        badge: "पक्का",
        rule: "अवधि की रकम IST स्वीकृति व भुगतान तारीख से दिखती है; बाकी व एडवांस/क्रेडिट सभी बैचों का वर्तमान शेष दिखाते हैं।",
        acceptedEarned: "स्वीकृत कमाई",
        received: "मिला पैसा",
        outstanding: "बाकी पैसा",
        advanceCredit: "एडवांस / क्रेडिट",
      },
      zone2CostsNet: {
        heading: "खर्च और शुद्ध कमाई",
        expenses: "खर्च (धागा/सामान)",
        expensesRuleNote:
          "खर्च आपकी शुद्ध कमाई और शुद्ध नकद घटाता है, ठेकेदार के बकाया को नहीं।",
        netEarned: "शुद्ध कमाई",
        netCash: "शुद्ध नकद",
        effectiveHourlyIncome: "प्रति घंटा औसत कमाई",
        workingHoursNotRecorded: "काम के घंटे दर्ज नहीं हैं",
        minutesRecordedPrefix: "दर्ज समय के आधार पर:",
      },
      zone3Conditional: {
        heading: "शर्ती मूल्य (पक्की कमाई नहीं)",
        badge: "सशर्त — पक्की कमाई नहीं",
        explanation:
          "यह रकम भविष्य की स्वीकृति या मिलान पर निर्भर है और पक्की कमाई या बकाया में कभी नहीं जोड़ी जाती।",
        orderPotentialValue: "पूरे बैच का संभावित मूल्य",
        reworkConditionalPotential: "सुधार पीस की संभावित रकम",
        unaccountedPotential: "हिसाब-बाकी पीस का मूल्य",
      },
      activeOrdersBreakdownLink: "काम पासबुक में हर बैच का हिसाब देखें",
    },
    settings: {
      syntheticDemoCard: {
        heading: "सिंथेटिक डेमो कार्यक्षेत्र",
        description:
          "उदाहरण के लिए लक्ष्मी डेमो डेटा लोड करें या पासबुक को फिर से खाली करें। ऐप शुरू होते समय आपका सेव डेटा अपने-आप कभी नहीं मिटता।",
        loadCanonicalDemoBtn: "लक्ष्मी डेमो डेटा लोड करें",
        resetEmptyBtn: "खाली पासबुक पर रीसेट करें",
        confirmResetMessage:
          "क्या कार्यक्षेत्र रीसेट करना है? इस स्थानीय पासबुक का मौजूदा डेमो डेटा बदल दिया जाएगा।",
        lastResetSuccess: "कार्यक्षेत्र रीसेट पूरा हुआ।",
      },
      privacyNoAutoplay: {
        heading: "गोपनीयता और ऑडियो नियंत्रण",
        notice:
          "स्क्रीन खुलने पर निजी कमाई या बैलेंस अपने-आप कभी बोलकर नहीं सुनाया जाता। डेटा कंटेनर के स्थानीय SQLite में रहता है और आप जब चाहें हटा सकते हैं।",
      },
      languageCoverage: {
        heading: "सक्रिय भाषाएँ (6 भाषाएँ)",
        notice:
          "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, और മലയാളം में उपलब्ध। आवाज़ की पहचान आपके फ़ोन की भाषा सहायता पर निर्भर करती है।",
      },
      diagnostics: {
        heading: "सर्वर स्वास्थ्य और क्षमता जांच",
        subtitle: "/api/health और /api/capabilities से सीधी read-only स्थिति",
      },
    },
  },

  "ta-IN": {
    common: {
      activeBatchStripLabel: "செயலில் உள்ள தொகுப்பு",
      noActiveBatch: "செயலில் உள்ள தொகுப்பு தேர்ந்தெடுக்கப்படவில்லை",
      switchBatchAction: "தொகுப்பை மாற்று",
      loading: "பாஸ்புக் பதிவுகள் ஏற்றப்படுகின்றன...",
      retry: "மீண்டும் முயல்க",
      refresh: "புதுப்பி",
      backToPassbook: "வேலைப் பாஸ்புக்கிற்குத் திரும்புக",
      notSet: "அமைக்கப்படவில்லை",
      workerReportedBadge: "தொழிலாளி பதிவு செய்தது",
      demoBadge: "மாதிரி சோதனை",
      savedBadge: "சேவையகத்தில் சேமிக்கப்பட்டது",
      cancel: "ரத்து செய்",
      close: "மூடு",
      confirmSave: "உறுதிசெய்து சேமி",
      editCorrect: "திருத்து / மாற்று",
      saving: "பாஸ்புக்கில் சேமிக்கப்படுகிறது...",
      requiredField: "தேவையானது",
      confirmDeleteOrder: "தொகுப்பை நீக்க உறுதிசெய்",
      confirmDeleteEvent: "பதிவை நீக்க உறுதிசெய்",
      cancelDelete: "பதிவை வைத்திரு",
    },
    workTypes: {
      stitching: "தையல் (Stitching)",
      hemming: "ஓரத்தையல் / ஹெம்மிங்",
      packing: "பேக்கிங்",
      beading: "பாசி / எம்பிராய்டரி வேலை",
      piecework: "எண்ணிக்கை வேலை",
    },
    units: {
      pair: "ஜோடி / pair",
      piece: "உருப்படி / piece",
      dozen: "டஜன் / dozen",
      bundle: "கட்டு / bundle",
    },
    paymentKinds: {
      advance: "முன்பணம் (Advance)",
      partial: "பகுதி பணம்",
      final: "இறுதிப் பணம்",
      refund: "திருப்பித் தந்த பணம் (Refund)",
    },
    eventKinds: {
      order_created: "புதிய வேலைத் தொகுப்பு தொடங்கியது",
      progress_added: "முடிந்த எண்ணிக்கை பதிவு",
      delivery_classified: "வழங்கிய எண்ணிக்கை சரிபார்ப்பு",
      payment_received: "பணம் பெற்றது",
      payment_refunded: "பணம் திருப்பித் தந்தது",
      expense_recorded: "பொருள் / நூல் செலவு பதிவு",
      work_time_recorded: "வேலை நேரம் பதிவு",
      discrepancy_noted: "கணக்கு வேறுபாடு குறிப்பு",
      order_amended: "தொகுப்பு விவரம் மாற்றப்பட்டது",
      effective: "நடப்பு பதிவு",
      superseded: "மாற்றப்பட்ட பழைய பதிவு",
    },
    flagCodes: {
      OVERDUE_BALANCE: "ஒப்புக்கொண்ட பணத் தேதி கடந்துள்ளது — நிலுவைத் தொகை உள்ளது",
      UNACCOUNTED_PIECES: "கணக்கில் சேராத உருப்படிகள் — தெளிவுபடுத்தல் தேவை",
      REWORK_PENDING: "திருத்தத்திற்காகத் திரும்பி வந்த உருப்படிகள்",
      DISCREPANCY_NOTED: "உங்கள் பதிவுகளில் வேறுபாடு குறிக்கப்பட்டுள்ளது",
    },
    speakHome: {
      heroMicHeading: "வேலையைப் பதிவு செய்து பாஸ்புக்கைச் சரிபார்க்கவும்",
      heroMicDisabledNotice:
        "மேலே உலாவி மைக்ரோஃபோன் அல்லது தட்டச்சு வழியாகப் பேசலாம்; அல்லது கீழே உள்ள தொடு உள்ளீடு மற்றும் பெயரிடப்பட்ட மாதிரி வாக்கியங்களைப் பயன்படுத்தலாம்.",
      heroMicButtonLabel: "தொடு உள்ளீட்டைப் பயன்படுத்துக",
      quickActionsHeading: "விரைவு தொடு பதிவுகள்",
      quickActions: {
        newOrder: "புதிய வேலைத் தொகுப்பு",
        progressExpense: "முன்னேற்றம் + செலவு",
        delivery: "வழங்கல் பிரிவு",
        payment: "பணம் / திருப்பம்",
        expenseTimeNote: "செலவு / நேரம் / குறிப்பு",
      },
      activeBatchSummaryCta: "நடப்பு தொகுப்பைத் திறக்கவும்",
      createFirstBatch: "உங்கள் முதல் வேலைத் தொகுப்பை உருவாக்கவும்",
      loadDemoBatchLabel: "லட்சுமி மாதிரித் தொகுப்பை ஏற்றுக",
      demoConfirmPrompt:
        "மாதிரி லட்சுமி தொகுப்பை ஏற்றவா (100 ஜோடி @ ₹18, 35+45 முடிந்தது, ₹40 நூல், 80/15/0/5 வழங்கல், ₹1,000 பெற்றது)? இது சோதனைத் தரவு மட்டுமே.",
      sampleSection: {
        title: "மாதிரி உள்ளீடு — நேரடி பேச்சு அல்ல (Sample input — not live speech)",
        disclaimer:
          "இந்தப் பொத்தான்கள் நேரடி மைக்ரோஃபோனை இயக்காது — வரைவு மதிப்பாய்வுக்காக /api/voice/parse-க்கு சோதனை வாக்கியங்களை மட்டுமே அனுப்பும்.",
        samples: [
          {
            id: "create_order",
            label: "100 ஜோடி @ ₹18 புதிய தொகுப்பு",
            transcript: "New order: 100 pairs stitching at ₹18 per pair",
            hint: "புதிய தொகுப்பு வரைவைத் திறக்கும் (100 ஜோடி × ₹18 = ₹1,800 எதிர்பார்க்கப்படுவது).",
          },
          {
            id: "progress_expense",
            label: "35 ஜோடி + ₹40 நூல் பதிவு",
            transcript: "Completed 35 pairs today and spent ₹40 on thread",
            hint: "ஒரே சேமிப்பில் +35 முடிந்த ஜோடிகளும் ₹40 நூல் செலவும் பதிவாகும்.",
          },
          {
            id: "delivery",
            label: "80 / 15 / 0 / 5 வழங்கல் பிரிவு",
            transcript: "Delivered 100 pairs, 80 accepted, 15 rework, 0 rejected",
            hint: "100-இல் 80 ஏற்பு, 15 திருத்தம், 0 நிராகரிப்பு, 5 கணக்கில் சேராதது எனப் பிரிக்கும்.",
          },
          {
            id: "payment",
            label: "₹1,000 பணம் பெற்றதைப் பதிவு செய்",
            transcript: "Received ₹1000 payment",
            hint: "நடப்பு தொகுப்பில் ₹1,000 பெற்ற பண வரைவைத் திறக்கும்.",
          },
        ],
      },
    },
    draftReview: {
      modeTitles: {
        create: "புதிய வேலைப் பதிவு — வரைவு சரிபார்ப்பு",
        update: "நடப்பு தொகுப்பு புதுப்பிப்பு — வரைவு சரிபார்ப்பு",
        correct: "சேமித்த பதிவைத் திருத்து — வரைவு சரிபார்ப்பு",
      },
      step1Label: "படி 1: விவரங்களை உள்ளிடவும்",
      step2Label: "படி 2: சரிபார்த்து உறுதிப்படுத்தவும்",
      confirmAction: "உறுதிசெய்து சேமி",
      correctAction: "விவரங்களைத் திருத்து",
      cancelAction: "ரத்து செய்",
      backToEditAction: "படி 1-க்குத் திரும்புக",
      bundleSummaryHeading: "இந்த உறுதிப்படுத்தலில் உள்ள பதிவுகள்",
      projectedPreviewHeading: "சேமித்த பின் மதிப்பிடப்பட்ட தொகுப்பு நிலை",
      warningsHeading: "சேமிக்கும் முன் கவனமாகச் சரிபார்க்கவும்",
      conservationReminder:
        "எண்ணிக்கை விதி: வழங்கியது = ஏற்றது + திருத்தம் + நிராகரித்தது + கணக்கில் சேராதது",
      rateVsTotalNote:
        "முழு தொகுப்பு மதிப்பை அல்லாமல் 1 அலகின் வீதத்தை மட்டும் (எ.கா. ₹18) உள்ளிடவும்.",
      deltaVsCumulativeNote:
        "'இன்றைய புதிய வேலை' பழைய எண்ணிக்கையுடன் கூடும்; 'இதுவரை முடிந்த மொத்தம்' மொத்த எண்ணிக்கையை மாற்றும்.",
      optionalDueDateNote:
        "கெடுத் தேதிகள் விருப்பமானவை. பணத் தேதி காலியாக இருந்தால் நிலுவை தாமதமாகக் காட்டப்படாது.",
      optionalExpenseBundleNote:
        "விருப்பமானது: இதே சேமிப்பில் நூல்/பொருள் செலவைச் சேர்க்கலாம். செலவு நிகர வருமானத்தை மட்டுமே குறைக்கும்; ஒப்பந்ததாரர் நிலுவையைக் குறைக்காது.",
      fields: {
        batchOrder: {
          label: "இலக்கு வேலைத் தொகுப்பு",
          help: "இந்தப் பதிவு எந்தத் தொகுப்பிற்கு உரியது என்பதைத் தேர்ந்தெடுக்கவும்.",
        },
        workType: {
          label: "வேலை வகை",
          help: "வேலை வகையைத் தேர்ந்தெடுக்கவும் (தையல், ஹெம்மிங், பேக்கிங் போன்றவை).",
          placeholder: "எ.கா. stitching",
        },
        unit: {
          label: "அலகு (Unit)",
          help: "அலகுகள் மாற்றமின்றி அப்படியே இருக்கும் (தானியங்கி ×12 / ×2 மாற்றம் இல்லை).",
        },
        contractorAlias: {
          label: "ஒப்பந்ததாரர் / ஏஜெண்ட் பெயர் (விருப்பம்)",
          help: "உங்கள் நினைவிற்கான தனிப்பட்ட பெயர் மட்டுமே.",
          placeholder: "எ.கா. ஆம்பூர் ஏஜெண்ட் (விருப்பம்)",
        },
        assignedQty: {
          label: "கொடுக்கப்பட்ட மொத்த எண்ணிக்கை",
          help: "இந்தத் தொகுப்பில் கொடுக்கப்பட்ட முழு எண்ணிக்கை (1 முதல் 10,00,000 வரை).",
          placeholder: "எ.கா. 100",
        },
        unitRateRupees: {
          label: "ஒரு அலகிற்கான வீதம் (₹)",
          help: "1 ஜோடி/உருப்படிக்கான வீதம் (அதிகபட்சம் 2 தசமம், எ.கா. 18 அல்லது 18.50).",
          placeholder: "எ.கா. 18",
        },
        deliveryDueDateIst: {
          label: "வழங்க வேண்டிய தேதி (IST, விருப்பம்)",
          help: "விருப்பமான தேதி (YYYY-MM-DD).",
        },
        paymentDueDateIst: {
          label: "பணம் வர வேண்டிய தேதி (IST, விருப்பம்)",
          help: "தெரியாவிட்டால் காலியாக விடவும் — காலியான தேதி தாமதமாகக் காட்டப்படாது.",
        },
        progressMode: {
          label: "முன்னேற்றப் பதிவு முறை",
          help: "இது இன்று புதிதாக முடித்ததா அல்லது இதுவரை முடித்த மொத்தமா எனத் தேர்ந்தெடுக்கவும்.",
          deltaOption: "இன்று முடித்த புதிய வேலை (கூட்டப்படும்)",
          cumulativeOption: "இதுவரை முடிந்த மொத்தம்",
        },
        progressQty: {
          label: "முடிந்த எண்ணிக்கை",
          help: "கொடுக்கப்பட்ட அளவிற்குள் முழு எண்ணை உள்ளிடவும்.",
          placeholder: "எ.கா. 35",
        },
        includeExpenseToggle: "இத்துடன் நூல் / பொருள் செலவையும் சேர்த்துப் பதிவு செய்க",
        expenseAmountRupees: {
          label: "செலவுத் தொகை (₹)",
          help: "அதிகபட்சம் 2 தசமம் (எ.கா. 40 அல்லது 40.50). நிகர வருமானத்தையும் நிகர ரொக்கத்தையும் மட்டுமே குறைக்கும்.",
          placeholder: "எ.கா. 40",
        },
        expenseNote: {
          label: "செலவுக் குறிப்பு (விருப்பம்)",
          help: "நூல், ஊசி அல்லது போக்குவரத்து போன்ற குறிப்பு.",
          placeholder: "எ.கா. நூல் / thread",
        },
        deliveredQty: {
          label: "மொத்தம் வழங்கிய எண்ணிக்கை",
          help: "திருப்பிக் கொடுத்த மொத்த எண்ணிக்கை (கொடுக்கப்பட்ட அளவை விட அதிகமாகக் கூடாது).",
          placeholder: "எ.கா. 100",
        },
        acceptedQty: {
          label: "ஏற்கப்பட்ட எண்ணிக்கை",
          help: "ஏற்கப்பட்டவை மட்டுமே உறுதியான வருமானத்தை உருவாக்கும்.",
          placeholder: "எ.கா. 80",
        },
        reworkQty: {
          label: "திருத்தம் / ரீவொர்க் எண்ணிக்கை",
          help: "சரிசெய்யத் திரும்பி வந்தவை. இதன் மதிப்பு நிபந்தனைக்கு உட்பட்டதாகவே இருக்கும்.",
          placeholder: "எ.கா. 15",
        },
        rejectedQty: {
          label: "நிராகரிக்கப்பட்ட எண்ணிக்கை",
          help: "ஏற்கப்படாத உருப்படிகள்.",
          placeholder: "எ.கா. 0",
        },
        unaccountedQty: {
          label: "கணக்கில் சேராதவை (தானாகக் கணக்கிடப்படும் மீதி)",
          help: "வழங்கியது − (ஏற்றது + திருத்தம் + நிராகரித்தது). தெளிவுபடுத்தலுக்காகத் தனியாக வைக்கப்படும்.",
        },
        paymentKind: {
          label: "பண வகை",
          help: "முன்பணம், பகுதி, இறுதி ஆகியவை பெற்ற பணமாகக் கணக்கிடப்படும்; Refund திருப்பித் தந்தது.",
        },
        paymentAmountRupees: {
          label: "தொகை (₹)",
          help: "அதிகபட்சம் 2 தசமத்துடன் நேர்மறைத் தொகை (எ.கா. 1000 அல்லது 250.50).",
          placeholder: "எ.கா. 1000",
        },
        workDurationMinutes: {
          label: "வேலை நேரம் (நிமிடங்கள்)",
          help: "விருப்பமான முழு நிமிடங்கள் (மணிநேர வருமானம் கணக்கிட மட்டும்).",
          placeholder: "எ.கா. 240",
        },
        discrepancyAmountRupees: {
          label: "வேறுபாடு தொகை (₹, விருப்பம்)",
          help: "பதிவு செய்ய வேண்டிய தொகை வேறுபாடு இருந்தால் உள்ளிடவும்.",
          placeholder: "எ.கா. 90",
        },
        discrepancyNote: {
          label: "பதிவுக் குறிப்பு",
          help: "உங்கள் பதிவுகளின்படி என்ன வேறுபாடு இருந்தது என்பதை அமைதியாகக் குறிப்பிடவும்.",
          placeholder: "எ.கா. 5 ஜோடிகள் கணக்கில் தெளிவுபடுத்தல் தேவை",
        },
        occurredDateIst: {
          label: "நிகழ்வு தேதி (IST)",
          help: "விருப்பமான IST தேதி; காலியாக இருந்தால் இன்றைய IST தேதி இடப்படும்.",
        },
        note: {
          label: "குறிப்பு (விருப்பம்)",
          help: "விருப்பமான தனிப்பட்ட பாஸ்புக் குறிப்பு.",
          placeholder: "விருப்பக் குறிப்பு",
        },
      },
      validationSubcodes: {
        QUANTITY_CONSERVATION_ERROR:
          "ஏற்றது + திருத்தம் + நிராகரித்தது ஆகியவற்றின் கூட்டுத்தொகை வழங்கிய எண்ணிக்கையை விட அதிகமாக இருக்கக் கூடாது.",
        REFUND_EXCEEDS_RECEIVED:
          "திருப்பித் தந்த பணம் இந்தத் தொகுப்பில் பெற்ற மொத்த உறுதியான பணத்தை விட அதிகமாக இருக்கக் கூடாது.",
        PROGRESS_EXCEEDS_ASSIGNED:
          "முடிந்த எண்ணிக்கை கொடுக்கப்பட்ட தொகுப்பு அளவை விட அதிகமாக இருக்கக் கூடாது.",
        DECREASED_CUMULATIVE_PROGRESS:
          "இதுவரை முடிந்த மொத்த எண்ணிக்கை ஏற்கனவே பதிவு செய்ததை விடக் குறைவாக இருக்கக் கூடாது. பழைய தவறைச் சரிசெய்ய 'திருத்து' என்பதைப் பயன்படுத்தவும்.",
        INVALID_DECIMAL_SCALE:
          "ரூபாய் தொகையை அதிகபட்சம் 2 தசம இடங்களுடன் மட்டும் உள்ளிடவும் (எ.கா. 18 அல்லது 18.50).",
        OUT_OF_RANGE:
          "உள்ளிட்ட எண்ணிக்கை அல்லது தொகை பாஸ்புக்கின் பாதுகாப்பான வரம்பிற்கு வெளியே உள்ளது.",
      },
      genericValidationError: "குறிக்கப்பட்ட இடங்களைச் சரிபார்த்து மீண்டும் முயலவும்.",
      staleVersionTitle: "இந்தத் தொகுப்பு வேறொரு இடத்தில் புதுப்பிக்கப்பட்டுள்ளது",
      staleVersionBody:
        "வேறொரு தாவல் அல்லது சாதனத்திலிருந்து இந்தத் தொகுப்பில் புதிய பதிவு சேமிக்கப்பட்டுள்ளது. சேமிப்பதற்கு முன் புதிய விவரங்களைப் புதுப்பித்துச் சரிபார்க்கவும்.",
      refreshOrderAction: "தொகுப்பைப் புதுப்பித்து மறுபரிசீலனை செய்",
      failedSaveRetainedNote:
        "இன்னும் சேமிக்கப்படவில்லை — உங்கள் வரைவு இங்கேயே உள்ளது, சரிசெய்து மீண்டும் முயலலாம்.",
      savedOnServerPrefix: "சேவையகத்தில் உறுதிசெய்து சேமிக்கப்பட்டது",
      dismissSuccessAction: "சரி",
    },
    workPassbook: {
      batchListHeading: "வேலைத் தொகுப்புகள்",
      activeBadge: "செயலில்",
      emptyHeading: "இதுவரை வேலைத் தொகுப்புகள் எதுவும் இல்லை",
      emptyDescription:
        "உங்கள் முதல் வேலைத் தொகுப்பை உருவாக்கவும் அல்லது 4-வகை எண்ணிக்கை சரிபார்ப்பு மற்றும் உறுதியான/நிபந்தனை வருமானத்தைப் பார்க்க லட்சுமி மாதிரியை ஏற்றவும்.",
      createBatchCta: "வேலைத் தொகுப்பை உருவாக்கு",
      loadCanonicalSampleCta: "லட்சுமி மாதிரித் தொகுப்பை ஏற்று",
      batchSwitcherTitle: "செயலில் உள்ள தொகுப்பைத் தேர்ந்தெடுக்கவும்",
      batchSwitcherHint:
        "நடப்பு தொகுப்பை மாற்றினால் அடுத்த விரைவு பதிவுகள் அந்தத் தொகுப்பில் சேரும்.",
      reconciliationHeading: "4-வகை எண்ணிக்கை சரிபார்ப்பு",
      conservationRuleLabel:
        "வழங்கியது = ஏற்றது + திருத்தம் + நிராகரித்தது + கணக்கில் சேராதது",
      buckets: {
        accepted: {
          title: "ஏற்கப்பட்டது",
          subtitle: "உறுதியான வருமானத்திற்கு உரியது",
        },
        rework: {
          title: "திருத்தம் / ரீவொர்க்",
          subtitle: "சரிசெய்யத் திரும்பியது (நிபந்தனை)",
        },
        rejected: {
          title: "நிராகரிக்கப்பட்டது",
          subtitle: "ஏற்கப்படாதது",
        },
        unaccounted: {
          title: "கணக்கில் சேராதது",
          subtitle: "தெளிவுபடுத்தல் தேவை",
        },
      },
      dueDatesHeading: "ஒப்புக்கொண்ட தேதிகள் & நிலை",
      deliveryDueLabel: "வழங்க வேண்டிய தேதி (IST)",
      paymentDueLabel: "பணம் வர வேண்டிய தேதி (IST)",
      notOverdueBlankNote: "பணத் தேதி அமைக்கப்படவில்லை — தாமதமாகக் காட்டப்படாது.",
      dueTodayBadge: "இன்று கெடு",
      overdueBadge: "பணம் வர வேண்டிய தேதி கடந்துள்ளது",
      actions: {
        addProgressExpense: "முன்னேற்றம் + செலவு சேர்",
        recordDeliverySplit: "வழங்கல் பிரிவைப் பதிவு செய்",
        correctDeliverySplit: "வழங்கல் பிரிவைத் திருத்து",
        recordPaymentRefund: "பணம் / திருப்பம் பதிவு செய்",
        logExpenseTimeNote: "செலவு / நேரம் / குறிப்பு",
        sharePreviewReceipt: "ரசீது முன்னோட்டத்தைப் பகிர்",
        deleteBatch: "தொகுப்பை நீக்கு",
        setActive: "செயலில் வை",
        inspectBatch: "வேலைப் பார்",
        newBatch: "புதிய வேலைத் தொகுப்பு",
      },
      eventHistory: {
        heading: "பாஸ்புக் நிகழ்வு வரலாறு",
        showSupersededToggle: "மாற்றப்பட்ட பழைய வரலாற்றைக் காட்டு",
        correctAction: "திருத்து",
        deleteAction: "நீக்கு",
        supersededByPrefix: "இதனால் மாற்றப்பட்டது:",
        emptyEvents: "இந்தத் தொகுப்பில் இன்னும் பதிவுகள் எதுவும் இல்லை.",
      },
      receiptPreview: {
        receiptTitle: "தொழிலாளி பதிவு செய்த பாஸ்புக் சுருக்கம்",
        workerReportedDisclaimer:
          "தொழிலாளியின் தனிப்பட்ட பதிவு மட்டுமே — ஒப்பந்ததாரர் சரிபார்த்ததோ சட்டச் சான்றோ அல்ல.",
        includeExpensesToggle: "நகலெடுக்கும் உரையில் தனிப்பட்ட செலவுகளைச் சேர் (இயல்பாக அணைவு)",
        copyReceiptText: "ரசீது உரையை நகலெடு",
        copiedNotice: "ரசீது சுருக்கம் நகலெடுக்கப்பட்டது.",
        copyFailedNotice: "தானாக நகலெடுக்க முடியவில்லை — கீழே உள்ள உரையைத் தேர்ந்தெடுத்து நகலெடுக்கவும்.",
        closeAction: "மூடு",
      },
    },
    earnings: {
      pageHeading: "வருமானம் & செலவுகள்",
      periodSelector: {
        all: "முழு காலம்",
        today: "இன்று (IST)",
        this_month: "இந்த மாதம் (IST)",
        custom: "தனிப்பயன் IST வரம்பு",
        fromDateLabel: "தொடக்கம் (IST)",
        toDateLabel: "முடிவு (IST)",
        applyRange: "காலத்தைப் பொருத்து",
      },
      zone1Confirmed: {
        heading: "உறுதியான வருமானம் & பணம்",
        badge: "உறுதியானது",
        rule: "காலத் தொகை IST ஏற்பு & பணத் தேதிகளைப் பொறுத்தது; நிலுவை மற்றும் முன்பணம்/கடன் தற்போதைய மொத்த நிலையைக் காட்டும்.",
        acceptedEarned: "ஏற்கப்பட்ட வருமானம்",
        received: "பெற்ற தொகை",
        outstanding: "நிலுவைத் தொகை",
        advanceCredit: "முன்பணம் / கடன் வரவு",
      },
      zone2CostsNet: {
        heading: "செலவுகள் & நிகர வருமானம்",
        expenses: "செலவுகள்",
        expensesRuleNote:
          "செலவுகள் உங்கள் நிகர வருமானத்தையும் நிகர ரொக்கத்தையும் மட்டுமே குறைக்கும்; ஒப்பந்ததாரர் நிலுவையைக் குறைக்காது.",
        netEarned: "நிகர வருமானம்",
        netCash: "நிகர ரொக்கம்",
        effectiveHourlyIncome: "ஒரு மணிநேர வருமானம்",
        workingHoursNotRecorded: "வேலை நேரம் பதிவு செய்யப்படவில்லை",
        minutesRecordedPrefix: "பதிவான நேரத்தின் அடிப்படையில்:",
      },
      zone3Conditional: {
        heading: "நிபந்தனை மதிப்புகள் (உறுதியானதல்ல)",
        badge: "நிபந்தனை — உறுதியான வருமானம் அல்ல",
        explanation:
          "இவை எதிர்கால ஏற்பு அல்லது தெளிவுபடுத்தலைப் பொறுத்தவை; உறுதியான வருமானம் அல்லது நிலுவையுடன் சேர்க்கப்படாது.",
        orderPotentialValue: "தொகுப்பு எதிர்பார்ப்பு மதிப்பு",
        reworkConditionalPotential: "திருத்த வேலை சாத்திய மதிப்பு",
        unaccountedPotential: "கணக்கில் சேராதவற்றின் மதிப்பு",
      },
      activeOrdersBreakdownLink: "வேலைப் பாஸ்புக்கில் தொகுப்பு வாரியான விவரத்தைப் பார்க்கவும்",
    },
    settings: {
      syntheticDemoCard: {
        heading: "மாதிரி சோதனைப் பணியிடம்",
        description:
          "லட்சுமி மாதிரித் தரவை ஏற்றவும் அல்லது பாஸ்புக்கை மீண்டும் காலியாக மாற்றவும். தொடக்கத்தில் உங்கள் பதிவுகள் தானாக அழிக்கப்படாது.",
        loadCanonicalDemoBtn: "லட்சுமி மாதிரித் தரவை ஏற்று",
        resetEmptyBtn: "காலி பணியிடத்திற்கு மீட்டமை",
        confirmResetMessage:
          "பணியிடத்தை மீட்டமைக்கவா? இந்த உள்ளூர் பாஸ்புக்கில் உள்ள மாதிரிப் பதிவுகள் மாற்றப்படும்.",
        lastResetSuccess: "பணியிடம் மீட்டமைக்கப்பட்டது.",
      },
      privacyNoAutoplay: {
        heading: "தனியுரிமை & ஒலி இயக்கக் கட்டுப்பாடு",
        notice:
          "பக்கம் திறக்கும்போது தனிப்பட்ட பணத் தொகைகள் தானாக வாசிக்கப்படாது. பதிவுகள் இந்த உள்ளூர் SQLite-இல் மட்டுமே இருக்கும்; நீங்களே நீக்கலாம்.",
      },
      languageCoverage: {
        heading: "செயலில் உள்ள மொழிகள் (6 மொழிகள்)",
        notice:
          "English, हिन्दी, தமிழ், తెలుగు, ಕನ್ನಡ, மற்றும் മലയാളം மொழிகளில் கிடைக்கிறது. குரல் பதிவு உங்கள் சாதனத்தின் ஆதரவைப் பொறுத்தது.",
      },
      diagnostics: {
        heading: "சேவையக ஆரோக்கியம் & திறன் நிலை",
        subtitle: "/api/health மற்றும் /api/capabilities நேரடி தகவல்",
      },
    },
  },
};

const PASSBOOK_COPY: Record<SupportedLocale, PassbookCopy> = {
  ...BASE_PASSBOOK_COPY,
  "te-IN": createDerivedPassbookCopy(TE_PASSBOOK_OVERRIDES, BASE_PASSBOOK_COPY["en-IN"]),
  "kn-IN": createDerivedPassbookCopy(KN_PASSBOOK_OVERRIDES, BASE_PASSBOOK_COPY["en-IN"]),
  "ml-IN": createDerivedPassbookCopy(ML_PASSBOOK_OVERRIDES, BASE_PASSBOOK_COPY["en-IN"]),
};

const WORK_TYPE_ALIASES: Record<string, WorkTypeKey> = {
  stitching: "stitching",
  stitch: "stitching",
  silai: "stitching",
  hemming: "hemming",
  hem: "hemming",
  turpai: "hemming",
  packing: "packing",
  pack: "packing",
  beading: "beading",
  bead: "beading",
  embroidery: "beading",
  piecework: "piecework",
  piece_work: "piecework",
};

const UNIT_ALIASES: Record<string, UnitKey> = {
  pair: "pair",
  pairs: "pair",
  jodi: "pair",
  jode: "pair",
  piece: "piece",
  pieces: "piece",
  pc: "piece",
  pcs: "piece",
  nag: "piece",
  dozen: "dozen",
  dozens: "dozen",
  darjan: "dozen",
  bundle: "bundle",
  bundles: "bundle",
};

/** Returns the Phase 3 localized passbook copy dictionary for `locale`. */
export function getPassbookCopy(locale: SupportedLocale): PassbookCopy {
  return PASSBOOK_COPY[locale];
}

/** Formats a piecework `work_type` into a natural localized label with clean fallback. */
export function formatWorkTypeLabel(
  workType: string,
  locale: SupportedLocale,
): string {
  const cleaned = workType.trim();
  if (!cleaned) {
    return PASSBOOK_COPY[locale].workTypes.piecework;
  }
  const normalized = cleaned.toLowerCase().replace(/[\s-]+/g, "_");
  const canonical = WORK_TYPE_ALIASES[normalized];
  if (canonical) {
    return PASSBOOK_COPY[locale].workTypes[canonical];
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/** Formats a piecework `unit` into a natural localized label with clean fallback. */
export function formatUnitLabel(
  unit: string,
  locale: SupportedLocale,
): string {
  const cleaned = unit.trim();
  if (!cleaned) {
    return PASSBOOK_COPY[locale].units.piece;
  }
  const normalized = cleaned.toLowerCase();
  const canonical = UNIT_ALIASES[normalized];
  if (canonical) {
    return PASSBOOK_COPY[locale].units[canonical];
  }
  return cleaned;
}
