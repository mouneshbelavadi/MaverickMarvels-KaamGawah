import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function isElementVisible(el: HTMLElement): boolean {
  if (el.getAttribute("aria-hidden") === "true") {
    return false;
  }
  return el.getClientRects().length > 0;
}

export interface UseModalFocusOptions {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  canDismiss?: boolean;
}

/**
 * Accessible modal focus manager:
 * - Captures previously focused element and restores focus on close/unmount.
 * - Moves initial focus cleanly into the modal dialog container.
 * - Traps `Tab` and `Shift+Tab` inside visible focusable controls in the dialog.
 * - Handles `Escape` dismissal when `canDismiss` is true.
 */
export function useModalFocus({
  isOpen,
  containerRef,
  onClose,
  canDismiss = true,
}: UseModalFocusOptions): void {
  const onCloseRef = useRef(onClose);
  const canDismissRef = useRef(canDismiss);
  onCloseRef.current = onClose;
  canDismissRef.current = canDismiss;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const dialogEl = containerRef.current;
    if (dialogEl) {
      dialogEl.focus({ preventScroll: true });
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        if (canDismissRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const container = containerRef.current;
      if (!container) {
        return;
      }

      const candidates = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(isElementVisible);

      if (candidates.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = candidates[0];
      const last = candidates[candidates.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (!active || active === container || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === container || active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocused && document.contains(previousFocused)) {
        window.requestAnimationFrame(() => {
          if (document.contains(previousFocused)) {
            previousFocused.focus({ preventScroll: true });
          }
        });
      }
    };
  }, [isOpen, containerRef]);
}
