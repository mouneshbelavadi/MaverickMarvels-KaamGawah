import { useId, type ReactNode } from "react";

/** Shared props for accessible decorative inline SVG icons. */
export interface IconProps {
  /** Icon width and height in pixels (standard stroke sizing: 18, 20, or 24). */
  size?: number;
  /** Optional CSS class name for alignment inside buttons or labels. */
  className?: string;
}

/** Props for the custom KaamGawah waveform + passbook vector emblem. */
export interface KaamGawahLogoMarkProps extends IconProps {
  /** Color tone for light surfaces (`default`) or dark forest hero (`onDark`). */
  tone?: "default" | "onDark";
}

/**
 * Authentic custom KaamGawah emblem: rounded-square voice card with 5 vertical
 * waveform bars overlapping a tilted passbook ledger sheet with 3 entry lines.
 */
export function KaamGawahLogoMark({
  size = 38,
  className,
  tone = "default",
}: KaamGawahLogoMarkProps) {
  const rawMaskId = useId();
  const maskId = `kg-logo-cut-${rawMaskId.replace(/:/g, "")}`;

  const isOnDark = tone === "onDark";
  const coverFill = isOnDark ? "#0E2925" : "#1A1A1A";
  const sheetFill = isOnDark ? "#CEEDEA" : "#FFFFFF";
  const sheetStroke = isOnDark ? "#0E2925" : "#1A1A1A";
  const lineFill = isOnDark ? "#0E2925" : "#1A1A1A";
  const voiceCardFill = isOnDark ? "#FFFFFF" : "#1A1A1A";
  const waveBarFill = isOnDark ? "#034F46" : "#FFFFFF";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <defs>
        <mask id={maskId}>
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect
            x="5"
            y="18"
            width="33.5"
            height="36"
            rx="8"
            transform="rotate(-11 22 36)"
            fill="#000000"
            stroke="#000000"
            strokeWidth="4.4"
          />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`}>
        <rect
          x="13"
          y="7"
          width="38"
          height="40"
          rx="8"
          transform="rotate(-15 33 27)"
          fill={coverFill}
        />
        <g transform="rotate(-9 42 35)">
          <rect
            x="27"
            y="17"
            width="30"
            height="35"
            rx="6.5"
            fill={sheetFill}
            stroke={sheetStroke}
            strokeWidth="2.6"
          />
          <rect x="42.5" y="24.5" width="11.2" height="3.2" rx="1.6" fill={lineFill} />
          <rect x="42.5" y="32.9" width="11.2" height="3.2" rx="1.6" fill={lineFill} />
          <rect x="42.5" y="41.3" width="11.2" height="3.2" rx="1.6" fill={lineFill} />
        </g>
      </g>

      <g transform="rotate(-11 22 36)">
        <rect x="5" y="18" width="33.5" height="36" rx="8" fill={voiceCardFill} />
        <rect x="9.5" y="32.3" width="2.9" height="7.4" rx="1.45" fill={waveBarFill} />
        <rect x="14.9" y="28.7" width="2.9" height="14.6" rx="1.45" fill={waveBarFill} />
        <rect x="20.3" y="24.8" width="2.9" height="22.4" rx="1.45" fill={waveBarFill} />
        <rect x="25.7" y="28.7" width="2.9" height="14.6" rx="1.45" fill={waveBarFill} />
        <rect x="31.1" y="32.3" width="2.9" height="7.4" rx="1.45" fill={waveBarFill} />
      </g>
    </svg>
  );
}

interface SvgFrameProps extends IconProps {
  children: ReactNode;
  strokeWidth?: number;
}

function SvgFrame({
  size = 20,
  className,
  strokeWidth = 1.9,
  children,
}: SvgFrameProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

/** Microphone icon for Speak navigation and voice capture controls. */
export function MicIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5 10.5a7 7 0 0 0 14 0" />
      <path d="M12 17.5v4" />
      <path d="M8.5 21.5h7" />
    </SvgFrame>
  );
}

/** Passbook ledger icon representing work batches and piece records. */
export function PassbookIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8.5 3v18" />
      <path d="M12 8h4.5" />
      <path d="M12 12h4.5" />
      <path d="M12 16h3" />
    </SvgFrame>
  );
}

/** Rupee wallet icon representing earnings, receipts, and balances. */
export function RupeeWalletIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className} strokeWidth={1.85}>
      <path d="M5.5 7V5.2A1.7 1.7 0 0 1 7.2 3.5h9.6a1.7 1.7 0 0 1 1.7 1.7V7" />
      <rect x="2.5" y="7" width="19" height="14" rx="2.5" />
      <path d="M16.5 12.5h5v3h-5a1.5 1.5 0 0 1 0-3z" />
      <path d="M6.8 10.3h5.2" />
      <path d="M6.8 13h5.2" />
      <path d="M9.3 10.3c1.3 0 2.1.6 2.1 1.5 0 1-.8 1.7-2.2 1.7H7.2l3.8 4" />
    </SvgFrame>
  );
}

/** Settings gear icon for language, preferences, and account controls. */
export function SettingsIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
    </SvgFrame>
  );
}

/** Globe icon for language selection controls. */
export function LanguageIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="3.8" ry="9" />
      <path d="M3.4 9.5h17.2M3.4 14.5h17.2" />
    </SvgFrame>
  );
}

/** Protective shield icon representing worker-owned record privacy. */
export function ShieldIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <path d="M12 3l7 3v5.5c0 4.6-3 8.4-7 9.5-4-1.1-7-4.9-7-9.5V6l7-3z" />
      <path d="M9.5 12.2l1.8 1.8 3.5-3.6" />
    </SvgFrame>
  );
}

/** Informational circle icon for neutral notices and disclosures. */
export function InfoIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11.5v4.5" />
      <path d="M12 8h.01" />
    </SvgFrame>
  );
}

/** Check-circle icon for ready or confirmed status indicators. */
export function CheckCircleIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.2l2.4 2.4 4.8-5" />
    </SvgFrame>
  );
}

/** Warning triangle icon for caution notices and rework alerts. */
export function AlertTriangleIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <path d="M10.3 4.3L2.7 17.5A1.8 1.8 0 0 0 4.3 20h15.4a1.8 1.8 0 0 0 1.6-2.5L13.7 4.3a1.9 1.9 0 0 0-3.4 0z" />
      <path d="M12 9.5v4.2" />
      <path d="M12 16.8h.01" />
    </SvgFrame>
  );
}

/** Alert circle icon for warning or error notices requiring attention. */
export function AlertCircleIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.2h.01" />
    </SvgFrame>
  );
}

/** Speaker volume icon for user-triggered spoken instructions and TTS readback. */
export function VolumeIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </SvgFrame>
  );
}

/** Exit door icon for the single consolidated Log Out button. */
export function LogOutIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </SvgFrame>
  );
}

/** Keyboard icon for "Type instead" equal-access transcript input control. */
export function KeyboardIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 13h.01M17 13h.01M9.5 14.5h5" />
    </SvgFrame>
  );
}

/** Left arrow icon for reliable detail-to-list back navigation. */
export function ArrowLeftIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <path d="M19 12H5" />
      <polyline points="12 19 5 12 12 5" />
    </SvgFrame>
  );
}

/** Swap arrows icon for switching active work batches. */
export function SwitchArrowsIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <path d="M7 16V4M7 4l-3.5 3.5M7 4l3.5 3.5" />
      <path d="M17 8v12M17 20l-3.5-3.5M17 20l3.5-3.5" />
    </SvgFrame>
  );
}

/** Clock icon for recent journal activity and logged entries. */
export function HistoryClockIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </SvgFrame>
  );
}

/** Notification bell icon for alerts and pending status disclosures. */
export function BellIcon({ size = 20, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className} strokeWidth={1.85}>
      <path d="M6.5 8.5a5.5 5.5 0 0 1 11 0c0 5.5 3 8.5 3 8.5H3.5c0 0 3-3 3-8.5Z" />
      <path d="M10.2 20a2 2 0 0 0 3.6 0" />
    </SvgFrame>
  );
}

/** Right chevron icon for navigation, alert, and Settings rows. */
export function ChevronRightIcon({ size = 18, className }: IconProps) {
  return (
    <SvgFrame size={size} className={className} strokeWidth={1.85}>
      <polyline points="9 6 15 12 9 18" />
    </SvgFrame>
  );
}
