import { useEffect, useId, useRef } from "react";
import type { OrderWithSummary } from "../api/client";
import {
  formatUnitLabel,
  formatWorkTypeLabel,
  getPassbookCopy,
} from "../i18n/passbookCopy";
import type { SupportedLocale } from "../i18n/strings";
import { formatInrFromPaise } from "../utils/format";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  PassbookIcon,
} from "./Icons";

/** Props for the accessible `BatchSwitcherModal` active-batch selector dialog. */
export interface BatchSwitcherModalProps {
  /** Controls whether the modal dialog is rendered and listening for Escape. */
  isOpen: boolean;
  /** Active UI display locale (`en-IN`, `hi-IN`, or `ta-IN`). */
  locale: SupportedLocale;
  /** List of workspace orders with server-computed summaries and flags. */
  orders: readonly OrderWithSummary[];
  /** Currently selected active order ID, or `null` when none is selected. */
  activeOrderId: string | null;
  /** Invoked when the worker chooses an order from the list. */
  onSelectOrder: (orderId: string) => void;
  /** Invoked when the worker chooses to create a new work batch. */
  onCreateNewBatch: () => void;
  /** Invoked when the modal is dismissed via Close, Escape, or backdrop click. */
  onClose: () => void;
}

/**
 * Accessible modal dialog allowing the worker to inspect and switch the active
 * work batch or start a new batch without client-side balance math.
 */
export function BatchSwitcherModal({
  isOpen,
  locale,
  orders,
  activeOrderId,
  onSelectOrder,
  onCreateNewBatch,
  onClose,
}: BatchSwitcherModalProps) {
  const titleId = useId();
  const hintId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const copy = getPassbookCopy(locale);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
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
        aria-describedby={hintId}
        tabIndex={-1}
      >
        <div className="kg-modal-header">
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--kg-space-1)" }}>
            <h2 id={titleId} style={{ display: "flex", alignItems: "center", gap: "var(--kg-space-2)" }}>
              <PassbookIcon size={24} />
              <span>{copy.workPassbook.batchSwitcherTitle}</span>
            </h2>
            <p id={hintId} className="kg-field-help">
              {copy.workPassbook.batchSwitcherHint}
            </p>
          </div>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
            aria-label={copy.common.close}
          >
            {copy.common.close}
          </button>
        </div>

        <div className="kg-modal-body">
          {orders.length === 0 ? (
            <div className="kg-card">
              <p style={{ fontWeight: 700 }}>{copy.workPassbook.emptyHeading}</p>
              <p className="kg-field-help">{copy.workPassbook.emptyDescription}</p>
            </div>
          ) : (
            <ul className="kg-batch-list">
              {orders.map(({ order, summary, flags }) => {
                const isActive = order.id === activeOrderId;
                const workLabel = formatWorkTypeLabel(order.work_type, locale);
                const unitLabel = formatUnitLabel(order.unit, locale);
                const contractorLabel = order.contractor_alias || copy.common.notSet;
                const hasOverdue =
                  summary.is_overdue ||
                  flags.some((flag) => flag.code === "OVERDUE_BALANCE");
                const hasUnaccounted =
                  summary.unaccounted_qty > 0 ||
                  flags.some((flag) => flag.code === "UNACCOUNTED_PIECES");

                return (
                  <li
                    key={order.id}
                    className={
                      isActive ? "kg-batch-card kg-batch-card--active" : "kg-batch-card"
                    }
                  >
                    <div className="kg-section-header">
                      <div style={{ minWidth: 0 }}>
                        <h3 style={{ fontSize: "var(--kg-text-body)" }}>
                          {workLabel}
                        </h3>
                        <p className="kg-field-help">{contractorLabel}</p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "var(--kg-space-1)",
                        }}
                      >
                        {isActive ? (
                          <span className="kg-pill kg-pill--info">
                            <CheckCircleIcon size={16} />
                            <span>{copy.workPassbook.activeBadge}</span>
                          </span>
                        ) : null}
                        {order.is_demo_seed ? (
                          <span className="kg-pill kg-pill--caution">
                            <span>{copy.common.demoBadge}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="kg-summary-row">
                      <span className="kg-summary-row-label">
                        {copy.workPassbook.buckets.accepted.title}
                      </span>
                      <span className="kg-num" style={{ fontWeight: 700 }}>
                        {summary.accepted_qty} / {order.assigned_qty} {unitLabel}
                      </span>
                    </div>

                    <div className="kg-summary-row">
                      <span className="kg-summary-row-label">
                        {copy.earnings.zone1Confirmed.outstanding}
                      </span>
                      <span className="kg-money" style={{ fontWeight: 700 }}>
                        {formatInrFromPaise(summary.outstanding_paise)}
                      </span>
                    </div>

                    {summary.advance_or_credit_paise > 0 ? (
                      <div className="kg-summary-row">
                        <span className="kg-summary-row-label">
                          {copy.earnings.zone1Confirmed.advanceCredit}
                        </span>
                        <span className="kg-money" style={{ fontWeight: 700 }}>
                          {formatInrFromPaise(summary.advance_or_credit_paise)}
                        </span>
                      </div>
                    ) : null}

                    {hasOverdue || hasUnaccounted ? (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "var(--kg-space-2)",
                        }}
                      >
                        {hasOverdue ? (
                          <span className="kg-pill kg-pill--danger">
                            <AlertCircleIcon size={16} />
                            <span>{copy.workPassbook.overdueBadge}</span>
                          </span>
                        ) : null}
                        {hasUnaccounted ? (
                          <span className="kg-pill kg-pill--unresolved">
                            <AlertTriangleIcon size={16} />
                            <span>
                              {summary.unaccounted_qty} {unitLabel} ·{" "}
                              {copy.flagCodes.UNACCOUNTED_PIECES}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="kg-action-group">
                      <button
                        type="button"
                        className={
                          isActive
                            ? "kg-btn kg-btn--primary"
                            : "kg-btn kg-btn--secondary"
                        }
                        aria-pressed={isActive}
                        onClick={() => onSelectOrder(order.id)}
                      >
                        {isActive ? <CheckCircleIcon size={20} /> : null}
                        <span>
                          {isActive
                            ? copy.workPassbook.activeBadge
                            : copy.workPassbook.actions.setActive}
                        </span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="kg-modal-footer">
          <button
            type="button"
            className="kg-btn kg-btn--primary"
            onClick={onCreateNewBatch}
          >
            {copy.workPassbook.actions.newBatch}
          </button>
          <button
            type="button"
            className="kg-btn kg-btn--secondary"
            onClick={onClose}
          >
            {copy.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
