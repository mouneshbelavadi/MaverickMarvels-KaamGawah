import { useId } from "react";
import { navigateTo, ROUTE_PATHS } from "../app/router";
import { getStrings, type SupportedLocale } from "../i18n/strings";
import {
  InfoIcon,
  PassbookIcon,
  SettingsIcon,
  ShieldIcon,
} from "./Icons";

/** Props for the calm empty-state card shown before confirmed work records exist. */
export interface PassbookEmptyCardProps {
  /** Active UI display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** Optional handler for the primary button; defaults to navigating to `/work`. */
  onPrimaryAction?: () => void;
  /** Optional handler for the secondary button; defaults to navigating to `/settings`. */
  onSecondaryAction?: () => void;
  /** Heading element level inside `<main>`; defaults to `"h2"`. */
  headingLevel?: "h1" | "h2";
  /** Optional additional CSS class name. */
  className?: string;
}

interface WorkflowStep {
  title: string;
  detail: string;
}

interface EmptyWorkflowCopy {
  stepsHeading: string;
  steps: readonly WorkflowStep[];
}

const WORKFLOW_COPY: Record<SupportedLocale, EmptyWorkflowCopy> = {
  "en-IN": {
    stepsHeading: "How your worker-owned passbook works",
    steps: [
      {
        title: "1. Record work batch",
        detail:
          "Capture pieces or pairs assigned, unit, agreed piece rate, and optional due date.",
      },
      {
        title: "2. Track progress & costs",
        detail:
          "Log completed pieces and thread or supply costs without reducing contractor dues.",
      },
      {
        title: "3. Reconcile delivery counts",
        detail:
          "Separate accepted pieces from items for correction, rejected, or unaccounted.",
      },
      {
        title: "4. Review & hear balance",
        detail:
          "Check or listen to confirmed earned, received, and outstanding rupees on request.",
      },
    ],
  },
  "hi-IN": {
    stepsHeading: "आपकी निजी पासबुक कैसे काम करती है",
    steps: [
      {
        title: "1. काम बैच दर्ज करें",
        detail:
          "मिले पीस या जोड़ी, इकाई, तय रेट और वैकल्पिक तारीख साफ-साफ लिखें।",
      },
      {
        title: "2. काम और खर्च जोड़ें",
        detail:
          "पूरे हुए पीस और धागे-सुई का खर्च लिखें — खर्च से ठेकेदार का बकाया कम नहीं होता।",
      },
      {
        title: "3. डिलीवरी का 4-तरफ़ा मिलान",
        detail:
          "स्वीकृत, सुधार वाले, अस्वीकृत और हिसाब-बाकी पीस को अलग-अलग दर्ज करें।",
      },
      {
        title: "4. पक्का हिसाब देखें और सुनें",
        detail:
          "जरूरत पर कमाई, मिला पैसा और बाकी रकम पुष्टि के बाद देखें या सुनें।",
      },
    ],
  },
  "ta-IN": {
    stepsHeading: "உங்கள் தனிப்பட்ட பாஸ்புக் செயல்படும் விதம்",
    steps: [
      {
        title: "1. வேலைத் தொகுப்பைப் பதிவு செய்க",
        detail:
          "கொடுக்கப்பட்ட எண்ணிக்கை, அலகு, ஒப்புக்கொண்ட வீதம் மற்றும் விருப்பத் தேதியைப் பதிக.",
      },
      {
        title: "2. முன்னேற்றம் மற்றும் செலவைப் பதிக",
        detail:
          "முடித்த வேலை மற்றும் நூல் செலவுகளைப் பதிக; செலவு ஒப்பந்ததாரர் நிலுவையைக் குறைக்காது.",
      },
      {
        title: "3. வழங்கல் எண்ணிக்கையைச் சரிபார்க்க",
        detail:
          "ஏற்கப்பட்டவை, திருத்தம், நிராகரிக்கப்பட்டவை மற்றும் கணக்கில் சேராதவற்றைத் தனித்தனியாகப் பிரிக்க.",
      },
      {
        title: "4. உறுதியான நிலுவையைக் கேட்க",
        detail:
          "தேவைப்படும்போது மட்டும் சம்பாதித்தது, பெற்ற பணம் மற்றும் நிலுவையைப் பார்க்க அல்லது கேட்க.",
      },
    ],
  },
};

/**
 * Calm empty-state card explaining KaamGawah's worker-owned piecework workflow.
 *
 * Shows explicit empty confirmed metric slots (`"Not recorded yet"` — never fake
 * rupee balances or simulated microphone success) and accessible navigation actions.
 */
export function PassbookEmptyCard({
  locale,
  onPrimaryAction,
  onSecondaryAction,
  headingLevel = "h2",
  className,
}: PassbookEmptyCardProps) {
  const headingId = useId();
  const strings = getStrings(locale);
  const workflow = WORKFLOW_COPY[locale];
  const cardClasses = className
    ? `kg-card kg-card--confirmed ${className}`
    : "kg-card kg-card--confirmed";

  function handlePrimary(): void {
    if (onPrimaryAction) {
      onPrimaryAction();
    } else {
      navigateTo(ROUTE_PATHS.work);
    }
  }

  function handleSecondary(): void {
    if (onSecondaryAction) {
      onSecondaryAction();
    } else {
      navigateTo(ROUTE_PATHS.settings);
    }
  }

  const HeadingTag = headingLevel;
  const SubheadingTag = headingLevel === "h1" ? "h2" : "h3";
  const emptySummaryLabels = [
    strings.emptyPassbook.earnedLabel,
    strings.emptyPassbook.receivedLabel,
    strings.emptyPassbook.outstandingLabel,
  ] as const;

  return (
    <section className={cardClasses} aria-labelledby={headingId}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "var(--kg-space-2)",
        }}
      >
        <span className="kg-pill kg-pill--info">
          <PassbookIcon size={20} />
          <span>{strings.emptyPassbook.eyebrow}</span>
        </span>
        <span className="kg-pill kg-pill--worker">
          <ShieldIcon size={20} />
          <span>{strings.brand.workerOwnedBadge}</span>
        </span>
      </div>

      <HeadingTag id={headingId}>{strings.emptyPassbook.heading}</HeadingTag>
      <p>{strings.emptyPassbook.description}</p>

      <div className="kg-section">
        <SubheadingTag>{workflow.stepsHeading}</SubheadingTag>
        <ol
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "flex",
            flexDirection: "column",
            gap: "var(--kg-space-2)",
          }}
        >
          {workflow.steps.map((step) => (
            <li
              key={step.title}
              style={{
                padding: "var(--kg-space-3)",
                borderRadius: "var(--kg-radius-md)",
                border: "1px solid var(--kg-border)",
                backgroundColor: "var(--kg-bg)",
              }}
            >
              <p style={{ fontWeight: 700 }}>{step.title}</p>
              <p className="kg-field-hint" style={{ color: "var(--kg-ink-muted)" }}>
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="kg-section">
        <SubheadingTag>{strings.emptyPassbook.confirmedSummaryTitle}</SubheadingTag>
        <div className="kg-summary-grid">
          {emptySummaryLabels.map((metricLabel) => (
            <div key={metricLabel} className="kg-metric-tile">
              <span className="kg-metric-label">{metricLabel}</span>
              <span className="kg-summary-row-note">
                {strings.emptyPassbook.notRecordedValue}
              </span>
            </div>
          ))}
        </div>
        <p className="kg-field-hint">{strings.emptyPassbook.zeroBalanceNote}</p>
      </div>

      <div className="kg-card kg-card--conditional">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "var(--kg-space-2)",
            minWidth: 0,
          }}
        >
          <InfoIcon size={20} />
          <p className="kg-field-hint" style={{ color: "var(--kg-ink)" }}>
            {strings.emptyPassbook.conditionalNotice}
          </p>
        </div>
      </div>

      <div className="kg-action-group">
        <button
          type="button"
          className="kg-btn kg-btn--primary"
          onClick={handlePrimary}
        >
          <PassbookIcon size={20} />
          <span>{strings.emptyPassbook.primaryActionLabel}</span>
        </button>
        <button
          type="button"
          className="kg-btn kg-btn--secondary"
          onClick={handleSecondary}
        >
          <SettingsIcon size={20} />
          <span>{strings.emptyPassbook.secondaryActionLabel}</span>
        </button>
      </div>
    </section>
  );
}
