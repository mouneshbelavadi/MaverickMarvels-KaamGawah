import { useId } from "react";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  PassbookIcon,
  RupeeWalletIcon,
  ShieldIcon,
} from "../components/Icons";
import { StatusBanner } from "../components/StatusBanner";
import { getStrings, type SupportedLocale } from "../i18n/strings";

/** Props for the `/work` and `/work/:id` Work Passbook screen. */
export interface WorkPassbookScreenProps {
  /** Active UI display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Optional batch ID parsed from `/work/:id`, or `null` on `/work`. */
  orderId: string | null;
}

interface BucketCopy {
  key: "accepted" | "rework" | "rejected" | "unaccounted";
  cardClass: string;
  pillClass: string;
  label: string;
  description: string;
}

interface WorkCopy {
  pageHeading: string;
  requestedBatchTitle: string;
  requestedBatchBodyPrefix: string;
  requestedBatchBodySuffix: string;
  viewAllBatchesLabel: string;
  emptyListHeading: string;
  zeroCountLabel: string;
  emptyListDescription: string;
  emptyFieldsHeading: string;
  emptyFieldsItems: readonly string[];
  reconciliationHeading: string;
  reconciliationFormula: string;
  reconciliationEmptyNote: string;
  emptyCountAriaLabel: string;
  goToEarningsLabel: string;
  buckets: readonly BucketCopy[];
}

const WORK_COPY: Record<SupportedLocale, WorkCopy> = {
  "en-IN": {
    pageHeading: "Work Passbook",
    requestedBatchTitle: "Requested batch is not present yet",
    requestedBatchBodyPrefix: "Batch ID",
    requestedBatchBodySuffix:
      "does not exist because this Foundation workspace currently contains zero saved batches. No placeholder batch card is shown.",
    viewAllBatchesLabel: "View empty Work Passbook",
    emptyListHeading: "Active & recorded work batches",
    zeroCountLabel: "0 active batches",
    emptyListDescription:
      "Your passbook starts empty with zero fabricated contractor orders. Once Phases 2–3 ledger persistence is connected, each batch will appear here with confirmed provenance.",
    emptyFieldsHeading: "Each saved batch record will clearly display",
    emptyFieldsItems: [
      "Work type & unit (e.g., pair / jodi, piece, dozen, or bundle)",
      "Assigned quantity, completed progress, and locked historical piece rate",
      "Optional contractor alias and agreed delivery/payment due dates (or \"Not set\")",
      "Explicit \"Worker-reported\" source badge and calm discrepancy notices",
    ],
    reconciliationHeading: "4-Way Piece Reconciliation (Empty Preview)",
    reconciliationFormula:
      "Physical conservation rule: Delivered = Accepted + Correction / Rework + Rejected + Unaccounted",
    reconciliationEmptyNote:
      "All four buckets remain empty (—) until a confirmed delivery classification event exists.",
    emptyCountAriaLabel: "Not recorded yet",
    goToEarningsLabel: "Inspect Earnings Structure",
    buckets: [
      {
        key: "accepted",
        cardClass: "kg-piece-card kg-piece-card--accepted",
        pillClass: "kg-pill kg-pill--accepted",
        label: "Accepted",
        description:
          "Only accepted pieces generate confirmed earnings and payable contractor balance.",
      },
      {
        key: "rework",
        cardClass: "kg-piece-card kg-piece-card--rework",
        pillClass: "kg-pill kg-pill--rework",
        label: "Correction / Rework",
        description:
          "Pieces returned for fixing; tracked separately without inflating total batch size.",
      },
      {
        key: "rejected",
        cardClass: "kg-piece-card kg-piece-card--rejected",
        pillClass: "kg-pill kg-pill--rejected",
        label: "Rejected",
        description:
          "Permanently unaccepted pieces, kept distinct from rework items.",
      },
      {
        key: "unaccounted",
        cardClass: "kg-piece-card kg-piece-card--unaccounted",
        pillClass: "kg-pill kg-pill--unresolved",
        label: "Unaccounted — needs clarification",
        description:
          "Unresolved difference in delivered count; recorded calmly without accusations.",
      },
    ],
  },
  "hi-IN": {
    pageHeading: "काम पासबुक",
    requestedBatchTitle: "मांगा गया काम बैच अभी मौजूद नहीं है",
    requestedBatchBodyPrefix: "बैच ID",
    requestedBatchBodySuffix:
      "अभी मौजूद नहीं है क्योंकि इस फाउंडेशन पासबुक में शून्य (0) सेव किए गए बैच हैं। कोई नकली ऑर्डर कार्ड नहीं दिखाया गया है।",
    viewAllBatchesLabel: "खाली काम पासबुक देखें",
    emptyListHeading: "सक्रिय और दर्ज काम बैच",
    zeroCountLabel: "0 सक्रिय बैच",
    emptyListDescription:
      "आपकी पासबुक बिना किसी नकली काम ऑर्डर के खाली शुरू होती है। Phase 2–3 में सर्वर लेजर जुड़ने के बाद हर पक्का बैच यहाँ दिखेगा।",
    emptyFieldsHeading: "हर सेव किए गए बैच में ये विवरण साफ दिखेंगे",
    emptyFieldsItems: [
      "काम का प्रकार और इकाई (जैसे जोड़ी, पीस, दर्जन या बंडल)",
      "कुल मिले पीस, पूरा हुआ काम और उस बैच का तय पुराना रेट",
      "वैकल्पिक ठेकेदार नाम और तय डिलीवरी/भुगतान तारीख (या 'तय नहीं')",
      "स्पष्ट 'कारीगर द्वारा दर्ज' बैज और शांत मिलान सूचनाएँ",
    ],
    reconciliationHeading: "4-तरफ़ा पीस मिलान (खाली झलक)",
    reconciliationFormula:
      "पीस संरक्षण नियम: दिए गए पीस = स्वीकृत + सुधार / रीवर्क + अस्वीकृत + हिसाब-बाकी",
    reconciliationEmptyNote:
      "जब तक कोई पक्की डिलीवरी दर्ज न हो, चारों खाने खाली (—) रहते हैं।",
    emptyCountAriaLabel: "अभी दर्ज नहीं",
    goToEarningsLabel: "कमाई संरचना देखें",
    buckets: [
      {
        key: "accepted",
        cardClass: "kg-piece-card kg-piece-card--accepted",
        pillClass: "kg-pill kg-pill--accepted",
        label: "स्वीकृत",
        description:
          "सिर्फ स्वीकृत पीस ही पक्की कमाई और ठेकेदार के बकाया हिसाब में जुड़ते हैं।",
      },
      {
        key: "rework",
        cardClass: "kg-piece-card kg-piece-card--rework",
        pillClass: "kg-pill kg-pill--rework",
        label: "सुधार / रीवर्क",
        description:
          "ठीक करने के लिए वापस मिले पीस; इन्हें कुल बैच गिनती बढ़ाए बिना अलग रखा जाता है।",
      },
      {
        key: "rejected",
        cardClass: "kg-piece-card kg-piece-card--rejected",
        pillClass: "kg-pill kg-pill--rejected",
        label: "अस्वीकृत",
        description:
          "पूरी तरह नामंजूर पीस, जिन्हें सुधार वाले पीस से अलग गिना जाता है।",
      },
      {
        key: "unaccounted",
        cardClass: "kg-piece-card kg-piece-card--unaccounted",
        pillClass: "kg-pill kg-pill--unresolved",
        label: "हिसाब-बाकी — स्पष्टीकरण जरूरी",
        description:
          "डिलीवर किए गए पीस का बाकी अंतर; बिना किसी आरोप के शांत शब्दों में दर्ज।",
      },
    ],
  },
  "ta-IN": {
    pageHeading: "வேலைப் பாஸ்புக்",
    requestedBatchTitle: "கோரப்பட்ட தொகுப்பு இன்னும் இல்லை",
    requestedBatchBodyPrefix: "தொகுப்பு ID",
    requestedBatchBodySuffix:
      "இப்போது இல்லை; இந்த அடிப்படைப் பாஸ்புக்கில் சேமிக்கப்பட்ட வேலைத் தொகுப்புகள் எதுவும் இல்லை. போலியான தொகுப்பு அட்டைகள் காட்டப்படாது.",
    viewAllBatchesLabel: "காலி வேலைப் பாஸ்புக்கைப் பார்க்கவும்",
    emptyListHeading: "செயலில் உள்ள மற்றும் பதிவு செய்த வேலைத் தொகுப்புகள்",
    zeroCountLabel: "0 செயலில் உள்ள தொகுப்புகள்",
    emptyListDescription:
      "உங்கள் பாஸ்புக் போலியான வேலைப் பதிவுகள் இன்றி காலியாகத் தொடங்குகிறது. Phase 2–3-இல் பதிவேடு இணைந்த பிறகு உறுதிப்படுத்தப்பட்ட தொகுப்புகள் இங்கே தோன்றும்.",
    emptyFieldsHeading: "சேமிக்கப்படும் ஒவ்வொரு தொகுப்பிலும் இவை தெளிவாகக் காட்டப்படும்",
    emptyFieldsItems: [
      "வேலை வகை மற்றும் அலகு (எ.கா. ஜோடி, பீஸ், டஜன் அல்லது கட்டு)",
      "ஒதுக்கப்பட்ட எண்ணிக்கை, முடித்த வேலை மற்றும் அந்தத் தொகுப்பின் வீதம்",
      "விருப்ப ஒப்பந்ததாரர் பெயர் மற்றும் ஒப்புக்கொண்ட தேதி (அல்லது 'அமைக்கப்படவில்லை')",
      "தெளிவான 'தொழிலாளி பதிவு செய்தது' முத்திரை மற்றும் அமைதியான வேறுபாட்டுக் குறிப்புகள்",
    ],
    reconciliationHeading: "4-வகை எண்ணிக்கை சரிபார்ப்பு (காலி முன்னோட்டம்)",
    reconciliationFormula:
      "எண்ணிக்கை விதி: வழங்கியது = ஏற்கப்பட்டவை + திருத்தம் / மறுவேலை + நிராகரிக்கப்பட்டவை + கணக்கில் சேராதவை",
    reconciliationEmptyNote:
      "உறுதிப்படுத்தப்பட்ட வழங்கல் பதிவு செய்யப்படும் வரை நான்கு பகுதிகளும் காலியாக (—) இருக்கும்.",
    emptyCountAriaLabel: "இன்னும் பதிவு செய்யப்படவில்லை",
    goToEarningsLabel: "வருமான அமைப்பைப் பார்க்கவும்",
    buckets: [
      {
        key: "accepted",
        cardClass: "kg-piece-card kg-piece-card--accepted",
        pillClass: "kg-pill kg-pill--accepted",
        label: "ஏற்கப்பட்டவை",
        description:
          "ஏற்கப்பட்ட எண்ணிக்கை மட்டுமே உறுதியான வருமானத்தையும் நிலுவையையும் உருவாக்கும்.",
      },
      {
        key: "rework",
        cardClass: "kg-piece-card kg-piece-card--rework",
        pillClass: "kg-pill kg-pill--rework",
        label: "திருத்தம் / மறுவேலை",
        description:
          "சரிசெய்யத் திருப்பப்பட்டவை; மொத்தத் தொகுப்பு எண்ணிக்கையை உயர்த்தாமல் தனியே காட்டப்படும்.",
      },
      {
        key: "rejected",
        cardClass: "kg-piece-card kg-piece-card--rejected",
        pillClass: "kg-pill kg-pill--rejected",
        label: "நிராகரிக்கப்பட்டவை",
        description:
          "நிரந்தரமாக ஏற்கப்படாதவை; மறுவேலையிலிருந்து தனித்துப் பிரிக்கப்பட்டவை.",
      },
      {
        key: "unaccounted",
        cardClass: "kg-piece-card kg-piece-card--unaccounted",
        pillClass: "kg-pill kg-pill--unresolved",
        label: "கணக்கில் சேராதவை — தெளிவுபடுத்தல் தேவை",
        description:
          "வழங்கிய எண்ணிக்கையில் உள்ள தீர்க்கப்படாத வேறுபாடு; குற்றச்சாட்டு இன்றிப் பதியப்படும்.",
      },
    ],
  },
};

function renderBucketIcon(key: BucketCopy["key"]) {
  switch (key) {
    case "accepted":
      return <CheckCircleIcon size={20} />;
    case "rework":
      return <AlertTriangleIcon size={20} />;
    case "rejected":
      return <InfoIcon size={20} />;
    case "unaccounted":
      return <AlertCircleIcon size={20} />;
  }
}

/**
 * Calm empty Work Passbook screen (`/work` and `/work/:id`).
 *
 * Reports zero active batches without fabricated order cards and previews the
 * 4-way piece reconciliation buckets (`Accepted`, `Correction / Rework`,
 * `Rejected`, `Unaccounted`) honestly in an unpopulated (`—`) state.
 */
export function WorkPassbookScreen({
  locale,
  orderId,
}: WorkPassbookScreenProps) {
  const pageHeadingId = useId();
  const listHeadingId = useId();
  const reconHeadingId = useId();

  const strings = getStrings(locale);
  const copy = WORK_COPY[locale];

  return (
    <div className="kg-section">
      <div className="kg-section-header">
        <h1 id={pageHeadingId}>{copy.pageHeading}</h1>
        <span className="kg-pill kg-pill--caution">
          <AlertTriangleIcon size={20} />
          <span>{strings.unavailable.phaseBadgePrefix}</span>
        </span>
      </div>

      {orderId ? (
        <StatusBanner
          tone="caution"
          title={copy.requestedBatchTitle}
          body={`${copy.requestedBatchBodyPrefix} "${orderId}" ${copy.requestedBatchBodySuffix}`}
          locale={locale}
          role="status"
          actions={
            <button
              type="button"
              className="kg-btn kg-btn--secondary"
              onClick={() => navigateTo(ROUTE_PATHS.work)}
            >
              <PassbookIcon size={20} />
              <span>{copy.viewAllBatchesLabel}</span>
            </button>
          }
        >
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {strings.unavailable.workDetailHeading}:{" "}
            {strings.unavailable.workDetailBody}
          </p>
        </StatusBanner>
      ) : null}

      <StatusBanner
        tone="info"
        title={strings.unavailable.workTabHeading}
        body={strings.unavailable.workTabBody}
        locale={locale}
        role="region"
      />

      <section
        className="kg-card kg-card--confirmed"
        aria-labelledby={listHeadingId}
      >
        <div className="kg-section-header">
          <h2 id={listHeadingId}>{copy.emptyListHeading}</h2>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--kg-space-2)",
            }}
          >
            <span className="kg-pill kg-pill--info">
              <PassbookIcon size={20} />
              <span className="kg-num">{copy.zeroCountLabel}</span>
            </span>
            <span className="kg-pill kg-pill--worker">
              <ShieldIcon size={20} />
              <span>{strings.brand.workerOwnedBadge}</span>
            </span>
          </div>
        </div>

        <p>{copy.emptyListDescription}</p>

        <div className="kg-section">
          <p style={{ fontWeight: 700 }}>{copy.emptyFieldsHeading}</p>
          <ul
            style={{
              paddingInlineStart: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "var(--kg-space-2)",
            }}
          >
            {copy.emptyFieldsItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="kg-card" aria-labelledby={reconHeadingId}>
        <h2 id={reconHeadingId}>{copy.reconciliationHeading}</h2>
        <p>{copy.reconciliationFormula}</p>
        <p className="kg-field-hint">{copy.reconciliationEmptyNote}</p>

        <div className="kg-piece-grid">
          {copy.buckets.map((bucket) => (
            <div key={bucket.key} className={bucket.cardClass}>
              <span
                className={bucket.pillClass}
                style={{ alignSelf: "flex-start" }}
              >
                {renderBucketIcon(bucket.key)}
                <span className="kg-piece-label">{bucket.label}</span>
              </span>
              <span
                className="kg-piece-count kg-num"
                aria-label={`${bucket.label}: ${copy.emptyCountAriaLabel}`}
              >
                —
              </span>
              <span className="kg-summary-row-note">
                {strings.emptyPassbook.notRecordedValue}
              </span>
              <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
                {bucket.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="kg-action-group">
        <button
          type="button"
          className="kg-btn kg-btn--primary"
          onClick={() => navigateTo(ROUTE_PATHS.earnings)}
        >
          <RupeeWalletIcon size={20} />
          <span>{copy.goToEarningsLabel}</span>
        </button>
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          onClick={() => navigateTo(ROUTE_PATHS.speak)}
        >
          <span>{strings.unavailable.backToSpeakLabel}</span>
        </button>
      </div>
    </div>
  );
}
