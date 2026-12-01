import type { SupportedLocale } from "./strings";

/** Canonical work types supported in KaamGawah piecework passbooks. */
export type WorkTypeKey =
  | "stitching"
  | "hemming"
  | "packing"
  | "beading"
  | "embroidery"
  | "piecework";

/** Primary pictorial craft keys displayed as visual cards in `WorkTypePicker`. */
export type PrimaryWorkTileKey = "stitching" | "hemming" | "packing" | "beading";

/** Canonical piecework units supported without silent factor conversion. */
export type UnitKey = "pair" | "piece" | "dozen" | "bundle";

/** Canonical payment and refund classification kinds. */
export type PaymentKindKey = "advance" | "partial" | "final" | "refund";

/** Canonical ledger event kinds recorded in `WorkEvent`. */
export type EventKindKey =
  | "order_created"
  | "progress_added"
  | "delivery_classified"
  | "rework_resolved"
  | "payment_received"
  | "payment_refunded"
  | "expense_recorded"
  | "work_time_recorded"
  | "discrepancy_noted"
  | "order_amended"
  | "order_closed"
  | "order_reopened";

/** Non-accusatory discrepancy flag codes returned by the server ledger. */
export type FlagCodeKey =
  | "OVERDUE_BALANCE"
  | "UNACCOUNTED_PIECES"
  | "REWORK_PENDING"
  | "DISCREPANCY_NOTED"
  | "CLOSED_UNRESOLVED";

/** Work lifecycle progress classification keys on a batch card. */
export type WorkStatusKey =
  | "in_progress"
  | "delivered_with_rework"
  | "delivered_with_unaccounted"
  | "work_completed";

/** Settlement standing keys on a batch card. */
export type SettlementStatusKey =
  | "rate_pending"
  | "no_earnings_yet"
  | "unpaid"
  | "partial_paid"
  | "settled"
  | "advance_credit";

/** Batch closure state keys for Phase 6 closure workflows. */
export type ClosureStateKey = "open" | "closed_clean" | "closed_unresolved";

/** Status filter chip keys in the Work Passbook list. */
export type WorkStatusFilterKey =
  | "all"
  | "active"
  | "completed"
  | "closed"
  | "unresolved_closed";

/** Unresolved reason codes surfaced when closing a batch with open items. */
export type UnresolvedClosureReasonKey =
  | "MISSING_RATE"
  | "UNDELIVERED_WORK"
  | "UNRESOLVED_REWORK"
  | "UNACCOUNTED_PIECES"
  | "UNPAID_BALANCE"
  | "UNAPPLIED_ADVANCE";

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
  otherLabel?: string;
}

/** Quick everyday craft chip option inside the `WorkTypePicker` Other panel. */
export interface WorkPickerCraftOption {
  id: string;
  label: string;
  fillValue: string;
}

/** Pictorial + spoken + open-field copy for `WorkTypePicker`. */
export interface WorkPickerCopy {
  hearOptionsBtn: string;
  stopAudioBtn: string;
  spokenOptionsSummary: string;
  primaryTiles: Record<
    PrimaryWorkTileKey,
    {
      title: string;
      description: string;
    }
  >;
  otherTile: {
    title: string;
    description: string;
  };
  quickCraftsHeading: string;
  quickCrafts: readonly WorkPickerCraftOption[];
  customInputLabel: string;
  customInputPlaceholder: string;
  speakWorkBtn: string;
  listeningWorkBtn: string;
  voiceWorkFallbackError: string;
  selectedBadge: string;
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
  workPicker: WorkPickerCopy;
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
      workType: FieldCopy & { otherLabel: string };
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
    workStatusLabels: Record<WorkStatusKey, string>;
    settlementStatusLabels: Record<SettlementStatusKey, string>;
    closureStateLabels: Record<ClosureStateKey, string>;
    statusFilters: Record<WorkStatusFilterKey, string>;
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
      resolveRework: string;
      recordPaymentRefund: string;
      recordFollowUpPayment: string;
      logExpenseTimeNote: string;
      editOrderTerms: string;
      closeBatch: string;
      reopenBatch: string;
      sharePreviewReceipt: string;
      deleteBatch: string;
      setActive: string;
      inspectBatch: string;
      newBatch: string;
    };
    closure: {
      heading: string;
      cleanCloseLabel: string;
      unresolvedCloseLabel: string;
      unresolvedWarning: string;
      reasonLabel: string;
      reasonPlaceholder: string;
      unresolvedReasonLabels: Record<UnresolvedClosureReasonKey, string>;
      reopenNote: string;
      preservedHistoryBadge: string;
    };
    reworkResolution: {
      title: string;
      helperText: string;
      fromReworkHint: string;
      acceptedFromReworkLabel: string;
      rejectedFromReworkLabel: string;
      unaccountedFromReworkLabel: string;
      remainingReworkPreview: string;
    };
    followUp: {
      attachedToLabel: string;
      linkToRecordOptionalLabel: string;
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
      acceptedEarnedHint: string;
      received: string;
      receivedHint: string;
      outstanding: string;
      outstandingHint: string;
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
    embroidery: "ఎంబ్రాయిడరీ / జరీ",
    piecework: "పీస్ పని",
  },
  workPicker: {
    hearOptionsBtn: "పని ఎంపికలను వినండి",
    stopAudioBtn: "వాయిస్ ఆపండి",
    spokenOptionsSummary:
      "బొమ్మలు చూసి మీ పనిని ఎంచుకోండి: 1, కుట్టు పని — బట్టలు, చెప్పులు లేదా బ్యాగులు కుట్టడం. 2, మడత కుట్టు — అంచులు మడిచి కుట్టడం. 3, ప్యాకింగ్ — వస్తువులను డబ్బాలో లేదా కట్టలో సర్దడం. 4, పూసల పని — పూసలు లేదా ముత్యాలు గుచ్చడం. వేరే పని అయితే 'ఇతర పని' నొక్కి అగరబత్తి, పూల మాల, అప్పడం ఎంచుకోండి లేదా మీ పనిని మాట్లాడి చెప్పండి.",
    primaryTiles: {
      stitching: {
        title: "కుట్టు పని (Stitching)",
        description: "చెప్పులు, బ్యాగులు లేదా బట్టలు కుట్టడం",
      },
      hemming: {
        title: "మడత కుట్టు (Hemming)",
        description: "బట్టల అంచులు మడిచి కుట్టడం",
      },
      packing: {
        title: "ప్యాకింగ్",
        description: "బాక్సులు, కట్టలు ప్యాక్ చేయడం",
      },
      beading: {
        title: "పూసల పని (Beading)",
        description: "పూసలు, ముత్యాలు & రాళ్లు కుట్టడం",
      },
    },
    otherTile: {
      title: "ఇతర పని / నా స్వంత పని",
      description: "అగరబత్తి, పూల మాల, అప్పడం, గాజులు లేదా ఏ ఇతర పని అయినా",
    },
    quickCraftsHeading: "సాధారణ భారతీయ హస్తకళలు",
    quickCrafts: [
      { id: "agarbatti", label: "అగరబత్తి", fillValue: "అగరబత్తి" },
      { id: "garland", label: "పూల మాల", fillValue: "పూల మాల" },
      { id: "papad", label: "అప్పడాలు", fillValue: "అప్పడాలు" },
      { id: "bangles", label: "గాజులు", fillValue: "గాజులు" },
      { id: "weaving", label: "బుట్ట / చాప నేత", fillValue: "బుట్ట / చాప నేత" },
      { id: "embroidery", label: "ఎంబ్రాయిడరీ / జరీ", fillValue: "ఎంబ్రాయిడరీ / జరీ" },
      { id: "tailoring", label: "టైలరింగ్ / బ్లౌజ్", fillValue: "టైలరింగ్ / బ్లౌజ్" },
      { id: "assembly", label: "అసెంబ్లీ / వేరు చేయడం", fillValue: "అసెంబ్లీ / వేరు చేయడం" },
    ],
    customInputLabel: "మీ పని పేరు రాయండి లేదా చెప్పండి",
    customInputPlaceholder: "మీరు చేసే ఏ పనినైనా రాయండి లేదా మాట్లాడండి",
    speakWorkBtn: "పని చెప్పండి",
    listeningWorkBtn: "వింటోంది...",
    voiceWorkFallbackError: "పని పేరు స్పష్టంగా వినబడలేదు. దయచేసి పైన ఎంచుకోండి లేదా టైప్ చేయండి.",
    selectedBadge: "ఎంచుకుంది",
  },
  draftReview: {
    fields: {
      workType: {
        label: "పని రకం",
        help: "బొమ్మ ఉన్న పని కార్డును నొక్కండి లేదా వేరే పని కోసం 'ఇతర పని' ఎంచుకోండి.",
        placeholder: "మీరు చేసే ఏ పనినైనా రాయండి లేదా మాట్లాడండి",
        otherLabel: "ఇతర పని (మాట్లాడండి లేదా రాయండి)",
      },
    },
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
    rework_resolved: "రీవర్క్ పీసుల పరిష్కారం నమోదైంది",
    payment_received: "చెల్లింపు స్వీకరించబడింది",
    payment_refunded: "చెల్లింపు వాపసు నమోదు",
    expense_recorded: "ఖర్చు నమోదు చేయబడింది",
    work_time_recorded: "పని సమయం నమోదు",
    discrepancy_noted: "వ్యత్యాసం గుర్తించబడింది",
    order_amended: "బ్యాచ్ వివరాలు సవరించబడ్డాయి",
    order_closed: "పని బ్యాచ్ మూసివేయబడింది",
    order_reopened: "పని బ్యాచ్ తిరిగి తెరవబడింది",
    effective: "ఖచ్చితమైనది",
    superseded: "సవరించబడింది",
  },
  flagCodes: {
    OVERDUE_BALANCE: "గడువు ముగిసిన బాకీ",
    UNACCOUNTED_PIECES: "లెక్క తేలని పీసులు",
    REWORK_PENDING: "రీవర్క్ పెండింగ్",
    DISCREPANCY_NOTED: "వ్యత్యాసం నమోదు",
    CLOSED_UNRESOLVED: "మిగిలిన బాకీ లేదా పీసులతో మూసివేయబడింది",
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
    activeBadge: "యాక్టివ్",
    emptyHeading: "ఇంకా పని బ్యాచ్‌లు లేవు",
    emptyDescription: "వాయిస్ లేదా క్రింది బటన్ ద్వారా మీ మొదటి పని బ్యాచ్‌ను ప్రారంభించండి.",
    createBatchCta: "కొత్త బ్యాచ్ ప్రారంభించండి",
    loadCanonicalSampleCta: "నమూనా లక్ష్మి బ్యాచ్ లోడ్ చేయండి",
    batchSwitcherTitle: "యాక్టివ్ పని బ్యాచ్ ఎంచుకోండి",
    batchSwitcherHint:
      "యాక్టివ్ బ్యాచ్ మారిస్తే తదుపరి త్వరిత నమోదులు ఆ బ్యాచ్‌కు జోడించబడతాయి.",
    workStatusLabels: {
      in_progress: "పని జరుగుతోంది",
      delivered_with_rework: "డెలివరీ అయింది · రీవర్క్ పెండింగ్",
      delivered_with_unaccounted: "డెలివరీ అయింది · లెక్క తేలని పీసులు",
      work_completed: "పని పూర్తయింది",
    },
    settlementStatusLabels: {
      rate_pending: "రేటు నిర్ణయం పెండింగ్",
      no_earnings_yet: "ఇంకా సంపాదన లేదు",
      unpaid: "చెల్లింపు పెండింగ్",
      partial_paid: "పాక్షికంగా చెల్లించబడింది",
      settled: "పూర్తిగా చెల్లించబడింది",
      advance_credit: "ముందస్తు / క్రెడిట్",
    },
    closureStateLabels: {
      open: "తెరిచి ఉంది",
      closed_clean: "పూర్తిగా మూసివేయబడింది",
      closed_unresolved: "పెండింగ్ వివరాలతో మూసివేయబడింది",
    },
    statusFilters: {
      all: "అన్నీ",
      active: "సక్రియం",
      completed: "పూర్తయినవి",
      closed: "మూసివేసినవి",
      unresolved_closed: "పెండింగ్‌తో మూసినవి",
    },
    reconciliationHeading: "4-రకాల పీసుల లెక్క",
    conservationRuleLabel: "డెలివరీ = ఆమోదించినవి + రీవర్క్ + తిరస్కరించినవి + లెక్క తేలనివి",
    buckets: {
      accepted: {
        title: "ఆమోదించినవి",
        subtitle: "నిర్ధారించిన సంపాదనలో లెక్కించబడినవి",
      },
      rework: {
        title: "సవరణ / రీవర్క్",
        subtitle: "సరిచేయడానికి తిరిగి వచ్చినవి — మళ్లీ ఆమోదించే వరకు సంపాదన కాదు",
      },
      rejected: {
        title: "తిరస్కరించినవి",
        subtitle: "ఆమోదించబడలేదు — వీటికి డబ్బు రాదు",
      },
      unaccounted: {
        title: "లెక్క తేలనివి",
        subtitle: "తప్పిన పీసులు — కాంట్రాక్టర్‌తో సరిచూడండి",
      },
    },
    dueDatesHeading: "ఒప్పుకున్న తేదీలు & స్థితి",
    deliveryDueLabel: "డెలివరీ గడువు (IST)",
    paymentDueLabel: "చెల్లింపు గడువు (IST)",
    notOverdueBlankNote: "చెల్లింపు తేదీ అమర్చలేదు — గడువు దాటినట్లు చూపబడదు.",
    dueTodayBadge: "ఈరోజే గడువు",
    overdueBadge: "చెల్లింపు గడువు దాటింది",
    actions: {
      addProgressExpense: "పూర్తయిన పని + ఖర్చు",
      recordDeliverySplit: "డెలివరీ లెక్క నమోదు",
      correctDeliverySplit: "డెలివరీ లెక్క సవరించండి",
      resolveRework: "రీవర్క్ పరిష్కరించండి",
      recordPaymentRefund: "చెల్లింపు / వాపసు నమోదు",
      recordFollowUpPayment: "తదుపరి చెల్లింపు నమోదు చేయండి",
      logExpenseTimeNote: "ఖర్చు / సమయం / నోట్",
      editOrderTerms: "బ్యాచ్ వివరాలు మార్చండి",
      closeBatch: "బ్యాచ్ మూసివేయండి",
      reopenBatch: "బ్యాచ్ తిరిగి తెరవండి",
      sharePreviewReceipt: "రసీదు ప్రివ్యూ షేర్",
      deleteBatch: "బ్యాచ్ తొలగించండి",
      setActive: "యాక్టివ్ చేయండి",
      inspectBatch: "పని చూడండి",
      newBatch: "కొత్త పని బ్యాచ్",
    },
    closure: {
      heading: "బ్యాచ్ మూసివేత",
      cleanCloseLabel: "బ్యాచ్ మూసివేయండి (లెక్క పూర్తయింది)",
      unresolvedCloseLabel: "పెండింగ్ వివరాలతో మూసివేయండి",
      unresolvedWarning:
        "ఈ బ్యాచ్‌లో ఇంకా బాకీ, రేటు లేదా పీసులు పెండింగ్‌లో ఉన్నాయి. మూసివేసినా ఆ వివరాలు మీ పాస్‌బుక్‌లో స్పష్టంగా ఉంటాయి.",
      reasonLabel: "మూసివేత కారణం లేదా నోట్ (ఐచ్ఛికం)",
      reasonPlaceholder: "ఉదా: పూర్తి చెల్లింపు జరిగింది, లేదా ప్రస్తుతానికి నిలిపివేస్తున్నాం",
      unresolvedReasonLabels: {
        MISSING_RATE: "ఒప్పుకున్న రేటు నమోదు కాలేదు",
        UNDELIVERED_WORK: "డెలివరీ చేయని పని మిగిలి ఉంది",
        UNRESOLVED_REWORK: "రీవర్క్ పీసులు ఇంకా పెండింగ్‌లో ఉన్నాయి",
        UNACCOUNTED_PIECES: "లెక్క తేలని పీసులు పరిష్కారం కాలేదు",
        UNPAID_BALANCE: "రావాల్సిన బాకీ మిగిలి ఉంది",
        UNAPPLIED_ADVANCE: "సర్దుబాటు కాని అడ్వాన్స్ / క్రెడిట్",
      },
      reopenNote:
        "తదుపరి చెల్లింపు లేదా రీవర్క్ నమోదు చేయాలా? ఎప్పుడైనా ఈ బ్యాచ్‌ను తిరిగి తెరవండి — పాత రికార్డులన్నీ భద్రంగా ఉంటాయి.",
      preservedHistoryBadge: "పూర్తి చరిత్ర భద్రంగా ఉంది",
    },
    reworkResolution: {
      title: "రీవర్క్ పీసులను పరిష్కరించండి",
      helperText:
        "సరిదిద్దడానికి వచ్చిన పీసులలో ఎన్ని ఆమోదించారో లేదా తిరస్కరించారో నమోదు చేయండి. మొత్తం పెండింగ్ రీవర్క్ కంటే మించకూడదు.",
      fromReworkHint:
        "ఇది పెండింగ్ రీవర్క్ నుండే మారుతుంది — డెలివరీ లెక్క రెండుసార్లు పెరగదు.",
      acceptedFromReworkLabel: "రీవర్క్ నుండి ఆమోదించినవి",
      rejectedFromReworkLabel: "రీవర్క్ నుండి తిరస్కరించినవి",
      unaccountedFromReworkLabel: "లెక్క తేలనివిగా గుర్తించినవి",
      remainingReworkPreview: "ఇంకా మిగిలిన రీవర్క్",
    },
    followUp: {
      attachedToLabel: "దీనికి జతచేయబడింది",
      linkToRecordOptionalLabel: "ఒక బ్యాచ్ లేదా రికార్డుకు లింక్ చేయండి (ఐచ్ఛికం)",
    },
    eventHistory: {
      heading: "పాస్‌బుక్ నమోదుల చరిత్ర",
      showSupersededToggle: "సవరించిన పాత చరిత్రను చూపండి",
      correctAction: "సవరించు",
      deleteAction: "తొలగించు",
      supersededByPrefix: "దీనితో మార్చబడింది:",
      emptyEvents: "ఈ బ్యాచ్‌లో ఇంకా నమోదులు లేవు.",
    },
    receiptPreview: {
      receiptTitle: "కార్మికుడు నమోదు చేసిన పాస్‌బుక్ సారాంశం",
      workerReportedDisclaimer:
        "ఇది కార్మికుడి వ్యక్తిగత రికార్డు మాత్రమే — కాంట్రాక్టర్ ధృవీకరించినది లేదా చట్టపరమైన రుజువు కాదు.",
      includeExpensesToggle: "కాపీ చేసే టెక్స్ట్‌లో వ్యక్తిగత ఖర్చులు చేర్చండి (సాధారణంగా ఆఫ్)",
      copyReceiptText: "రసీదు టెక్స్ట్ కాపీ చేయండి",
      copiedNotice: "రసీదు సారాంశం క్లిప్‌బోర్డ్‌కు కాపీ అయింది.",
      copyFailedNotice: "స్వయంచాలకంగా కాపీ కాలేదు — క్రింది టెక్స్ట్‌ను ఎంచుకుని కాపీ చేయండి.",
      closeAction: "మూసివేయి",
    },
  },
  earnings: {
    pageHeading: "సంపాదన మరియు ఖర్చులు",
    zone1Confirmed: {
      heading: "నిర్ధారించిన సంపాదన & చెల్లింపులు",
      acceptedEarnedHint: "ఆమోదించిన పీసుల నుండి మాత్రమే",
      receivedHint: "మీకు అందిన డబ్బు",
      outstandingHint: "కాంట్రాక్టర్ ఇంకా ఇవ్వాల్సిన బాకీ",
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
    embroidery: "ಎಂಬ್ರಾಯ್ಡರಿ / ಕಸೂತಿ",
    piecework: "ಪೀಸ್ ಕೆಲಸ",
  },
  workPicker: {
    hearOptionsBtn: "ಕೆಲಸದ ಆಯ್ಕೆಗಳನ್ನು ಕೇಳಿ",
    stopAudioBtn: "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ",
    spokenOptionsSummary:
      "ಚಿತ್ರಗಳನ್ನು ನೋಡಿ ನಿಮ್ಮ ಕೆಲಸ ಆರಿಸಿ: 1, ಹೊಲಿಗೆ — ಬಟ್ಟೆ, ಚಪ್ಪಲಿ ಅಥವಾ ಬ್ಯಾಗ್ ಹೊಲಿಯುವುದು. 2, ಅಂಚು ಹೊಲಿಗೆ — ಬಟ್ಟೆಯ ಅಂಚು ಮಡಚಿ ಹೊಲಿಯುವುದು. 3, ಪ್ಯಾಕಿಂಗ್ — ವಸ್ತುಗಳನ್ನು ಬಾಕ್ಸ್ ಅಥವಾ ಕಟ್ಟುಗಳಲ್ಲಿ ಕಟ್ಟುವುದು. 4, ಮಣಿ ಕೆಲಸ — ಮಣಿ ಅಥವಾ ಮುತ್ತು ಪೋಣಿಸುವುದು. ಬೇರೆ ಕೆಲಸವಾದರೆ 'ಇತರೆ ಕೆಲಸ' ಒತ್ತಿ ಅಗರಬತ್ತಿ, ಹೂವಿನ ಹಾರ, ಹಪ್ಪಳ ಆರಿಸಿ ಅಥವಾ ಮಾತನಾಡಿ ಹೇಳಿ.",
    primaryTiles: {
      stitching: {
        title: "ಹೊಲಿಗೆ (Stitching)",
        description: "ಚಪ್ಪಲಿ, ಬ್ಯಾಗ್ ಅಥವಾ ಬಟ್ಟೆ ಹೊಲಿಯುವುದು",
      },
      hemming: {
        title: "ಅಂಚು ಹೊಲಿಗೆ (Hemming)",
        description: "ಬಟ್ಟೆಯ ಅಂಚು ಮಡಚಿ ಹೊಲಿಯುವುದು",
      },
      packing: {
        title: "ಪ್ಯಾಕಿಂಗ್",
        description: "ಬಾಕ್ಸ್, ಕಟ್ಟು & ಪಾರ್ಸೆಲ್ ಕಟ್ಟುವುದು",
      },
      beading: {
        title: "ಮಣಿ ಕೆಲಸ (Beading)",
        description: "ಮಣಿ, ಮುತ್ತು & ಕಲ್ಲು ಪೋಣಿಸುವುದು",
      },
    },
    otherTile: {
      title: "ಇತರೆ / ನನ್ನ ಸ್ವಂತ ಕೆಲಸ",
      description: "ಅಗರಬತ್ತಿ, ಹೂವಿನ ಹಾರ, ಹಪ್ಪಳ, ಬಳೆ ಅಥವಾ ಬೇರೆ ಯಾವುದೇ ಕೆಲಸ",
    },
    quickCraftsHeading: "ದೈನಂದಿನ ಭಾರತೀಯ ಕುಶಲ ಕೆಲಸಗಳು",
    quickCrafts: [
      { id: "agarbatti", label: "ಅಗರಬತ್ತಿ", fillValue: "ಅಗರಬತ್ತಿ" },
      { id: "garland", label: "ಹೂವಿನ ಹಾರ", fillValue: "ಹೂವಿನ ಹಾರ" },
      { id: "papad", label: "ಹಪ್ಪಳ", fillValue: "ಹಪ್ಪಳ" },
      { id: "bangles", label: "ಬಳೆಗಳು", fillValue: "ಬಳೆಗಳು" },
      { id: "weaving", label: "ಬುಟ್ಟಿ / ಚಾಪೆ ನೇಯ್ಗೆ", fillValue: "ಬುಟ್ಟಿ / ಚಾಪೆ ನೇಯ್ಗೆ" },
      { id: "embroidery", label: "ಎಂಬ್ರಾಯ್ಡರಿ / ಕಸೂತಿ", fillValue: "ಎಂಬ್ರಾಯ್ಡರಿ / ಕಸೂತಿ" },
      { id: "tailoring", label: "ಟೈಲರಿಂಗ್ / ಬ್ಲೌಸ್", fillValue: "ಟೈಲರಿಂಗ್ / ಬ್ಲೌಸ್" },
      { id: "assembly", label: "ಅಸೆಂಬ್ಲಿ / ಜೋಡಣೆ", fillValue: "ಅಸೆಂಬ್ಲಿ / ಜೋಡಣೆ" },
    ],
    customInputLabel: "ನಿಮ್ಮ ಕೆಲಸದ ಹೆಸರು ಬರೆಯಿರಿ ಅಥವಾ ಹೇಳಿ",
    customInputPlaceholder: "ನೀವು ಮಾಡುವ ಯಾವುದೇ ಕೆಲಸವನ್ನು ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ",
    speakWorkBtn: "ಕೆಲಸ ಹೇಳಿ",
    listeningWorkBtn: "ಕೇಳುತ್ತಿದೆ...",
    voiceWorkFallbackError: "ಕೆಲಸದ ಹೆಸರು ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೇಲಿನಿಂದ ಆರಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    selectedBadge: "ಆಯ್ಕೆಯಾಗಿದೆ",
  },
  draftReview: {
    fields: {
      workType: {
        label: "ಕೆಲಸದ ವಿಧ",
        help: "ಚಿತ್ರದ ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಬೇರೆ ಕೆಲಸಕ್ಕಾಗಿ 'ಇತರೆ' ಆಯ್ಕೆಮಾಡಿ.",
        placeholder: "ನೀವು ಮಾಡುವ ಯಾವುದೇ ಕೆಲಸವನ್ನು ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ",
        otherLabel: "ಇತರೆ ಕೆಲಸ (ಮಾತನಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ)",
      },
    },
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
    rework_resolved: "ಮರುಕೆಲಸದ ಪೀಸ್‌ಗಳ ಇತ್ಯರ್ಥ ದಾಖಲಾಗಿದೆ",
    payment_received: "ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ",
    payment_refunded: "ಮರುಪಾವತಿ ದಾಖಲೆ",
    expense_recorded: "ವೆಚ್ಚ ದಾಖಲಿಸಲಾಗಿದೆ",
    work_time_recorded: "ಕೆಲಸದ ಸಮಯ ದಾಖಲೆ",
    discrepancy_noted: "ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಲಾಗಿದೆ",
    order_amended: "ಬ್ಯಾಚ್ ತಿದ್ದುಪಡಿ ಮಾಡಲಾಗಿದೆ",
    order_closed: "ಕೆಲಸದ ಬ್ಯಾಚ್ ಮುಚ್ಚಲಾಗಿದೆ",
    order_reopened: "ಕೆಲಸದ ಬ್ಯಾಚ್ ಮತ್ತೆ ತೆರೆಯಲಾಗಿದೆ",
    effective: "ನಿಖರ",
    superseded: "ತಿದ್ದುಪಡಿಗೊಂಡಿದೆ",
  },
  flagCodes: {
    OVERDUE_BALANCE: "ಬಾಕಿ ಹಣದ ಅವಧಿ ಮೀರಿದೆ",
    UNACCOUNTED_PIECES: "ಲೆಕ್ಕವಿಲ್ಲದ ಪೀಸ್‌ಗಳು",
    REWORK_PENDING: "ಮರುಕೆಲಸ ಬಾಕಿ",
    DISCREPANCY_NOTED: "ವ್ಯತ್ಯಾಸ ದಾಖಲಾಗಿದೆ",
    CLOSED_UNRESOLVED: "ಬಾಕಿ ಹಣ ಅಥವಾ ಪೀಸ್‌ಗಳೊಂದಿಗೆ ಮುಚ್ಚಲಾಗಿದೆ",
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
    activeBadge: "ಸಕ್ರಿಯ",
    emptyHeading: "ಇನ್ನೂ ಯಾವುದೇ ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳಿಲ್ಲ",
    emptyDescription: "ಧ್ವನಿ ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಬಳಸಿ ನಿಮ್ಮ ಮೊದಲ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆರಂಭಿಸಿ.",
    createBatchCta: "ಹೊಸ ಬ್ಯಾಚ್ ಪ್ರಾರಂಭಿಸಿ",
    loadCanonicalSampleCta: "ಮಾದರಿ ಲಕ್ಷ್ಮಿ ಬ್ಯಾಚ್ ಲೋಡ್ ಮಾಡಿ",
    batchSwitcherTitle: "ಸಕ್ರಿಯ ಕೆಲಸದ ಬ್ಯಾಚ್ ಆಯ್ಕೆಮಾಡಿ",
    batchSwitcherHint:
      "ಸಕ್ರಿಯ ಬ್ಯಾಚ್ ಬದಲಾಯಿಸಿದರೆ ಮುಂದಿನ ತ್ವರಿತ ದಾಖಲೆಗಳು ಆ ಬ್ಯಾಚ್‌ಗೆ ಸೇರುತ್ತವೆ.",
    workStatusLabels: {
      in_progress: "ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ",
      delivered_with_rework: "ವಿತರಿಸಲಾಗಿದೆ · ಮರುಕೆಲಸ ಬಾಕಿ",
      delivered_with_unaccounted: "ವಿತರಿಸಲಾಗಿದೆ · ಲೆಕ್ಕವಿಲ್ಲದ ಪೀಸ್‌ಗಳು",
      work_completed: "ಕೆಲಸ ಪೂರ್ಣಗೊಂಡಿದೆ",
    },
    settlementStatusLabels: {
      rate_pending: "ದರ ನಿಗದಿ ಬಾಕಿ",
      no_earnings_yet: "ಇನ್ನೂ ಗಳಿಕೆಯಿಲ್ಲ",
      unpaid: "ಪಾವತಿ ಬಾಕಿ",
      partial_paid: "ಭಾಗಶಃ ಪಾವತಿಯಾಗಿದೆ",
      settled: "ಸಂಪೂರ್ಣ ಚುಕ್ತಾ",
      advance_credit: "ಮುಂಗಡ / ಕ್ರೆಡಿಟ್",
    },
    closureStateLabels: {
      open: "ತೆರೆದಿದೆ",
      closed_clean: "ಸಂಪೂರ್ಣವಾಗಿ ಮುಚ್ಚಲಾಗಿದೆ",
      closed_unresolved: "ಬಾಕಿ ವಿವರಗಳೊಂದಿಗೆ ಮುಚ್ಚಲಾಗಿದೆ",
    },
    statusFilters: {
      all: "ಎಲ್ಲಾ",
      active: "ಸಕ್ರಿಯ",
      completed: "ಪೂರ್ಣಗೊಂಡವು",
      closed: "ಮುಚ್ಚಿದವು",
      unresolved_closed: "ಬಾಕಿಯೊಂದಿಗೆ ಮುಚ್ಚಿದವು",
    },
    reconciliationHeading: "4-ರೀತಿಯ ಪೀಸ್ ಲೆಕ್ಕಾಚಾರ",
    conservationRuleLabel: "ವಿತರಿಸಿದವು = ಸ್ವೀಕೃತ + ಮರುಕೆಲಸ + ತಿರಸ್ಕೃತ + ಲೆಕ್ಕವಿಲ್ಲದವು",
    buckets: {
      accepted: {
        title: "ಸ್ವೀಕೃತ",
        subtitle: "ದೃಢಪಟ್ಟ ಗಳಿಕೆಯಲ್ಲಿ ಸೇರಿದೆ",
      },
      rework: {
        title: "ತಿದ್ದುಪಡಿ / ಮರುಕೆಲಸ",
        subtitle: "ಸರಿಪಡಿಸಲು ಮರಳಿದೆ — ಮತ್ತೆ ಸ್ವೀಕರಿಸುವವರೆಗೆ ಗಳಿಕೆಯಲ್ಲ",
      },
      rejected: {
        title: "ತಿರಸ್ಕೃತ",
        subtitle: "ಸ್ವೀಕರಿಸಿಲ್ಲ — ಇದಕ್ಕೆ ಹಣವಿಲ್ಲ",
      },
      unaccounted: {
        title: "ಲೆಕ್ಕವಿಲ್ಲದ ಪೀಸ್‌ಗಳು",
        subtitle: "ತಪ್ಪಿದ ಪೀಸ್‌ಗಳು — ಗುತ್ತಿಗೆದಾರರ ಬಳಿ ಕೇಳಿ",
      },
    },
    dueDatesHeading: "ಒಪ್ಪಿದ ದಿನಾಂಕಗಳು ಮತ್ತು ಸ್ಥಿತಿ",
    deliveryDueLabel: "ವಿತರಣೆ ದಿನಾಂಕ (IST)",
    paymentDueLabel: "ಪಾವತಿ ದಿನಾಂಕ (IST)",
    notOverdueBlankNote: "ಪಾವತಿ ದಿನಾಂಕ ಹೊಂದಿಸಿಲ್ಲ — ಬಾಕಿ ಮೀರಿದೆ ಎಂದು ತೋರಿಸುವುದಿಲ್ಲ.",
    dueTodayBadge: "ಇಂದು ಗಡುವು",
    overdueBadge: "ಪಾವತಿ ದಿನಾಂಕ ಮೀರಿದೆ",
    actions: {
      addProgressExpense: "ಮುಗಿದ ಕೆಲಸ + ವೆಚ್ಚ",
      recordDeliverySplit: "ವಿತರಣೆ ಲೆಕ್ಕ ದಾಖಲಿಸಿ",
      correctDeliverySplit: "ವಿತರಣೆ ಲೆಕ್ಕ ತಿದ್ದುಪಡಿ",
      resolveRework: "ಮರುಕೆಲಸ ಇತ್ಯರ್ಥಪಡಿಸಿ",
      recordPaymentRefund: "ಪಾವತಿ / ಮರುಪಾವತಿ ದಾಖಲಿಸಿ",
      recordFollowUpPayment: "ಮುಂದುವರಿದ ಪಾವತಿ ದಾಖಲಿಸಿ",
      logExpenseTimeNote: "ವೆಚ್ಚ / ಸಮಯ / ಟಿಪ್ಪಣಿ",
      editOrderTerms: "ಬ್ಯಾಚ್ ನಿಯಮಗಳನ್ನು ತಿದ್ದಿ",
      closeBatch: "ಬ್ಯಾಚ್ ಮುಚ್ಚಿ",
      reopenBatch: "ಬ್ಯಾಚ್ ಮತ್ತೆ ತೆರೆಯಿರಿ",
      sharePreviewReceipt: "ರಸೀದಿ ಪೂರ್ವವೀಕ್ಷಣೆ ಹಂಚಿಕೊಳ್ಳಿ",
      deleteBatch: "ಬ್ಯಾಚ್ ಅಳಿಸಿ",
      setActive: "ಸಕ್ರಿಯಗೊಳಿಸಿ",
      inspectBatch: "ಕೆಲಸ ನೋಡಿ",
      newBatch: "ಹೊಸ ಕೆಲಸದ ಬ್ಯಾಚ್",
    },
    closure: {
      heading: "ಬ್ಯಾಚ್ ಮುಚ್ಚುವಿಕೆ",
      cleanCloseLabel: "ಬ್ಯಾಚ್ ಮುಚ್ಚಿ (ಲೆಕ್ಕ ಪೂರ್ಣ)",
      unresolvedCloseLabel: "ಬಾಕಿ ವಿವರಗಳೊಂದಿಗೆ ಮುಚ್ಚಿ",
      unresolvedWarning:
        "ಈ ಬ್ಯಾಚ್‌ನಲ್ಲಿ ಇನ್ನೂ ಬಾಕಿ ಹಣ, ದರ ಅಥವಾ ಪೀಸ್‌ಗಳಿವೆ. ಮುಚ್ಚಿದರೂ ಆ ವಿವರಗಳು ನಿಮ್ಮ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಉಳಿಯುತ್ತವೆ.",
      reasonLabel: "ಮುಚ್ಚಲು ಕಾರಣ ಅಥವಾ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)",
      reasonPlaceholder: "ಉದಾ: ಪೂರ್ತಿ ಹಣ ಸಿಕ್ಕಿದೆ, ಅಥವಾ ಸದ್ಯಕ್ಕೆ ಮುಚ್ಚುತ್ತಿದ್ದೇನೆ",
      unresolvedReasonLabels: {
        MISSING_RATE: "ಒಪ್ಪಿದ ದರ ದಾಖಲಾಗಿಲ್ಲ",
        UNDELIVERED_WORK: "ವಿತರಿಸದ ಕೆಲಸ ಬಾಕಿ ಇದೆ",
        UNRESOLVED_REWORK: "ಮರುಕೆಲಸದ ಪೀಸ್‌ಗಳು ಇನ್ನೂ ಬಾಕಿ",
        UNACCOUNTED_PIECES: "ಲೆಕ್ಕವಿಲ್ಲದ ಪೀಸ್‌ಗಳು ಬಗೆಹರಿದಿಲ್ಲ",
        UNPAID_BALANCE: "ಬರಬೇಕಾದ ಬಾಕಿ ಉಳಿದಿದೆ",
        UNAPPLIED_ADVANCE: "ಹೊಂದಾಣಿಕೆಯಾಗದ ಮುಂಗಡ / ಕ್ರೆಡಿಟ್",
      },
      reopenNote:
        "ಮುಂದಿನ ಪಾವತಿ ಅಥವಾ ಮರುಕೆಲಸ ದಾಖಲಿಸಬೇಕೇ? ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ತೆರೆಯಿರಿ — ಹಳೆಯ ದಾಖಲೆಗಳೆಲ್ಲಾ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.",
      preservedHistoryBadge: "ಸಂಪೂರ್ಣ ಇತಿಹಾಸ ಸುರಕ್ಷಿತ",
    },
    reworkResolution: {
      title: "ಮರುಕೆಲಸದ ಪೀಸ್‌ಗಳನ್ನು ಇತ್ಯರ್ಥಪಡಿಸಿ",
      helperText:
        "ತಿದ್ದುಪಡಿಗೆ ಬಂದ ಪೀಸ್‌ಗಳಲ್ಲಿ ಎಷ್ಟು ಸ್ವೀಕೃತ ಅಥವಾ ತಿರಸ್ಕೃತವಾಗಿವೆ ಎಂದು ದಾಖಲಿಸಿ. ಒಟ್ಟು ಬಾಕಿ ಮರುಕೆಲಸಕ್ಕಿಂತ ಹೆಚ್ಚಾಗಬಾರದು.",
      fromReworkHint:
        "ಇದು ಬಾಕಿ ಮರುಕೆಲಸದಿಂದಲೇ ಬದಲಾಗುತ್ತದೆ — ವಿತರಿಸಿದ ಎಣಿಕೆ ಎರಡು ಬಾರಿ ಸೇರುವುದಿಲ್ಲ.",
      acceptedFromReworkLabel: "ಮರುಕೆಲಸದಿಂದ ಸ್ವೀಕೃತ",
      rejectedFromReworkLabel: "ಮರುಕೆಲಸದಿಂದ ತಿರಸ್ಕೃತ",
      unaccountedFromReworkLabel: "ಲೆಕ್ಕವಿಲ್ಲದವು ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ",
      remainingReworkPreview: "ಇನ್ನೂ ಉಳಿದಿರುವ ಮರುಕೆಲಸ",
    },
    followUp: {
      attachedToLabel: "ಇದಕ್ಕೆ ಜೋಡಿಸಲಾಗಿದೆ",
      linkToRecordOptionalLabel: "ಬ್ಯಾಚ್ ಅಥವಾ ದಾಖಲೆಗೆ ಲಿಂಕ್ ಮಾಡಿ (ಐಚ್ಛಿಕ)",
    },
    eventHistory: {
      heading: "ಪಾಸ್‌ಬುಕ್ ದಾಖಲೆಗಳ ಇತಿಹಾಸ",
      showSupersededToggle: "ತಿದ್ದುಪಡಿ ಮಾಡಿದ ಹಳೆಯ ಇತಿಹಾಸ ತೋರಿಸಿ",
      correctAction: "ತಿದ್ದುಪಡಿ",
      deleteAction: "ಅಳಿಸಿ",
      supersededByPrefix: "ಇದರಿಂದ ಬದಲಾಯಿಸಲಾಗಿದೆ:",
      emptyEvents: "ಈ ಬ್ಯಾಚ್‌ನಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲೆಗಳಿಲ್ಲ.",
    },
    receiptPreview: {
      receiptTitle: "ಕಾರ್ಮಿಕರು ದಾಖಲಿಸಿದ ಪಾಸ್‌ಬುಕ್ ಸಾರಾಂಶ",
      workerReportedDisclaimer:
        "ಇದು ಕಾರ್ಮಿಕರ ವೈಯಕ್ತಿಕ ದಾಖಲೆ ಮಾತ್ರ — ಗುತ್ತಿಗೆದಾರರಿಂದ ದೃಢಪಟ್ಟದ್ದಲ್ಲ ಅಥವಾ ಕಾನೂನು ಪುರಾವೆಯಲ್ಲ.",
      includeExpensesToggle: "ನಕಲಿಸುವ ಪಠ್ಯದಲ್ಲಿ ವೈಯಕ್ತಿಕ ವೆಚ್ಚಗಳನ್ನು ಸೇರಿಸಿ (ಸಾಮಾನ್ಯವಾಗಿ ಆಫ್)",
      copyReceiptText: "ರಸೀದಿ ಪಠ್ಯ ನಕಲಿಸಿ",
      copiedNotice: "ರಸೀದಿ ಸಾರಾಂಶ ಕ್ಲಿಪ್‌ಬೋರ್ಡ್‌ಗೆ ನಕಲಿಸಲಾಗಿದೆ.",
      copyFailedNotice: "ಸ್ವಯಂಚಾಲಿತವಾಗಿ ನಕಲಿಸಲು ಆಗಲಿಲ್ಲ — ಕೆಳಗಿನ ಪಠ್ಯವನ್ನು ಆರಿಸಿ ನಕಲಿಸಿ.",
      closeAction: "ಮುಚ್ಚಿ",
    },
  },
  earnings: {
    pageHeading: "ಗಳಿಕೆ ಮತ್ತು ವೆಚ್ಚಗಳು",
    zone1Confirmed: {
      heading: "ದೃಢಪಡಿಸಿದ ಗಳಿಕೆ ಮತ್ತು ಪಾವತಿ",
      acceptedEarnedHint: "ಸ್ವೀಕೃತ ಪೀಸ್‌ಗಳಿಂದ ಮಾತ್ರ",
      receivedHint: "ನಿಮಗೆ ಈಗಾಗಲೇ ಸಿಕ್ಕ ಹಣ",
      outstandingHint: "ಗುತ್ತಿಗೆದಾರರಿಂದ ಬರಬೇಕಾದ ಬಾಕಿ",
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
    embroidery: "എംബ്രോയ്ഡറി / കസവ്",
    piecework: "പീസ് വർക്ക്",
  },
  workPicker: {
    hearOptionsBtn: "ജോലി വിവരങ്ങൾ കേൾക്കൂ",
    stopAudioBtn: "ശബ്ദം നിർത്തുക",
    spokenOptionsSummary:
      "ചിത്രങ്ങൾ കണ്ട് നിങ്ങളുടെ ജോലി തിരഞ്ഞെടുക്കുക: 1, തയ്യൽ — തുണി, ചെരുപ്പ്, ബാഗ് തയ്ക്കുന്നത്. 2, മടക്കിത്തയ്യൽ — അരിക് മടക്കി തയ്ക്കുന്നത്. 3, പാക്കിംഗ് — സാധനങ്ങൾ പെട്ടിയിലോ കെട്ടിലോ ആക്കുന്നത്. 4, മുത്തു തയ്യൽ — മുത്തുകളും കല്ലുകളും തുന്നുന്നത്. മറ്റു ജോലികൾക്കായി 'മറ്റു ജോലി' അമർത്തി അഗർബത്തി, പൂമാല, പപ്പടം തിരഞ്ഞെടുക്കുകയോ സംസാരിക്കുകയോ ചെയ്യാം.",
    primaryTiles: {
      stitching: {
        title: "തയ്യൽ (Stitching)",
        description: "ചെരുപ്പ്, ബാഗ് അല്ലെങ്കിൽ തുണി തയ്യൽ",
      },
      hemming: {
        title: "മടക്കിത്തയ്യൽ (Hemming)",
        description: "തുണിയുടെ അരിക് മടക്കി തയ്ക്കുന്നത്",
      },
      packing: {
        title: "പാക്കിംഗ്",
        description: "പെട്ടി, കെട്ട് & പാഴ്സൽ പാക്കിംഗ്",
      },
      beading: {
        title: "മുത്തു തയ്യൽ (Beading)",
        description: "മുത്ത്, കല്ല്, മണി തുന്നൽ",
      },
    },
    otherTile: {
      title: "മറ്റു ജോലി / എന്റെ സ്വന്തം ജോലി",
      description: "അഗർബത്തി, പൂമാല, പപ്പടം, വളകൾ അല്ലെങ്കിൽ മറ്റേതെങ്കിലും ജോലി",
    },
    quickCraftsHeading: "സാധാരണ കൈത്തൊഴിലുകൾ",
    quickCrafts: [
      { id: "agarbatti", label: "അഗർബത്തി", fillValue: "അഗർബത്തി" },
      { id: "garland", label: "പൂമാല", fillValue: "പൂമാല" },
      { id: "papad", label: "പപ്പടം", fillValue: "പപ്പടം" },
      { id: "bangles", label: "വളകൾ", fillValue: "വളകൾ" },
      { id: "weaving", label: "കുട്ട / പായ നെയ്ത്ത്", fillValue: "കുട്ട / പായ നെയ്ത്ത്" },
      { id: "embroidery", label: "എംബ്രോയ്ഡറി / കസവ്", fillValue: "എംബ്രോയ്ഡറി / കസവ്" },
      { id: "tailoring", label: "ടെയിലറിംഗ് / ബ്ലൗസ്", fillValue: "ടെയിലറിംഗ് / ബ്ലൗസ്" },
      { id: "assembly", label: "അസംബ്ലി / തരംതിരിക്കൽ", fillValue: "അസംബ്ലി / തരംതിരിക്കൽ" },
    ],
    customInputLabel: "നിങ്ങളുടെ ജോലി എഴുതുക അല്ലെങ്കിൽ പറയുക",
    customInputPlaceholder: "നിങ്ങൾ ചെയ്യുന്ന ഏത് ജോലിയും എഴുതുകയോ പറയുകയോ ചെയ്യാം",
    speakWorkBtn: "ജോലി പറയൂ",
    listeningWorkBtn: "കേൾക്കുന്നു...",
    voiceWorkFallbackError: "ജോലിയുടെ പേര് വ്യക്തമായി കേട്ടില്ല. ദയവായി മുകളിൽ നിന്ന് തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.",
    selectedBadge: "തിരഞ്ഞെടുത്തു",
  },
  draftReview: {
    fields: {
      workType: {
        label: "ജോലിയുടെ തരം",
        help: "ചിത്രമുള്ള കാർഡ് ടാപ്പ് ചെയ്യുക, അല്ലെങ്കിൽ മറ്റു ജോലികൾക്കായി 'മറ്റു ജോലി' തിരഞ്ഞെടുക്കുക.",
        placeholder: "നിങ്ങൾ ചെയ്യുന്ന ഏത് ജോലിയും എഴുതുകയോ പറയുകയോ ചെയ്യാം",
        otherLabel: "മറ്റു ജോലി (സംസാരിക്കുക അല്ലെങ്കിൽ എഴുതുക)",
      },
    },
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
    rework_resolved: "റീവർക്ക് പീസുകളുടെ തീർപ്പാക്കൽ രേഖപ്പെടുത്തി",
    payment_received: "തുക ലഭിച്ചു",
    payment_refunded: "തുക തിരികെ നൽകി",
    expense_recorded: "ചെലവ് രേഖപ്പെടുത്തി",
    work_time_recorded: "ജോലി സമയം രേഖപ്പെടുത്തി",
    discrepancy_noted: "വ്യത്യാസം രേഖപ്പെടുത്തി",
    order_amended: "ബാച്ച് വിവരങ്ങൾ തിരുത്തി",
    order_closed: "വർക്ക് ബാച്ച് അടച്ചു",
    order_reopened: "വർക്ക് ബാച്ച് വീണ്ടും തുറന്നു",
    effective: "കൃത്യം",
    superseded: "തിരുത്തപ്പെട്ടു",
  },
  flagCodes: {
    OVERDUE_BALANCE: "തുക കുടിശ്ശിക",
    UNACCOUNTED_PIECES: "കണക്കിൽപ്പെടാത്ത പീസുകൾ",
    REWORK_PENDING: "റീവർക്ക് ബാക്കി",
    DISCREPANCY_NOTED: "വ്യത്യാസം രേഖപ്പെടുത്തി",
    CLOSED_UNRESOLVED: "ബാക്കി തുകയോ പീസുകളോ ഉള്ളതിനാൽ അപൂർണ്ണമായി അടച്ചു",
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
    activeBadge: "സജീവം",
    emptyHeading: "ഇതുവരെ വർക്ക് ബാച്ചുകളൊന്നുമില്ല",
    emptyDescription: "ശബ്ദം വഴിയോ താഴെയുള്ള ബട്ടൺ വഴിയോ ആദ്യ ബാച്ച് ആരംഭിക്കുക.",
    createBatchCta: "പുതിയ ബാച്ച് തുടങ്ങുക",
    loadCanonicalSampleCta: "മാതൃകാ ലക്ഷ്മി ബാച്ച് ലോഡ് ചെയ്യുക",
    batchSwitcherTitle: "സജീവ വർക്ക് ബാച്ച് തിരഞ്ഞെടുക്കുക",
    batchSwitcherHint:
      "സജീവ ബാച്ച് മാറ്റിയാൽ തുടർന്നുള്ള വിവരങ്ങൾ ആ ബാച്ചിലേക്ക് ചേർക്കും.",
    workStatusLabels: {
      in_progress: "ജോലി നടക്കുന്നു",
      delivered_with_rework: "ഡെലിവറി കഴിഞ്ഞു · റീവർക്ക് ബാക്കി",
      delivered_with_unaccounted: "ഡെലിവറി കഴിഞ്ഞു · കണക്കിൽപ്പെടാത്തവ",
      work_completed: "ജോലി പൂർത്തിയായി",
    },
    settlementStatusLabels: {
      rate_pending: "നിരക്ക് നിശ്ചയിച്ചിട്ടില്ല",
      no_earnings_yet: "ഇതുവരെ വരുമാനമില്ല",
      unpaid: "തുക ലഭിച്ചിട്ടില്ല",
      partial_paid: "ഭാഗികമായി ലഭിച്ചു",
      settled: "കണക്ക് തീർത്തു",
      advance_credit: "അഡ്വാൻസ് / ക്രെഡിറ്റ്",
    },
    closureStateLabels: {
      open: "തുറന്നിരിക്കുന്നു",
      closed_clean: "പൂർണ്ണമായി അടച്ചു",
      closed_unresolved: "ബാക്കിയുള്ളവയോടെ അടച്ചു",
    },
    statusFilters: {
      all: "എല്ലാം",
      active: "സജീവം",
      completed: "പൂർത്തിയായത്",
      closed: "അടച്ചവ",
      unresolved_closed: "തീരാത്തവയായി അടച്ചത്",
    },
    reconciliationHeading: "4-തരം പീസ് കണക്കെടുപ്പ്",
    conservationRuleLabel: "നൽകിയത് = അംഗീകരിച്ചത് + റീവർക്ക് + നിരസിച്ചത് + കണക്കിൽപ്പെടാത്തത്",
    buckets: {
      accepted: {
        title: "അംഗീകരിച്ചത്",
        subtitle: "ഉറപ്പായ വരുമാനത്തിൽ ഉൾപ്പെടുത്തിയത്",
      },
      rework: {
        title: "തിരുത്തൽ / റീവർക്ക്",
        subtitle: "ശരിയാക്കാൻ തിരിച്ചയച്ചത് — വീണ്ടും അംഗീകരിക്കും വരെ വരുമാനമല്ല",
      },
      rejected: {
        title: "നിരസിച്ചത്",
        subtitle: "അംഗീകരിച്ചില്ല — ഇതിന് കൂലി ഇല്ല",
      },
      unaccounted: {
        title: "കണക്കിൽപ്പെടാത്തത്",
        subtitle: "കാണാത്ത പീസുകൾ — കോൺട്രാക്ടറുമായി പരിശോധിക്കുക",
      },
    },
    dueDatesHeading: "നിശ്ചയിച്ച തീയതികളും നിലയും",
    deliveryDueLabel: "ഡെലിവറി തീയതി (IST)",
    paymentDueLabel: "തുക ലഭിക്കേണ്ട തീയതി (IST)",
    notOverdueBlankNote: "തീയതി നൽകിയിട്ടില്ല — കാലാവധി കഴിഞ്ഞതായി കാണിക്കില്ല.",
    dueTodayBadge: "ഇന്ന് അവസാന തീയതി",
    overdueBadge: "തുക ലഭിക്കേണ്ട തീയതി കഴിഞ്ഞു",
    actions: {
      addProgressExpense: "തീർത്ത ജോലി + ചെലവ്",
      recordDeliverySplit: "ഡെലിവറി വിവരങ്ങൾ ചേർക്കുക",
      correctDeliverySplit: "ഡെലിവറി വിവരങ്ങൾ തിരുത്തുക",
      resolveRework: "റീവർക്ക് തീർപ്പാക്കുക",
      recordPaymentRefund: "പേയ്‌മെന്റ് / റീഫണ്ട് ചേർക്കുക",
      recordFollowUpPayment: "തുടർ പേയ്‌മെന്റ് രേഖപ്പെടുത്തുക",
      logExpenseTimeNote: "ചെലവ് / സമയം / കുറിപ്പ്",
      editOrderTerms: "ബാച്ച് വിവരങ്ങൾ തിരുത്തുക",
      closeBatch: "ബാച്ച് അടയ്ക്കുക",
      reopenBatch: "ബാച്ച് വീണ്ടും തുറക്കുക",
      sharePreviewReceipt: "രസീത് പ്രിവ്യൂ പങ്കിടുക",
      deleteBatch: "ബാച്ച് ഒഴിവാക്കുക",
      setActive: "സജീവമാക്കുക",
      inspectBatch: "ജോലി കാണുക",
      newBatch: "പുതിയ വർക്ക് ബാച്ച്",
    },
    closure: {
      heading: "ബാച്ച് ക്ലോഷർ",
      cleanCloseLabel: "ബാച്ച് അടയ്ക്കുക (കണക്ക് പൂർണ്ണം)",
      unresolvedCloseLabel: "ബാക്കിയുള്ള കാര്യങ്ങളോടെ അടയ്ക്കുക",
      unresolvedWarning:
        "ഈ ബാച്ചിൽ ഇനിയും പണമോ നിരക്കോ പീസുകളോ ബാക്കിയുണ്ട്. അടച്ചാലും ഈ വിവരങ്ങൾ നിങ്ങളുടെ പാസ്ബുക്കിൽ വ്യക്തമായി സൂക്ഷിക്കും.",
      reasonLabel: "അടയ്ക്കാനുള്ള കാരണം അല്ലെങ്കിൽ കുറിപ്പ് (ഐച്ഛികം)",
      reasonPlaceholder: "ഉദാ: മുഴുവൻ തുകയും ലഭിച്ചു, അല്ലെങ്കിൽ ഇപ്പോൾ നിർത്തിവയ്ക്കുന്നു",
      unresolvedReasonLabels: {
        MISSING_RATE: "നിശ്ചയിച്ച നിരക്ക് ചേർത്തിട്ടില്ല",
        UNDELIVERED_WORK: "നൽകാനുള്ള ജോലി ബാക്കിയുണ്ട്",
        UNRESOLVED_REWORK: "റീവർക്ക് പീസുകൾ തീർപ്പാക്കിയിട്ടില്ല",
        UNACCOUNTED_PIECES: "കണക്കിൽപ്പെടാത്ത പീസുകൾ ബാക്കിയാണ്",
        UNPAID_BALANCE: "കിട്ടാനുള്ള തുക ബാക്കിയാണ്",
        UNAPPLIED_ADVANCE: "ഉപയോഗിക്കാത്ത അഡ്വാൻസ് / ക്രെഡിറ്റ്",
      },
      reopenNote:
        "തുടർ പേയ്‌മെന്റോ റീവർക്കോ രേഖപ്പെടുത്തണോ? എപ്പോൾ വേണമെങ്കിലും ഈ ബാച്ച് വീണ്ടും തുറക്കാം — പഴയ വിവരങ്ങളൊന്നും നഷ്ടപ്പെടില്ല.",
      preservedHistoryBadge: "പഴയ വിവരങ്ങൾ സുരക്ഷിതം",
    },
    reworkResolution: {
      title: "റീവർക്ക് പീസുകൾ തീർപ്പാക്കുക",
      helperText:
        "തിരുത്തലിന് തിരിച്ചുവന്ന പീസുകളിൽ എത്രയെണ്ണം അംഗീകരിക്കുകയോ നിരസിക്കുകയോ ചെയ്തുവെന്ന് രേഖപ്പെടുത്തുക. ആകെ എണ്ണം ബാക്കിയുള്ള റീവർക്കിൽ കൂടരുത്.",
      fromReworkHint:
        "ഇത് റീവർക്ക് ഭാഗത്തുനിന്ന് നേരിട്ട് മാറ്റുന്നു — ആകെ ഡെലിവറി എണ്ണം ഇരട്ടിക്കില്ല.",
      acceptedFromReworkLabel: "റീവർക്കിൽ നിന്ന് അംഗീകരിച്ചത്",
      rejectedFromReworkLabel: "റീവർക്കിൽ നിന്ന് നിരസിച്ചത്",
      unaccountedFromReworkLabel: "കണക്കിൽപ്പെടാത്തതായി മാറ്റിയത്",
      remainingReworkPreview: "ഇനിയും ബാക്കിയുള്ള റീവർക്ക്",
    },
    followUp: {
      attachedToLabel: "ഇതിനോട് ചേർത്തത്",
      linkToRecordOptionalLabel: "ഒരു ബാച്ചുമായോ രേഖയുമായോ ബന്ധിപ്പിക്കുക (ഐച്ഛികം)",
    },
    eventHistory: {
      heading: "പാസ്ബുക്ക് രേഖകളുടെ ചരിത്രം",
      showSupersededToggle: "തിരുത്തിയ പഴയ വിവരങ്ങൾ കാണിക്കുക",
      correctAction: "തിരുത്തുക",
      deleteAction: "ഒഴിവാക്കുക",
      supersededByPrefix: "ഇതുപയോഗിച്ച് മാറ്റി:",
      emptyEvents: "ഈ ബാച്ചിൽ ഇതുവരെ രേഖകളൊന്നുമില്ല.",
    },
    receiptPreview: {
      receiptTitle: "തൊഴിലാളി രേഖപ്പെടുത്തിയ പാസ്ബുക്ക് സംഗ്രഹം",
      workerReportedDisclaimer:
        "ഇത് തൊഴിലാളിയുടെ വ്യക്തിഗത രേഖ മാത്രമാണ് — കരാറുകാരൻ സാക്ഷ്യപ്പെടുത്തിയതോ നിയമപരമായ തെളിവോ അല്ല.",
      includeExpensesToggle: "പകർത്തുന്ന വിവരങ്ങളിൽ വ്യക്തിഗത ചെലവുകൾ ഉൾപ്പെടുത്തുക (സാധാരണയായി ഓഫ്)",
      copyReceiptText: "രസീത് പകർത്തുക",
      copiedNotice: "രസീത് സംഗ്രഹം ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി.",
      copyFailedNotice: "സ്വയമേവ പകർത്താനായില്ല — താഴെയുള്ള വിവരം തിരഞ്ഞെടുത്ത് പകർത്തുക.",
      closeAction: "അടയ്ക്കുക",
    },
  },
  earnings: {
    pageHeading: "വരുമാനവും ചെലവുകളും",
    zone1Confirmed: {
      heading: "സ്ഥിരീകരിച്ച വരുമാനവും പണവും",
      acceptedEarnedHint: "അംഗീകരിച്ച പീസുകളിൽ നിന്ന് മാത്രം",
      receivedHint: "നിങ്ങൾക്ക് ഇതിനകം ലഭിച്ച പണം",
      outstandingHint: "കോൺട്രാക്ടർ ഇനി തരാനുള്ള ബാക്കി",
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
      embroidery: "Embroidery",
      piecework: "Piecework",
    },
    workPicker: {
      hearOptionsBtn: "Hear Work Options",
      stopAudioBtn: "Stop Audio",
      spokenOptionsSummary:
        "Pick your work from the picture cards: 1, Stitching, sewing shoes, bags, or cloth. 2, Hemming, folding and stitching edges. 3, Packing, putting items into boxes or parcels. 4, Beading, stringing moti, pearls, or stones. Or tap Other to pick crafts like agarbatti, garlands, or papad, or speak your own work.",
      primaryTiles: {
        stitching: {
          title: "Stitching",
          description: "Sewing shoes, bags, or cloth",
        },
        hemming: {
          title: "Hemming",
          description: "Folding & stitching cloth edges",
        },
        packing: {
          title: "Packing",
          description: "Box, bundle & parcel packing",
        },
        beading: {
          title: "Beading",
          description: "Moti, pearl & stone work",
        },
      },
      otherTile: {
        title: "Other / My Own Work",
        description: "Agarbatti, garland, papad, tailoring, or any craft you do",
      },
      quickCraftsHeading: "Quick Everyday Indian Crafts",
      quickCrafts: [
        { id: "agarbatti", label: "Agarbatti", fillValue: "Agarbatti" },
        { id: "garland", label: "Flower Garland / Mala", fillValue: "Flower Garland" },
        { id: "papad", label: "Papad", fillValue: "Papad" },
        { id: "bangles", label: "Bangles", fillValue: "Bangles" },
        { id: "weaving", label: "Basket / Mat Weaving", fillValue: "Basket Weaving" },
        { id: "embroidery", label: "Embroidery / Zari", fillValue: "Embroidery" },
        { id: "tailoring", label: "Tailoring / Blouse", fillValue: "Tailoring / Blouse" },
        { id: "assembly", label: "Assembly / Sorting", fillValue: "Assembly / Sorting" },
      ],
      customInputLabel: "Write or speak your work name",
      customInputPlaceholder: "Or write / speak any work you do",
      speakWorkBtn: "Speak Work",
      listeningWorkBtn: "Listening...",
      voiceWorkFallbackError: "Could not hear your work clearly. Tap a craft above or type it here.",
      selectedBadge: "Selected",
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
      rework_resolved: "Rework pieces resolved",
      payment_received: "Payment received",
      payment_refunded: "Cash refunded",
      expense_recorded: "Material expense logged",
      work_time_recorded: "Work hours logged",
      discrepancy_noted: "Record difference noted",
      order_amended: "Batch details updated",
      order_closed: "Work batch closed",
      order_reopened: "Work batch reopened",
      effective: "Active record",
      superseded: "Superseded",
    },
    flagCodes: {
      OVERDUE_BALANCE: "Past agreed payment date — unpaid balance",
      UNACCOUNTED_PIECES: "Unaccounted pieces — needs clarification",
      REWORK_PENDING: "Pieces returned for correction / rework",
      DISCREPANCY_NOTED: "Difference noted in your records",
      CLOSED_UNRESOLVED: "Closed with unresolved balance or pieces",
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
          help: "Tap a picture card for your work, or choose Other to pick, write, or speak any craft.",
          placeholder: "Or write / speak any work you do",
          otherLabel: "Other work (speak or write)",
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
      workStatusLabels: {
        in_progress: "In progress",
        delivered_with_rework: "Delivered · Rework pending",
        delivered_with_unaccounted: "Delivered · Unaccounted pieces",
        work_completed: "Work completed",
      },
      settlementStatusLabels: {
        rate_pending: "Rate pending",
        no_earnings_yet: "No earnings yet",
        unpaid: "Unpaid",
        partial_paid: "Partially paid",
        settled: "Settled",
        advance_credit: "Advance / Credit",
      },
      closureStateLabels: {
        open: "Open",
        closed_clean: "Closed cleanly",
        closed_unresolved: "Closed · Unresolved",
      },
      statusFilters: {
        all: "All",
        active: "Active",
        completed: "Completed",
        closed: "Closed",
        unresolved_closed: "Closed unresolved",
      },
      reconciliationHeading: "4-Way Piece Reconciliation",
      conservationRuleLabel:
        "Delivered = Accepted + Rework + Rejected + Unaccounted",
      buckets: {
        accepted: {
          title: "Accepted",
          subtitle: "Counted in confirmed earnings",
        },
        rework: {
          title: "Correction / Rework",
          subtitle: "Sent back to fix — not earned pay until re-accepted",
        },
        rejected: {
          title: "Rejected",
          subtitle: "Not accepted — no pay owed",
        },
        unaccounted: {
          title: "Unaccounted",
          subtitle: "Missing pieces — check with contractor",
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
        resolveRework: "Resolve Rework",
        recordPaymentRefund: "Record Payment / Refund",
        recordFollowUpPayment: "Record Follow-Up Payment",
        logExpenseTimeNote: "Log Expense / Time / Note",
        editOrderTerms: "Edit Batch Terms",
        closeBatch: "Close Batch",
        reopenBatch: "Reopen Batch",
        sharePreviewReceipt: "Share Preview Receipt",
        deleteBatch: "Delete Batch",
        setActive: "Set Active",
        inspectBatch: "View work",
        newBatch: "New Work Batch",
      },
      closure: {
        heading: "Batch Closure",
        cleanCloseLabel: "Close batch (all settled)",
        unresolvedCloseLabel: "Close with unresolved items",
        unresolvedWarning:
          "This batch still has pending balance, rate, or pieces. Closing keeps those open items clearly marked in your passbook so nothing is lost.",
        reasonLabel: "Closure reason or note (optional)",
        reasonPlaceholder: "e.g., Final payment settled, or pausing this batch for now",
        unresolvedReasonLabels: {
          MISSING_RATE: "Agreed rate missing",
          UNDELIVERED_WORK: "Undelivered work remaining",
          UNRESOLVED_REWORK: "Rework pieces still pending",
          UNACCOUNTED_PIECES: "Unaccounted pieces unresolved",
          UNPAID_BALANCE: "Unpaid balance remaining",
          UNAPPLIED_ADVANCE: "Unapplied advance / credit",
        },
        reopenNote:
          "Need to log a follow-up payment or resolve rework? Reopen this batch anytime—all prior records stay intact.",
        preservedHistoryBadge: "History preserved",
      },
      reworkResolution: {
        title: "Resolve Rework Pieces",
        helperText:
          "Record what happened to returned rework pieces. Accepted pieces earn pay; total resolved cannot exceed pending rework.",
        fromReworkHint:
          "Moves pieces directly out of pending rework without double-counting delivered pieces.",
        acceptedFromReworkLabel: "Accepted from rework",
        rejectedFromReworkLabel: "Rejected from rework",
        unaccountedFromReworkLabel: "Marked unaccounted",
        remainingReworkPreview: "Rework still remaining",
      },
      followUp: {
        attachedToLabel: "Attached to",
        linkToRecordOptionalLabel: "Link to a batch or record (optional)",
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
        acceptedEarnedHint: "From accepted pieces only",
        received: "Received",
        receivedHint: "Already paid to you",
        outstanding: "Outstanding",
        outstandingHint: "Contractor still owes you",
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
      beading: "मोती / बीडिंग काम",
      embroidery: "कढ़ाई / ज़री",
      piecework: "पीस-रेट काम",
    },
    workPicker: {
      hearOptionsBtn: "काम के विकल्प सुनें",
      stopAudioBtn: "आवाज़ रोकें",
      spokenOptionsSummary:
        "तस्वीर देखकर अपना काम चुनें: पहला, सिलाई — जूते, बैग या कपड़े सिलना। दूसरा, हेमिंग या तुरपाई — कपड़े का किनारा मोड़कर सिलना। तीसरा, पैकिंग — सामान को डिब्बे या बंडल में पैक करना। चौथा, मोती या बीडिंग काम। या 'अन्य काम' चुनकर अगरबत्ती, फूल माला, पापड़ चुनें या बोलकर अपना काम बताएँ।",
      primaryTiles: {
        stitching: {
          title: "सिलाई (Stitching)",
          description: "जूते, बैग या कपड़े सिलना",
        },
        hemming: {
          title: "हेमिंग / तुरपाई",
          description: "कपड़े का किनारा मोड़कर सिलना",
        },
        packing: {
          title: "पैकिंग (Packing)",
          description: "डिब्बे, पैकेट या बंडल बाँधना",
        },
        beading: {
          title: "मोती / बीडिंग",
          description: "मोती, नग या मनके पिरोना",
        },
      },
      otherTile: {
        title: "अन्य / मेरा खुद का काम",
        description: "अगरबत्ती, फूल माला, पापड़, चूड़ी, टेलरिंग या कोई भी काम",
      },
      quickCraftsHeading: "रोज़मर्रा के घरेलू काम",
      quickCrafts: [
        { id: "agarbatti", label: "अगरबत्ती (Agarbatti)", fillValue: "अगरबत्ती" },
        { id: "garland", label: "फूल माला / गजरा", fillValue: "फूल माला" },
        { id: "papad", label: "पापड़", fillValue: "पापड़" },
        { id: "bangles", label: "चूड़ियाँ", fillValue: "चूड़ियाँ" },
        { id: "weaving", label: "टोकरी / चटाई बुनाई", fillValue: "टोकरी / चटाई बुनाई" },
        { id: "embroidery", label: "कढ़ाई / ज़री", fillValue: "कढ़ाई / ज़री" },
        { id: "tailoring", label: "टेलरिंग / ब्लाउज", fillValue: "टेलरिंग / ब्लाउज" },
        { id: "assembly", label: "असेंबली / छँटाई", fillValue: "असेंबली / छँटाई" },
      ],
      customInputLabel: "अपना काम लिखें या बोलकर बताएँ",
      customInputPlaceholder: "आप जो भी काम करती हैं वह लिखें या बोलें",
      speakWorkBtn: "काम बोलें",
      listeningWorkBtn: "सुन रहे हैं...",
      voiceWorkFallbackError: "काम का नाम साफ़ सुनाई नहीं दिया। कृपया ऊपर से चुनें या लिखें।",
      selectedBadge: "चुना गया",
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
      rework_resolved: "सुधार (रीवर्क) पीस का निपटारा",
      payment_received: "भुगतान मिला",
      payment_refunded: "पैसा वापस दिया",
      expense_recorded: "सामान / धागा खर्च दर्ज",
      work_time_recorded: "काम का समय दर्ज",
      discrepancy_noted: "हिसाब में अंतर नोट हुआ",
      order_amended: "बैच विवरण बदला गया",
      order_closed: "काम बैच बंद किया गया",
      order_reopened: "काम बैच फिर से खोला गया",
      effective: "सक्रिय रिकॉर्ड",
      superseded: "पुराना (बदला गया)",
    },
    flagCodes: {
      OVERDUE_BALANCE: "तय तारीख निकल चुकी है — बकाया राशि बाकी",
      UNACCOUNTED_PIECES: "हिसाब-बाकी पीस — स्पष्टीकरण ज़रूरी",
      REWORK_PENDING: "सुधार / रीवर्क के लिए लौटाए गए पीस",
      DISCREPANCY_NOTED: "आपके रिकॉर्ड में अंतर दर्ज है",
      CLOSED_UNRESOLVED: "बकाया या अधूरे पीस के साथ बंद",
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
          help: "तस्वीर वाला काम चुनें, या कोई और काम चुनने, लिखने या बोलने के लिए 'अन्य' दबाएँ।",
          placeholder: "आप जो भी काम करती हैं वह लिखें या बोलें",
          otherLabel: "अन्य काम (बोलें या लिखें)",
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
      workStatusLabels: {
        in_progress: "काम चल रहा है",
        delivered_with_rework: "डिलीवरी हुई · सुधार बाकी",
        delivered_with_unaccounted: "डिलीवरी हुई · हिसाब-बाकी पीस",
        work_completed: "काम पूरा हुआ",
      },
      settlementStatusLabels: {
        rate_pending: "रेट तय होना बाकी",
        no_earnings_yet: "अभी कमाई दर्ज नहीं",
        unpaid: "भुगतान बाकी",
        partial_paid: "आंशिक भुगतान मिला",
        settled: "हिसाब पूरा",
        advance_credit: "एडवांस / अतिरिक्त जमा",
      },
      closureStateLabels: {
        open: "खुला है",
        closed_clean: "साफ़ बंद (हिसाब पूरा)",
        closed_unresolved: "अधूरे हिसाब के साथ बंद",
      },
      statusFilters: {
        all: "सभी",
        active: "चालू",
        completed: "पूरा हुआ",
        closed: "बंद",
        unresolved_closed: "अधूरे बंद",
      },
      reconciliationHeading: "4-तरफ़ा पीस मिलान",
      conservationRuleLabel: "डिलीवर = स्वीकृत + सुधार + अस्वीकृत + हिसाब-बाकी",
      buckets: {
        accepted: {
          title: "स्वीकृत",
          subtitle: "पक्की कमाई में गिने गए",
        },
        rework: {
          title: "सुधार / रीवर्क",
          subtitle: "ठीक करने को लौटाए — दोबारा स्वीकृति तक कमाई नहीं",
        },
        rejected: {
          title: "अस्वीकृत",
          subtitle: "स्वीकार नहीं हुए — इनकी कमाई नहीं जुड़ेगी",
        },
        unaccounted: {
          title: "हिसाब-बाकी",
          subtitle: "हिसाब से कम पीस — ठेकेदार से पूछें",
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
        resolveRework: "सुधार (रीवर्क) निपटाएँ",
        recordPaymentRefund: "भुगतान / रिफ़ंड दर्ज करें",
        recordFollowUpPayment: "फॉलो-अप भुगतान दर्ज करें",
        logExpenseTimeNote: "खर्च / समय / नोट दर्ज करें",
        editOrderTerms: "बैच की शर्तें बदलें",
        closeBatch: "बैच बंद करें",
        reopenBatch: "बैच फिर खोलें",
        sharePreviewReceipt: "रसीद प्रीव्यू शेयर करें",
        deleteBatch: "बैच हटाएँ",
        setActive: "सक्रिय बनाएँ",
        inspectBatch: "काम देखें",
        newBatch: "नया काम बैच",
      },
      closure: {
        heading: "बैच बंद करना",
        cleanCloseLabel: "बैच बंद करें (पूरा हिसाब साफ)",
        unresolvedCloseLabel: "बकाया / अधूरे मुद्दों के साथ बंद करें",
        unresolvedWarning:
          "इस बैच में अभी कुछ पैसा, रेट या पीस बाकी हैं। बंद करने पर भी ये अधूरे बिंदु आपकी पासबुक में साफ़ दिखते रहेंगे।",
        reasonLabel: "बंद करने का कारण या नोट (वैकल्पिक)",
        reasonPlaceholder: "जैसे: पूरा हिसाब हो गया, या अभी यह बैच यहीं बंद कर रहे हैं",
        unresolvedReasonLabels: {
          MISSING_RATE: "तय रेट अभी दर्ज नहीं",
          UNDELIVERED_WORK: "डिलीवरी बाकी काम शेष",
          UNRESOLVED_REWORK: "सुधार (रीवर्क) पीस बाकी",
          UNACCOUNTED_PIECES: "हिसाब-बाकी पीस अनसुलझे",
          UNPAID_BALANCE: "बकाया पैसा मिलना बाकी",
          UNAPPLIED_ADVANCE: "असमायोजित एडवांस / क्रेडिट",
        },
        reopenNote:
          "बाद में आया भुगतान या सुधार दर्ज करना हो? आप कभी भी यह बैच फिर से खोल सकते हैं — पुराना पूरा इतिहास सुरक्षित रहता है।",
        preservedHistoryBadge: "पूरा इतिहास सुरक्षित",
      },
      reworkResolution: {
        title: "सुधार (रीवर्क) पीस का निपटारा",
        helperText:
          "लौटाए गए पीसों का नतीजा लिखें। स्वीकृत पीसों की कमाई जुड़ेगी; कुल गिनती बाकी रीवर्क से अधिक नहीं हो सकती।",
        fromReworkHint:
          "यह पीस सीधे रीवर्क पूल से आगे बढ़ता है — कुल डिलीवर गिनती दो बार नहीं बढ़ती।",
        acceptedFromReworkLabel: "सुधार के बाद स्वीकृत",
        rejectedFromReworkLabel: "सुधार से अस्वीकृत",
        unaccountedFromReworkLabel: "हिसाब-बाकी में दर्ज",
        remainingReworkPreview: "बाकी बचा रीवर्क",
      },
      followUp: {
        attachedToLabel: "इससे जुड़ा है",
        linkToRecordOptionalLabel: "किसी बैच या रिकॉर्ड से जोड़ें (वैकल्पिक)",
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
        acceptedEarnedHint: "सिर्फ़ स्वीकृत पीसों की कमाई",
        received: "मिला पैसा",
        receivedHint: "जो पैसा आपको मिल चुका",
        outstanding: "बाकी पैसा",
        outstandingHint: "ठेकेदार से इतना मिलना बाकी",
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
      beading: "பாசி வேலை (Beading)",
      embroidery: "எம்பிராய்டரி / ஜரிகை",
      piecework: "எண்ணிக்கை வேலை",
    },
    workPicker: {
      hearOptionsBtn: "வேலை வகைகளைக் கேளுங்கள்",
      stopAudioBtn: "ஒலியை நிறுத்து",
      spokenOptionsSummary:
        "படத்தைப் பார்த்து உங்கள் வேலையைத் தேர்ந்தெடுக்கவும்: 1, தையல் — காலணி, பை அல்லது துணி தையல். 2, ஓரத்தையல் — துணியின் ஓரத்தை மடித்துத் தைப்பது. 3, பேக்கிங் — பொருட்களைப் பெட்டியில் அல்லது கட்டில் அடுக்குவது. 4, பாசி வேலை — பாசி, முத்து அல்லது கல் கோர்ப்பது. வேறு வேலை என்றால் 'மற்ற வேலை' தட்டி ஊதுபத்தி, பூ மாலை, அப்பளம் தேர்வு செய்யலாம் அல்லது பேசலாம்.",
      primaryTiles: {
        stitching: {
          title: "தையல் (Stitching)",
          description: "காலணி, பை அல்லது துணி தையல்",
        },
        hemming: {
          title: "ஓரத்தையல் / ஹெம்மிங்",
          description: "துணி ஓரம் மடித்துத் தைப்பது",
        },
        packing: {
          title: "பேக்கிங் (Packing)",
          description: "பெட்டி, கட்டு & பார்சல் அடுக்குவது",
        },
        beading: {
          title: "பாசி வேலை (Beading)",
          description: "பாசி, முத்து & கல் கோர்ப்பது",
        },
      },
      otherTile: {
        title: "மற்ற வேலை / என் சொந்த வேலை",
        description: "ஊதுபத்தி, பூ மாலை, அப்பளம், வளையல் அல்லது எந்த வேலையும்",
      },
      quickCraftsHeading: "வழக்கமான கைத்தொழில்கள்",
      quickCrafts: [
        { id: "agarbatti", label: "ஊதுபத்தி", fillValue: "ஊதுபத்தி" },
        { id: "garland", label: "பூ மாலை", fillValue: "பூ மாலை" },
        { id: "papad", label: "அப்பளம்", fillValue: "அப்பளம்" },
        { id: "bangles", label: "வளையல்", fillValue: "வளையல்" },
        { id: "weaving", label: "கூடை / பாய் நெசவு", fillValue: "கூடை / பாய் நெசவு" },
        { id: "embroidery", label: "எம்பிராய்டரி / ஜரிகை", fillValue: "எம்பிராய்டரி / ஜரிகை" },
        { id: "tailoring", label: "டெய்லரிங் / பிளவுஸ்", fillValue: "டெய்லரிங் / பிளவுஸ்" },
        { id: "assembly", label: "அசெம்பிளி / பிரித்தல்", fillValue: "அசெம்பிளி / பிரித்தல்" },
      ],
      customInputLabel: "உங்கள் வேலையின் பெயரை எழுதவும் அல்லது பேசவும்",
      customInputPlaceholder: "நீங்கள் செய்யும் எந்த வேலையையும் எழுதவும் / பேசவும்",
      speakWorkBtn: "வேலையைப் பேசு",
      listeningWorkBtn: "கேட்கிறது...",
      voiceWorkFallbackError: "வேலைப் பெயர் தெளிவாகக் கேட்கவில்லை. மேலே தேர்வு செய்யவும் அல்லது தட்டச்சு செய்யவும்.",
      selectedBadge: "தேர்ந்தெடுக்கப்பட்டது",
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
      rework_resolved: "திருத்தப் பணிகள் முடிக்கப்பட்டன",
      payment_received: "பணம் பெற்றது",
      payment_refunded: "பணம் திருப்பித் தந்தது",
      expense_recorded: "பொருள் / நூல் செலவு பதிவு",
      work_time_recorded: "வேலை நேரம் பதிவு",
      discrepancy_noted: "கணக்கு வேறுபாடு குறிப்பு",
      order_amended: "தொகுப்பு விவரம் மாற்றப்பட்டது",
      order_closed: "வேலைத் தொகுப்பு மூடப்பட்டது",
      order_reopened: "வேலைத் தொகுப்பு மீண்டும் திறக்கப்பட்டது",
      effective: "நடப்பு பதிவு",
      superseded: "மாற்றப்பட்ட பழைய பதிவு",
    },
    flagCodes: {
      OVERDUE_BALANCE: "ஒப்புக்கொண்ட பணத் தேதி கடந்துள்ளது — நிலுவைத் தொகை உள்ளது",
      UNACCOUNTED_PIECES: "கணக்கில் சேராத உருப்படிகள் — தெளிவுபடுத்தல் தேவை",
      REWORK_PENDING: "திருத்தத்திற்காகத் திரும்பி வந்த உருப்படிகள்",
      DISCREPANCY_NOTED: "உங்கள் பதிவுகளில் வேறுபாடு குறிக்கப்பட்டுள்ளது",
      CLOSED_UNRESOLVED: "நிலுவைத் தொகை அல்லது பீஸ்களுடன் மூடப்பட்டது",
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
          help: "படத்தைப் பார்த்து வேலையைத் தேர்ந்தெடுக்கவும், அல்லது வேறு வேலையைத் தேர்ந்தெடுக்க, எழுத, பேச 'மற்ற வேலை' அழுத்தவும்.",
          placeholder: "நீங்கள் செய்யும் எந்த வேலையையும் எழுதவும் / பேசவும்",
          otherLabel: "மற்ற வேலை (பேசவும் அல்லது எழுதவும்)",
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
      workStatusLabels: {
        in_progress: "வேலை நடக்கிறது",
        delivered_with_rework: "வழங்கியது · திருத்தம் நிலுவையில்",
        delivered_with_unaccounted: "வழங்கியது · கணக்கில் சேராதவை உள்ளன",
        work_completed: "வேலை முடிந்தது",
      },
      settlementStatusLabels: {
        rate_pending: "விலை முடிவு நிலுவையில்",
        no_earnings_yet: "இன்னும் வருமானம் இல்லை",
        unpaid: "பணம் வரவில்லை",
        partial_paid: "பகுதி பணம் பெற்றது",
        settled: "கணக்கு முடிந்தது",
        advance_credit: "முன்பணம் / கடன் வரவு",
      },
      closureStateLabels: {
        open: "திறந்துள்ளது",
        closed_clean: "முழுமையாக மூடப்பட்டது",
        closed_unresolved: "தீராத கணக்குடன் மூடப்பட்டது",
      },
      statusFilters: {
        all: "அனைத்தும்",
        active: "நடப்பில்",
        completed: "முடிந்தது",
        closed: "மூடப்பட்டது",
        unresolved_closed: "தீராமல் மூடியவை",
      },
      reconciliationHeading: "4-வகை எண்ணிக்கை சரிபார்ப்பு",
      conservationRuleLabel:
        "வழங்கியது = ஏற்றது + திருத்தம் + நிராகரித்தது + கணக்கில் சேராதது",
      buckets: {
        accepted: {
          title: "ஏற்கப்பட்டது",
          subtitle: "உறுதியான வருமானத்தில் சேர்க்கப்பட்டது",
        },
        rework: {
          title: "திருத்தம் / ரீவொர்க்",
          subtitle: "சரிசெய்யத் திரும்பியது — மீண்டும் ஏற்கும் வரை வருமானமில்லை",
        },
        rejected: {
          title: "நிராகரிக்கப்பட்டது",
          subtitle: "ஏற்கப்படாதது — இதற்கு வருமானமில்லை",
        },
        unaccounted: {
          title: "கணக்கில் சேராதது",
          subtitle: "கணக்கில் வராத பீஸ்கள் — ஒப்பந்ததாரரிடம் சரிபார்க்கவும்",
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
        resolveRework: "திருத்தப் பணியை முடி",
        recordPaymentRefund: "பணம் / திருப்பம் பதிவு செய்",
        recordFollowUpPayment: "தொடர் பணவரவைப் பதிவு செய்",
        logExpenseTimeNote: "செலவு / நேரம் / குறிப்பு",
        editOrderTerms: "தொகுப்பு விவரத்தைத் திருத்து",
        closeBatch: "தொகுப்பை மூடு",
        reopenBatch: "தொகுப்பை மீண்டும் திற",
        sharePreviewReceipt: "ரசீது முன்னோட்டத்தைப் பகிர்",
        deleteBatch: "தொகுப்பை நீக்கு",
        setActive: "செயலில் வை",
        inspectBatch: "வேலைப் பார்",
        newBatch: "புதிய வேலைத் தொகுப்பு",
      },
      closure: {
        heading: "தொகுப்பு மூடல்",
        cleanCloseLabel: "தொகுப்பை மூடு (கணக்கு முழுமை)",
        unresolvedCloseLabel: "நிலுவை விவரங்களுடன் மூடு",
        unresolvedWarning:
          "இந்தத் தொகுப்பில் இன்னும் பணம், விலை அல்லது பீஸ்கள் நிலுவையில் உள்ளன. மூடினாலும் இந்த விவரங்கள் பாஸ்புக்கில் தெளிவாகப் பாதுகாக்கப்படும்.",
        reasonLabel: "மூடுவதற்கான காரணம் அல்லது குறிப்பு (விருப்பம்)",
        reasonPlaceholder: "எ.கா. முழுக் கணக்கும் முடிந்தது, அல்லது இப்போது நிறுத்துகிறேன்",
        unresolvedReasonLabels: {
          MISSING_RATE: "ஒப்பந்த விலை இல்லை",
          UNDELIVERED_WORK: "வழங்க வேண்டிய வேலை மீதமுள்ளது",
          UNRESOLVED_REWORK: "திருத்தப் பணி இன்னும் நிலுவையில்",
          UNACCOUNTED_PIECES: "கணக்கில் சேராத பீஸ்கள் தீரவில்லை",
          UNPAID_BALANCE: "வர வேண்டிய பணம் நிலுவையில்",
          UNAPPLIED_ADVANCE: "கணக்கில் சேராத முன்பணம் / கடன்",
        },
        reopenNote:
          "தொடர் பணவரவு அல்லது திருத்தத்தைப் பதிவு செய்ய வேண்டுமா? எப்போது வேண்டுமானாலும் இந்தத் தொகுப்பை மீண்டும் திறக்கலாம் — பழைய பதிவுகள் அழியாது.",
        preservedHistoryBadge: "முழு வரலாறு பாதுகாக்கப்பட்டது",
      },
      reworkResolution: {
        title: "திருத்தப் பணிகளை (Rework) முடி",
        helperText:
          "திருத்தத்திற்கு வந்தவற்றில் எத்தனை ஏற்கப்பட்டன அல்லது நிராகரிக்கப்பட்டன என்பதைப் பதிவு செய்க. மொத்தம் நிலுவை திருத்தத்தை மிஞ்சக் கூடாது.",
        fromReworkHint:
          "இது திருத்தப் பகுதியிலிருந்து நேரடியாக மாறும் — வழங்கிய மொத்த எண்ணிக்கை இரட்டிப்பாகாது.",
        acceptedFromReworkLabel: "திருத்தத்தில் இருந்து ஏற்கப்பட்டது",
        rejectedFromReworkLabel: "திருத்தத்தில் இருந்து நிராகரிக்கப்பட்டது",
        unaccountedFromReworkLabel: "கணக்கில் சேராததாக குறிக்கப்பட்டது",
        remainingReworkPreview: "இன்னும் மீதமுள்ள திருத்தம்",
      },
      followUp: {
        attachedToLabel: "இணைக்கப்பட்ட தொகுப்பு",
        linkToRecordOptionalLabel: "ஒரு தொகுப்பு அல்லது பதிவுடன் இணை (விருப்பம்)",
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
        acceptedEarnedHint: "ஏற்கப்பட்ட வேலைக்கு மட்டும்",
        received: "பெற்ற தொகை",
        receivedHint: "உங்களுக்குக் கிடைத்த பணம்",
        outstanding: "நிலுவைத் தொகை",
        outstandingHint: "இன்னும் வர வேண்டிய பாக்கி",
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
  embroidery: "embroidery",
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
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (!word) return word;
      if (/^[a-z]/.test(word)) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word;
    })
    .join(" ");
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
