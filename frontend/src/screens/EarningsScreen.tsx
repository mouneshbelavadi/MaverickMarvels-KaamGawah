import { useId } from "react";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  PassbookIcon,
  RupeeWalletIcon,
  ShieldIcon,
} from "../components/Icons";
import { StatusBanner } from "../components/StatusBanner";
import { getStrings, type SupportedLocale } from "../i18n/strings";

/** Props for the `/earnings` Earnings breakdown screen. */
export interface EarningsScreenProps {
  /** Active UI display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
}

interface EarningsMetricCopy {
  label: string;
  note: string;
  valueText: string;
}

interface EarningsCopy {
  pageHeading: string;
  confirmedZoneHeading: string;
  confirmedZoneBadge: string;
  confirmedZoneRule: string;
  confirmedMetrics: readonly EarningsMetricCopy[];
  costsZoneHeading: string;
  costsZoneBadge: string;
  costsZoneRule: string;
  costsMetrics: readonly EarningsMetricCopy[];
  hourlyLabel: string;
  hourlyNote: string;
  hourlyNotRecorded: string;
  conditionalZoneHeading: string;
  conditionalZoneBadge: string;
  conditionalZoneRule: string;
  conditionalMetrics: readonly EarningsMetricCopy[];
  exploreWorkLabel: string;
}

const EARNINGS_COPY: Record<SupportedLocale, EarningsCopy> = {
  "en-IN": {
    pageHeading: "Earnings & Financial Structure",
    confirmedZoneHeading: "1. Confirmed Passbook Finances",
    confirmedZoneBadge: "Confirmed records",
    confirmedZoneRule:
      "Only accepted pieces and confirmed payments appear here. Overpayments / unapplied advances are tracked separately as Advance / Credit rather than clamped away.",
    confirmedMetrics: [
      {
        label: "Accepted Earned",
        note: "Accepted pieces multiplied by each batch's agreed rate",
        valueText: "₹0",
      },
      {
        label: "Received",
        note: "Confirmed cash payments (including advances) minus refunds",
        valueText: "₹0",
      },
      {
        label: "Outstanding",
        note: "Accepted earned minus received — never reduced by your expenses",
        valueText: "₹0",
      },
    ],
    costsZoneHeading: "2. Worker Costs & Net Context",
    costsZoneBadge: "Worker costs & net",
    costsZoneRule:
      "Your thread, needle, or supply expenses reduce your personal net income and net cash, and never reduce what a contractor owes you.",
    costsMetrics: [
      {
        label: "Expenses",
        note: "Recorded thread, needles, or material supplies",
        valueText: "₹0",
      },
      {
        label: "Net Earned",
        note: "Accepted earned minus recorded expenses",
        valueText: "₹0",
      },
      {
        label: "Net Cash",
        note: "Cash received minus recorded expenses",
        valueText: "₹0",
      },
    ],
    hourlyLabel: "Effective Hourly Income",
    hourlyNote: "Calculated only when comparable working hours are recorded",
    hourlyNotRecorded: "Working hours not recorded",
    conditionalZoneHeading: "3. Conditional & Informational Values",
    conditionalZoneBadge: "Conditional — Not Confirmed Payable",
    conditionalZoneRule:
      "Subordinated and never summed into Confirmed Earned, Received, or Outstanding balance.",
    conditionalMetrics: [
      {
        label: "Order Expected Value",
        note: "Full assigned batch value if every piece is completed and accepted",
        valueText: "₹0",
      },
      {
        label: "Rework Potential",
        note: "Pieces returned for correction × rate — payable only if accepted later",
        valueText: "₹0",
      },
      {
        label: "Unaccounted Potential",
        note: "Unresolved pieces × rate — pending clarification, not confirmed payable",
        valueText: "₹0",
      },
    ],
    exploreWorkLabel: "Inspect Work Passbook",
  },
  "hi-IN": {
    pageHeading: "कमाई और हिसाब संरचना",
    confirmedZoneHeading: "1. पक्का पासबुक हिसाब",
    confirmedZoneBadge: "पक्के रिकॉर्ड",
    confirmedZoneRule:
      "यहाँ केवल स्वीकृत काम और पक्का मिला पैसा आता है। अधिक मिला पैसा या अग्रिम अलग 'अग्रिम / क्रेडिट' के रूप में दिखता है।",
    confirmedMetrics: [
      {
        label: "स्वीकृत कमाई (Accepted Earned)",
        note: "स्वीकृत पीस × बैच का तय रेट",
        valueText: "₹0",
      },
      {
        label: "मिला पैसा (Received)",
        note: "मिला नकद भुगतान (अग्रिम सहित) घटाव वापस किया पैसा",
        valueText: "₹0",
      },
      {
        label: "बाकी पैसा (Outstanding)",
        note: "स्वीकृत कमाई घटाव मिला पैसा — आपके खर्च से कम नहीं होता",
        valueText: "₹0",
      },
    ],
    costsZoneHeading: "2. कारीगर खर्च और शुद्ध हिसाब",
    costsZoneBadge: "खर्च और शुद्ध आय",
    costsZoneRule:
      "धागे, सुई या सामग्री का खर्च आपकी निजी शुद्ध कमाई और शुद्ध नकद घटाता है — इससे ठेकेदार की देनदारी कम नहीं होती।",
    costsMetrics: [
      {
        label: "खर्च (Expenses)",
        note: "दर्ज किया गया धागा, सुई या सामग्री खर्च",
        valueText: "₹0",
      },
      {
        label: "शुद्ध कमाई (Net Earned)",
        note: "स्वीकृत कमाई घटाव दर्ज खर्च",
        valueText: "₹0",
      },
      {
        label: "शुद्ध नकद (Net Cash)",
        note: "मिला पैसा घटाव दर्ज खर्च",
        valueText: "₹0",
      },
    ],
    hourlyLabel: "प्रभावी प्रति घंटा आय",
    hourlyNote: "केवल तभी दिखाया जाता है जब काम के घंटे दर्ज हों",
    hourlyNotRecorded: "काम के घंटे दर्ज नहीं",
    conditionalZoneHeading: "3. संभावित व सूचनात्मक मूल्य",
    conditionalZoneBadge: "सशर्त — पक्का देय नहीं",
    conditionalZoneRule:
      "यह अलग रखा जाता है और कभी पक्की कमाई या बाकी पैसे में नहीं जोड़ा जाता।",
    conditionalMetrics: [
      {
        label: "ऑर्डर अनुमानित मूल्य",
        note: "पूरा बैच स्वीकार होने पर कुल संभावित मूल्य",
        valueText: "₹0",
      },
      {
        label: "सुधार संभावित मूल्य (Rework Potential)",
        note: "सुधार वाले पीस × रेट — बाद में स्वीकार होने पर ही पक्का होगा",
        valueText: "₹0",
      },
      {
        label: "हिसाब-बाकी संभावित मूल्य (Unaccounted Potential)",
        note: "स्पष्टीकरण बाकी पीस × रेट — पक्का देय नहीं",
        valueText: "₹0",
      },
    ],
    exploreWorkLabel: "काम पासबुक देखें",
  },
  "ta-IN": {
    pageHeading: "வருமானம் மற்றும் கணக்கு அமைப்பு",
    confirmedZoneHeading: "1. உறுதியான பாஸ்புக் கணக்கு",
    confirmedZoneBadge: "உறுதியான பதிவுகள்",
    confirmedZoneRule:
      "ஏற்கப்பட்ட வேலை மற்றும் உறுதியான பணவரவு மட்டுமே இங்கு வரும். கூடுதல் முன்பணம் தனியே 'முன்பணம் / வரவு' எனக் காட்டப்படும்.",
    confirmedMetrics: [
      {
        label: "ஏற்கப்பட்ட வருமானம் (Accepted Earned)",
        note: "ஏற்கப்பட்ட எண்ணிக்கை × ஒப்புக்கொண்ட வீதம்",
        valueText: "₹0",
      },
      {
        label: "பெற்ற தொகை (Received)",
        note: "உறுதியான பணம் (முன்பணம் உட்பட) கழித்தல் திருப்பிய தொகை",
        valueText: "₹0",
      },
      {
        label: "நிலுவைத் தொகை (Outstanding)",
        note: "ஏற்கப்பட்ட வருமானம் கழித்தல் பெற்ற பணம் — உங்கள் செலவால் குறையாது",
        valueText: "₹0",
      },
    ],
    costsZoneHeading: "2. தொழிலாளர் செலவுகள் மற்றும் நிகரக் கணக்கு",
    costsZoneBadge: "செலவுகள் & நிகரம்",
    costsZoneRule:
      "நூல், ஊசி போன்ற செலவுகள் உங்கள் தனிப்பட்ட நிகர வருமானத்தைக் குறைக்கும்; ஒப்பந்ததாரர் நிலுவையைக் குறைக்காது.",
    costsMetrics: [
      {
        label: "செலவுகள் (Expenses)",
        note: "பதிவு செய்யப்பட்ட நூல், ஊசி மற்றும் பொருள் செலவு",
        valueText: "₹0",
      },
      {
        label: "நிகர வருமானம் (Net Earned)",
        note: "ஏற்கப்பட்ட வருமானம் கழித்தல் செலவுகள்",
        valueText: "₹0",
      },
      {
        label: "நிகர ரொக்கம் (Net Cash)",
        note: "பெற்ற பணம் கழித்தல் செலவுகள்",
        valueText: "₹0",
      },
    ],
    hourlyLabel: "மணி நேர வருமானம்",
    hourlyNote: "வேலை நேரம் பதிவு செய்யப்பட்டால் மட்டுமே காட்டப்படும்",
    hourlyNotRecorded: "வேலை நேரம் பதிவு செய்யப்படவில்லை",
    conditionalZoneHeading: "3. நிபந்தனைக்குட்பட்ட & தகவல் மதிப்புகள்",
    conditionalZoneBadge: "நிபந்தனை — உறுதியான நிலுவை அல்ல",
    conditionalZoneRule:
      "இது தனித்துக் காட்டப்படும்; உறுதியான வருமானத்துடன் அல்லது நிலுவையுடன் கூட்டப்படாது.",
    conditionalMetrics: [
      {
        label: "எதிர்பார்க்கப்படும் தொகுப்பு மதிப்பு",
        note: "முழுத் தொகுப்பும் ஏற்கப்பட்டால் கிடைக்கக்கூடிய மதிப்பு",
        valueText: "₹0",
      },
      {
        label: "திருத்த சாத்திய மதிப்பு (Rework Potential)",
        note: "திருத்தப் பீஸ்கள் × வீதம் — பின்னர் ஏற்கப்பட்டால் மட்டுமே உறுதியாகும்",
        valueText: "₹0",
      },
      {
        label: "கணக்கில் சேராத சாத்திய மதிப்பு (Unaccounted Potential)",
        note: "தெளிவுபடுத்தல் நிலுவை × வீதம் — உறுதியான கடன் அல்ல",
        valueText: "₹0",
      },
    ],
    exploreWorkLabel: "வேலைப் பாஸ்புக்கைப் பார்க்கவும்",
  },
};

/**
 * Empty-workspace Earnings screen (`/earnings`).
 *
 * Visually separates Confirmed finances (`Accepted Earned`, `Received`,
 * `Outstanding`), Worker Costs & Net (`Expenses`, `Net Earned`, `Net Cash`),
 * and Conditional Potentials (`Order Expected`, `Rework Potential`,
 * `Unaccounted Potential`) at an honest `₹0` / empty state with zero fake earnings.
 */
export function EarningsScreen({ locale }: EarningsScreenProps) {
  const pageHeadingId = useId();
  const confirmedHeadingId = useId();
  const costsHeadingId = useId();
  const conditionalHeadingId = useId();

  const strings = getStrings(locale);
  const copy = EARNINGS_COPY[locale];

  return (
    <div className="kg-section">
      <div className="kg-section-header">
        <h1 id={pageHeadingId}>{copy.pageHeading}</h1>
        <span className="kg-pill kg-pill--caution">
          <AlertTriangleIcon size={20} />
          <span>{strings.unavailable.phaseBadgePrefix}</span>
        </span>
      </div>

      <StatusBanner
        tone="info"
        title={strings.unavailable.earningsTabHeading}
        body={strings.unavailable.earningsTabBody}
        locale={locale}
        role="region"
      />

      <section
        className="kg-card kg-card--confirmed"
        aria-labelledby={confirmedHeadingId}
      >
        <div className="kg-section-header">
          <h2 id={confirmedHeadingId}>{copy.confirmedZoneHeading}</h2>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--kg-space-2)",
            }}
          >
            <span className="kg-pill kg-pill--confirmed">
              <CheckCircleIcon size={20} />
              <span>{copy.confirmedZoneBadge}</span>
            </span>
            <span className="kg-pill kg-pill--worker">
              <ShieldIcon size={20} />
              <span>{strings.brand.workerOwnedBadge}</span>
            </span>
          </div>
        </div>

        <p>{copy.confirmedZoneRule}</p>
        <p className="kg-field-hint">{strings.emptyPassbook.zeroBalanceNote}</p>

        <div className="kg-summary-grid">
          {copy.confirmedMetrics.map((metric) => (
            <div key={metric.label} className="kg-metric-tile">
              <span className="kg-metric-label">{metric.label}</span>
              <span className="kg-amount--confirmed kg-money">
                {metric.valueText}
              </span>
              <span className="kg-summary-row-note">
                {strings.emptyPassbook.notRecordedValue}
              </span>
              <p className="kg-field-hint">{metric.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="kg-card" aria-labelledby={costsHeadingId}>
        <div className="kg-section-header">
          <h2 id={costsHeadingId}>{copy.costsZoneHeading}</h2>
          <span className="kg-pill kg-pill--info">
            <RupeeWalletIcon size={20} />
            <span>{copy.costsZoneBadge}</span>
          </span>
        </div>

        <p>{copy.costsZoneRule}</p>

        <dl>
          {copy.costsMetrics.map((metric) => (
            <div key={metric.label} className="kg-summary-row">
              <dt className="kg-summary-row-label">
                <strong>{metric.label}</strong>
                <span className="kg-summary-row-note">{metric.note}</span>
              </dt>
              <dd
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  minWidth: 0,
                }}
              >
                <span
                  className="kg-money"
                  style={{
                    fontSize: "var(--kg-text-h2)",
                    fontWeight: 700,
                  }}
                >
                  {metric.valueText}
                </span>
                <span className="kg-summary-row-note" style={{ fontWeight: 500 }}>
                  {strings.emptyPassbook.notRecordedValue}
                </span>
              </dd>
            </div>
          ))}
          <div className="kg-summary-row">
            <dt className="kg-summary-row-label">
              <strong>{copy.hourlyLabel}</strong>
              <span className="kg-summary-row-note">{copy.hourlyNote}</span>
            </dt>
            <dd className="kg-field-hint" style={{ fontWeight: 600 }}>
              {copy.hourlyNotRecorded}
            </dd>
          </div>
        </dl>
      </section>

      <section
        className="kg-card kg-card--conditional"
        aria-labelledby={conditionalHeadingId}
      >
        <div className="kg-section-header">
          <h2 id={conditionalHeadingId}>{copy.conditionalZoneHeading}</h2>
          <span className="kg-pill kg-pill--conditional">
            <InfoIcon size={20} />
            <span>{copy.conditionalZoneBadge}</span>
          </span>
        </div>

        <p>{copy.conditionalZoneRule}</p>

        <div className="kg-summary-grid">
          {copy.conditionalMetrics.map((metric) => (
            <div
              key={metric.label}
              className="kg-metric-tile kg-metric-tile--conditional"
            >
              <span className="kg-metric-label">{metric.label}</span>
              <span className="kg-amount--conditional kg-money">
                {metric.valueText}
              </span>
              <span className="kg-summary-row-note">
                {strings.emptyPassbook.notRecordedValue}
              </span>
              <p className="kg-field-hint">{metric.note}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="kg-action-group">
        <button
          type="button"
          className="kg-btn kg-btn--primary"
          onClick={() => navigateTo(ROUTE_PATHS.work)}
        >
          <PassbookIcon size={20} />
          <span>{copy.exploreWorkLabel}</span>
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
