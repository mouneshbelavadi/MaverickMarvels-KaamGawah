import { useId, useMemo, useRef } from "react";
import type { OrderWithSummary } from "../api/client";
import { buildWorkOrderPath, navigateTo } from "../app/router";
import { getAuthAndChatCopy } from "../i18n/authAndChatCopy";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
} from "../i18n/passbookCopy";
import { getDocumentLang, type SupportedLocale } from "../i18n/strings";
import { formatInrFromPaise, formatIstDateLabel } from "../utils/format";
import { useModalFocus } from "../utils/useModalFocus";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  BellIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  InfoIcon,
} from "./Icons";

export type OrderAlertKind = "overdue" | "due_today" | "flag";
export type OrderAlertTone = "danger" | "caution" | "info";

/** Real passbook alert derived strictly from server-computed order summaries and flags. */
export interface DerivedOrderAlert {
  id: string;
  orderId: string;
  kind: OrderAlertKind;
  tone: OrderAlertTone;
  badgeLabel: string;
  title: string;
  batchTitle: string;
  contractorLabel: string;
  amountLabel: string | null;
  dateLabel: string | null;
  detailText: string | null;
}

/** Props for the topbar bell `NotificationsModal` dialog. */
export interface NotificationsModalProps {
  /** Controls whether the modal dialog is open and listening for Escape/focus trap. */
  isOpen: boolean;
  /** Currently active UI locale. */
  locale: SupportedLocale;
  /** Workspace orders used as the authoritative source for derived alerts. */
  orders: readonly OrderWithSummary[];
  /** Optional pre-derived alerts matching `orders` and `locale`. */
  alerts?: readonly DerivedOrderAlert[];
  /** Closes the modal and opens the referenced order inside Work Passbook. */
  onOpenOrder?: (orderId: string) => void;
  /** Dismisses the modal dialog. */
  onClose: () => void;
}

const ALERT_KIND_PRIORITY: Record<OrderAlertKind, number> = {
  overdue: 0,
  due_today: 1,
  flag: 2,
};

/** Returns today's calendar date (`YYYY-MM-DD`) in `Asia/Kolkata`. */
export function getTodayIstIso(): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fall back to explicit UTC+05:30 offset formatting when Intl timezone data is unavailable.
  }
  const shifted = new Date(Date.now() + 330 * 60_000);
  return shifted.toISOString().slice(0, 10);
}

function formatFlagTitle(prefix: string, flagLabel: string): string {
  const cleanPrefix = prefix.trim();
  if (!cleanPrefix) {
    return flagLabel;
  }
  if (cleanPrefix.endsWith(":") || cleanPrefix.endsWith("：")) {
    return `${cleanPrefix} ${flagLabel}`;
  }
  return `${cleanPrefix}: ${flagLabel}`;
}

/**
 * Derives real passbook alerts strictly from live workspace `orders`:
 * 1. `summary.is_overdue` -> overdue balance reminder
 * 2. `payment_due_date_ist === todayIst` (with `outstanding_paise > 0`) or
 *    `delivery_due_date_ist === todayIst` (when `!has_delivery_classified`) -> due today alert
 * 3. `order.flags` (`DiscrepancyFlag[]`) -> passbook discrepancy alerts
 */
export function deriveOrderAlerts(
  orders: readonly OrderWithSummary[],
  locale: SupportedLocale,
  todayIst = getTodayIstIso(),
): DerivedOrderAlert[] {
  if (orders.length === 0) {
    return [];
  }

  const passbookCopy = getPassbookCopy(locale);
  const notifCopy = getAuthAndChatCopy(locale).notifications;
  const flagCodesMap = passbookCopy.flagCodes as Record<string, string>;
  const derived: DerivedOrderAlert[] = [];

  for (const item of orders) {
    const { order, summary, flags } = item;
    const workLabel = formatWorkTypeLabel(order.work_type, locale);
    const unitLabel = formatUnitLabel(order.unit, locale);
    const batchTitle = `${workLabel} · ${order.assigned_qty} ${unitLabel}`;
    const contractorLabel =
      order.contractor_alias?.trim() || passbookCopy.common.notSet;
    const overdueFlag =
      flags.find((flag) => flag.code === "OVERDUE_BALANCE") ?? null;

    if (summary.is_overdue) {
      const amountPaise =
        summary.outstanding_paise > 0
          ? summary.outstanding_paise
          : overdueFlag?.amount_paise ?? null;
      const dueDateIst =
        order.payment_due_date_ist ?? overdueFlag?.agreed_due_date_ist ?? null;

      derived.push({
        id: `${order.id}:overdue`,
        orderId: order.id,
        kind: "overdue",
        tone: "danger",
        badgeLabel: passbookCopy.workPassbook.overdueBadge,
        title: notifCopy.overdueAlertTitle,
        batchTitle,
        contractorLabel,
        amountLabel:
          amountPaise !== null && amountPaise > 0
            ? formatInrFromPaise(amountPaise)
            : null,
        dateLabel: dueDateIst
          ? `${passbookCopy.workPassbook.paymentDueLabel}: ${formatIstDateLabel(dueDateIst, passbookCopy.common.notSet)}`
          : null,
        detailText: overdueFlag?.message?.trim() || null,
      });
    }

    const isPaymentDueToday =
      order.payment_due_date_ist !== null &&
      order.payment_due_date_ist === todayIst &&
      summary.outstanding_paise > 0;
    const isDeliveryDueToday =
      order.delivery_due_date_ist !== null &&
      order.delivery_due_date_ist === todayIst &&
      !summary.has_delivery_classified;

    if (isPaymentDueToday || isDeliveryDueToday) {
      const dueParts: string[] = [];
      if (isPaymentDueToday && order.payment_due_date_ist) {
        dueParts.push(
          `${passbookCopy.workPassbook.paymentDueLabel}: ${formatIstDateLabel(order.payment_due_date_ist, passbookCopy.common.notSet)}`,
        );
      }
      if (isDeliveryDueToday && order.delivery_due_date_ist) {
        dueParts.push(
          `${passbookCopy.workPassbook.deliveryDueLabel}: ${formatIstDateLabel(order.delivery_due_date_ist, passbookCopy.common.notSet)}`,
        );
      }

      derived.push({
        id: `${order.id}:due_today`,
        orderId: order.id,
        kind: "due_today",
        tone: "caution",
        badgeLabel: passbookCopy.workPassbook.dueTodayBadge,
        title: notifCopy.dueTodayAlertTitle,
        batchTitle,
        contractorLabel,
        amountLabel: isPaymentDueToday
          ? formatInrFromPaise(summary.outstanding_paise)
          : null,
        dateLabel: dueParts.join(" · ") || null,
        detailText: null,
      });
    }

    flags.forEach((flag, index) => {
      // Avoid emitting a duplicate row when OVERDUE_BALANCE was already represented by summary.is_overdue.
      if (flag.code === "OVERDUE_BALANCE" && summary.is_overdue) {
        return;
      }

      const flagLabel =
        flagCodesMap[flag.code] ?? flag.code.replace(/_/g, " ");
      const tone: OrderAlertTone =
        flag.code === "OVERDUE_BALANCE"
          ? "danger"
          : flag.severity === "caution"
            ? "caution"
            : "info";

      derived.push({
        id: `${order.id}:flag:${flag.code}:${index}`,
        orderId: order.id,
        kind: "flag",
        tone,
        badgeLabel: flagLabel,
        title: formatFlagTitle(notifCopy.flagAlertPrefix, flagLabel),
        batchTitle,
        contractorLabel,
        amountLabel:
          flag.amount_paise !== null
            ? formatInrFromPaise(flag.amount_paise)
            : null,
        dateLabel: flag.agreed_due_date_ist
          ? `${passbookCopy.workPassbook.paymentDueLabel}: ${formatIstDateLabel(flag.agreed_due_date_ist, passbookCopy.common.notSet)}`
          : null,
        detailText: flag.message?.trim() || null,
      });
    });
  }

  return derived.sort(
    (left, right) =>
      ALERT_KIND_PRIORITY[left.kind] - ALERT_KIND_PRIORITY[right.kind],
  );
}

function renderAlertToneIcon(tone: OrderAlertTone) {
  switch (tone) {
    case "danger":
      return <AlertCircleIcon size={16} />;
    case "caution":
      return <AlertTriangleIcon size={16} />;
    case "info":
      return <InfoIcon size={16} />;
  }
}

function resolvePillClass(tone: OrderAlertTone): string {
  switch (tone) {
    case "danger":
      return "kg-pill kg-pill--danger";
    case "caution":
      return "kg-pill kg-pill--caution";
    case "info":
      return "kg-pill kg-pill--info";
  }
}

/**
 * Accessible Notifications & Alerts modal opened from the topbar Bell trigger (`button.kg-notif-trigger`).
 */
export function NotificationsModal({
  isOpen,
  locale,
  orders,
  alerts: prederivedAlerts,
  onOpenOrder,
  onClose,
}: NotificationsModalProps) {
  const titleId = useId();
  const subtitleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const passbookCopy = getPassbookCopy(locale);
  const notifCopy = getAuthAndChatCopy(locale).notifications;

  useModalFocus({
    isOpen,
    containerRef: dialogRef,
    onClose,
  });

  const alerts = useMemo(
    () => prederivedAlerts ?? deriveOrderAlerts(orders, locale),
    [prederivedAlerts, orders, locale],
  );

  if (!isOpen) {
    return null;
  }

  function handleOpenAlert(orderId: string): void {
    onClose();
    if (onOpenOrder) {
      onOpenOrder(orderId);
    } else {
      navigateTo(buildWorkOrderPath(orderId));
    }
  }

  return (
    <div
      className="kg-modal-backdrop"
      lang={getDocumentLang(locale)}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="kg-modal-dialog notranslate"
        translate="no"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        tabIndex={-1}
      >
        <div className="kg-modal-header">
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--kg-space-1)",
              minWidth: 0,
              flex: "1 1 12rem",
            }}
          >
            <h2
              id={titleId}
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "var(--kg-space-2)",
              }}
            >
              <BellIcon size={22} />
              <span>{notifCopy.modalTitle}</span>
              {alerts.length > 0 ? (
                <span className="kg-pill kg-pill--caution kg-num">
                  {alerts.length}
                </span>
              ) : null}
            </h2>
            <p id={subtitleId} className="kg-field-hint">
              {notifCopy.modalSubtitle}
            </p>
          </div>

          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
            aria-label={passbookCopy.common.close}
          >
            <span>{passbookCopy.common.close}</span>
          </button>
        </div>

        <div className="kg-modal-body">
          {alerts.length === 0 ? (
            <div className="kg-card kg-notif-empty" role="status">
              <div
                className="kg-section-header"
                style={{ justifyContent: "flex-start" }}
              >
                <span className="kg-pill kg-pill--confirmed">
                  <CheckCircleIcon size={18} />
                  <span>{notifCopy.emptyTitle}</span>
                </span>
              </div>
              <p className="kg-field-hint">{notifCopy.emptyBody}</p>
            </div>
          ) : (
            <ul className="kg-batch-list kg-notif-list">
              {alerts.map((alert) => (
                <li key={alert.id}>
                  <button
                    type="button"
                    className={`kg-batch-row kg-notif-item kg-notif-item--${alert.tone}`}
                    onClick={() => handleOpenAlert(alert.orderId)}
                    style={{
                      width: "100%",
                      minHeight: "var(--kg-tap-primary)",
                      textAlign: "start",
                      font: "inherit",
                      color: "inherit",
                      cursor: "pointer",
                      touchAction: "manipulation",
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "var(--kg-space-2)",
                        width: "100%",
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          color: "var(--kg-ink)",
                          overflowWrap: "break-word",
                        }}
                      >
                        {alert.title}
                      </span>
                      <span className={resolvePillClass(alert.tone)}>
                        {renderAlertToneIcon(alert.tone)}
                        <span>{alert.badgeLabel}</span>
                      </span>
                    </span>

                    <span
                      className="kg-field-hint kg-num"
                      style={{
                        display: "block",
                        width: "100%",
                        color: "var(--kg-ink)",
                        fontWeight: 600,
                      }}
                    >
                      {alert.batchTitle} · {alert.contractorLabel}
                    </span>

                    {alert.detailText ? (
                      <span
                        className="kg-field-hint"
                        style={{ display: "block", width: "100%" }}
                      >
                        {alert.detailText}
                      </span>
                    ) : null}

                    <span
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "var(--kg-space-2)",
                        width: "100%",
                        paddingTop: "var(--kg-space-1)",
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "baseline",
                          gap: "var(--kg-space-2)",
                          minWidth: 0,
                        }}
                      >
                        {alert.amountLabel ? (
                          <span
                            className="kg-money"
                            style={{ fontWeight: 700, color: "var(--kg-ink)" }}
                          >
                            {alert.amountLabel}
                          </span>
                        ) : null}
                        {alert.dateLabel ? (
                          <span className="kg-field-hint kg-num">
                            {alert.dateLabel}
                          </span>
                        ) : null}
                      </span>

                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                          fontWeight: 700,
                          fontSize: "var(--kg-text-sm)",
                          color: "var(--kg-primary-soft-ink)",
                          marginInlineStart: "auto",
                        }}
                      >
                        <span>{notifCopy.openBatchAction}</span>
                        <ChevronRightIcon size={16} />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="kg-modal-footer">
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
          >
            <span>{passbookCopy.common.close}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
