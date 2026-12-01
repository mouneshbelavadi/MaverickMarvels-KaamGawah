import { useId, type ComponentType, type CSSProperties, type ReactNode } from "react";
import type { SupportedLocale } from "../i18n/strings";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  type IconProps,
} from "./Icons";

/** Semantic severity and readiness tones supported by `StatusBanner`. */
export type StatusBannerTone = "info" | "caution" | "warning" | "ready";

/** Props for the reusable accessible `StatusBanner` notice component. */
export interface StatusBannerProps {
  /** Semantic tone controlling icon, border, surface, and default text label. */
  tone: StatusBannerTone;
  /** Primary short headline for the status notice. */
  title: string;
  /** Optional plain-language supporting explanation. */
  body?: string;
  /** Optional custom text label shown next to the icon inside the tone pill. */
  statusLabel?: string;
  /** Active UI locale used for default tone labels when `statusLabel` is omitted. */
  locale?: SupportedLocale;
  /** Optional ARIA role (`status`, `alert`, or `region`). */
  role?: "status" | "alert" | "region";
  /** Optional trailing action controls (e.g. Retry or Refresh buttons). */
  actions?: ReactNode;
  /** Optional nested structured content below `body`. */
  children?: ReactNode;
  /** Optional additional CSS class name. */
  className?: string;
}

interface ToneVisualConfig {
  bannerClass: string;
  pillClass: string;
  bannerStyle: CSSProperties;
  pillStyle: CSSProperties;
  Icon: ComponentType<IconProps>;
  defaultLabels: Record<SupportedLocale, string>;
}

const TONE_CONFIG: Record<StatusBannerTone, ToneVisualConfig> = {
  info: {
    bannerClass: "kg-banner--info",
    pillClass: "kg-pill--info",
    bannerStyle: {
      backgroundColor: "var(--lavender-soft)",
      color: "var(--voice-primary)",
      borderColor: "var(--teal-medium)",
      borderRadius: "var(--radius-card)",
      padding: "var(--kg-space-3) var(--kg-space-4)",
      gap: "var(--kg-space-3)",
    },
    pillStyle: {
      alignSelf: "flex-start",
      backgroundColor: "var(--teal-pale)",
      color: "var(--voice-primary)",
      borderColor: "var(--teal-medium)",
      fontFamily: "var(--font-primary)",
      fontWeight: 600,
    },
    Icon: InfoIcon,
    defaultLabels: {
      "en-IN": "Info",
      "hi-IN": "सूचना",
      "ta-IN": "தகவல்",
      "te-IN": "సమాచారం",
      "kn-IN": "ಮಾಹಿತಿ",
      "ml-IN": "വിവരം",
    },
  },
  caution: {
    bannerClass: "kg-banner--caution",
    pillClass: "kg-pill--caution",
    bannerStyle: {
      backgroundColor: "var(--warning-bg)",
      color: "var(--warning)",
      borderColor: "var(--kg-caution-border)",
      borderRadius: "var(--radius-card)",
      padding: "var(--kg-space-3) var(--kg-space-4)",
      gap: "var(--kg-space-3)",
    },
    pillStyle: {
      alignSelf: "flex-start",
      backgroundColor: "var(--surface)",
      color: "var(--warning)",
      borderColor: "var(--kg-caution-border)",
      borderStyle: "dashed",
      fontFamily: "var(--font-primary)",
      fontWeight: 600,
    },
    Icon: AlertTriangleIcon,
    defaultLabels: {
      "en-IN": "Caution",
      "hi-IN": "सावधानी",
      "ta-IN": "கவனம்",
      "te-IN": "జాగ్రత్త",
      "kn-IN": "ಎಚ್ಚರಿಕೆ",
      "ml-IN": "ശ്രദ്ധിക്കുക",
    },
  },
  warning: {
    bannerClass: "kg-banner--danger",
    pillClass: "kg-pill--danger",
    bannerStyle: {
      backgroundColor: "var(--danger-bg)",
      color: "var(--danger)",
      borderColor: "var(--kg-danger-border)",
      borderRadius: "var(--radius-card)",
      padding: "var(--kg-space-3) var(--kg-space-4)",
      gap: "var(--kg-space-3)",
    },
    pillStyle: {
      alignSelf: "flex-start",
      backgroundColor: "var(--surface)",
      color: "var(--danger)",
      borderColor: "var(--kg-danger-border)",
      fontFamily: "var(--font-primary)",
      fontWeight: 600,
    },
    Icon: AlertCircleIcon,
    defaultLabels: {
      "en-IN": "Warning",
      "hi-IN": "चेतावनी",
      "ta-IN": "எச்சரிக்கை",
      "te-IN": "హెచ్చరిక",
      "kn-IN": "ಮುನ್ನೆಚ್ಚರಿಕೆ",
      "ml-IN": "മನ್ನറിയിപ്പ്",
    },
  },
  ready: {
    bannerClass: "kg-banner--saved",
    pillClass: "kg-pill--confirmed",
    bannerStyle: {
      backgroundColor: "var(--success-bg)",
      color: "var(--success)",
      borderColor: "var(--kg-accepted-border)",
      borderRadius: "var(--radius-card)",
      padding: "var(--kg-space-3) var(--kg-space-4)",
      gap: "var(--kg-space-3)",
    },
    pillStyle: {
      alignSelf: "flex-start",
      backgroundColor: "var(--surface)",
      color: "var(--success)",
      borderColor: "var(--kg-accepted-border)",
      fontFamily: "var(--font-primary)",
      fontWeight: 600,
    },
    Icon: CheckCircleIcon,
    defaultLabels: {
      "en-IN": "Ready",
      "hi-IN": "तैयार",
      "ta-IN": "தயார்",
      "te-IN": "సిద్ధం",
      "kn-IN": "ಸಿದ್ಧ",
      "ml-IN": "തയ്യാർ",
    },
  },
};

/**
 * Reusable semantic notice banner (`info` / `caution` / `warning` / `ready`).
 *
 * Always pairs an explicit inline SVG icon, a readable text status pill,
 * and distinct border/surface styling using Wispr Flow semantic tokens so
 * meaning is never conveyed by color alone.
 */
export function StatusBanner({
  tone,
  title,
  body,
  statusLabel,
  locale = "en-IN",
  role,
  actions,
  children,
  className,
}: StatusBannerProps) {
  const titleId = useId();
  const config = TONE_CONFIG[tone];
  const Icon = config.Icon;
  const resolvedLabel = statusLabel ?? config.defaultLabels[locale];
  const bannerClasses = className
    ? `kg-banner ${config.bannerClass} ${className}`
    : `kg-banner ${config.bannerClass}`;

  return (
    <div
      className={bannerClasses}
      style={config.bannerStyle}
      role={role}
      aria-labelledby={role === "region" ? titleId : undefined}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--kg-space-2)",
          flex: "1 1 14rem",
          minWidth: 0,
        }}
      >
        <span className={`kg-pill ${config.pillClass}`} style={config.pillStyle}>
          <Icon size={18} />
          <span>{resolvedLabel}</span>
        </span>
        <p
          id={titleId}
          style={{
            fontFamily: "var(--font-primary)",
            fontWeight: 600,
            lineHeight: 1.4,
            color: "inherit",
          }}
        >
          {title}
        </p>
        {body ? (
          <p
            style={{
              fontFamily: "var(--font-primary)",
              fontSize: "var(--kg-text-label)",
              lineHeight: "var(--kg-leading-body)",
              color: "var(--text-primary)",
            }}
          >
            {body}
          </p>
        ) : null}
        {children}
      </div>
      {actions ? <div className="kg-action-group">{actions}</div> : null}
    </div>
  );
}
