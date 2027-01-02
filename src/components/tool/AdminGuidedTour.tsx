import { ArrowLeft, ArrowRight, HelpCircle, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export const ADMIN_TOUR_STORAGE_KEY = 'hasSeenAdminTour';

export interface AdminTourStep {
  id: string;
  target: string;
  title: string;
  description: string;
  onBeforeShow?: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  centered: boolean;
}

interface AdminTourPromptBarProps {
  onStartTour: () => void;
  onDismiss: () => void;
}

export function AdminTourPromptBar({ onStartTour, onDismiss }: AdminTourPromptBarProps) {
  return (
    <div
      role="region"
      aria-label="Admin guided tour prompt"
      className="px-3.5 py-2.5 border border-[var(--accent-border)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <HelpCircle className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5 sm:mt-0" />
        <div className="min-w-0">
          <p className="font-serif text-sm font-medium text-[var(--text-primary)] leading-snug">
            New to the Typing Tool?
          </p>
          <p className="text-xs text-[var(--text-secondary)] leading-snug">
            Take a quick 6-step walkthrough covering profiles, video note files, typing scope, timestamps, saving, and exports.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-auto">
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[34px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
        >
          Dismiss
        </button>
        <button
          type="button"
          onClick={onStartTour}
          className="min-h-[34px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
        >
          Start Guide
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface AdminGuidedTourProps {
  isOpen: boolean;
  steps: AdminTourStep[];
  onClose: (completed: boolean) => void;
}

const SPOTLIGHT_PADDING = 6;
const VIEWPORT_MARGIN = 12;
const POPOVER_GAP = 12;
const POPOVER_MAX_WIDTH = 360;

export function AdminGuidedTour({ isOpen, steps, onClose }: AdminGuidedTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [popoverCoords, setPopoverCoords] = useState<PopoverCoords>({
    top: 24,
    left: 16,
    width: POPOVER_MAX_WIDTH,
    centered: true,
  });
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledStepRef = useRef<number | null>(null);
  const activeStep = steps[stepIndex] ?? null;

  // Reset to step 0 when opened
  useEffect(() => {
    if (!isOpen) {
      lastScrolledStepRef.current = null;
      setTargetRect(null);
      return;
    }
    setStepIndex(0);
  }, [isOpen]);

  // Run step preparation callback (e.g., switch mode/tab/rail)
  useEffect(() => {
    if (!isOpen || !activeStep) return;
    lastScrolledStepRef.current = null;
    activeStep.onBeforeShow?.();
  }, [isOpen, stepIndex, activeStep?.id]);

  const measureAndPosition = useCallback(
    (shouldScroll: boolean) => {
      if (!isOpen || !activeStep) return;

      const el = document.querySelector<HTMLElement>(activeStep.target);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardWidth = Math.min(POPOVER_MAX_WIDTH, Math.max(240, vw - VIEWPORT_MARGIN * 2));
      const cardHeight = popoverRef.current?.offsetHeight ?? 210;

      if (!el) {
        setTargetRect(null);
        setPopoverCoords({
          top: Math.max(VIEWPORT_MARGIN, (vh - cardHeight) / 2),
          left: Math.max(VIEWPORT_MARGIN, (vw - cardWidth) / 2),
          width: cardWidth,
          centered: true,
        });
        return;
      }

      if (shouldScroll) {
        const rectBefore = el.getBoundingClientRect();
        const isOutOfView =
          rectBefore.top < 80 ||
          rectBefore.bottom > vh - 40 ||
          rectBefore.height > vh - 120;
        if (isOutOfView) {
          el.scrollIntoView({
            behavior: 'smooth',
            block: rectBefore.height > vh * 0.6 ? 'start' : 'center',
            inline: 'nearest',
          });
        }
      }

      const raw = el.getBoundingClientRect();
      // Skip invisible / detached rects
      if (raw.width === 0 && raw.height === 0) {
        setTargetRect(null);
        setPopoverCoords({
          top: Math.max(VIEWPORT_MARGIN, (vh - cardHeight) / 2),
          left: Math.max(VIEWPORT_MARGIN, (vw - cardWidth) / 2),
          width: cardWidth,
          centered: true,
        });
        return;
      }

      const pad = SPOTLIGHT_PADDING;
      const top = Math.max(VIEWPORT_MARGIN / 2, raw.top - pad);
      const left = Math.max(VIEWPORT_MARGIN / 2, raw.left - pad);
      const right = Math.min(vw - VIEWPORT_MARGIN / 2, raw.right + pad);
      const bottom = Math.min(vh - VIEWPORT_MARGIN / 2, raw.bottom + pad);
      const rect: SpotlightRect = {
        top,
        left,
        width: Math.max(0, right - left),
        height: Math.max(0, bottom - top),
      };
      setTargetRect(rect);

      // Compute best placement for the popover without clipping off-screen
      const spaceBelow = vh - (rect.top + rect.height) - VIEWPORT_MARGIN;
      const spaceAbove = rect.top - VIEWPORT_MARGIN;
      const spaceRight = vw - (rect.left + rect.width) - VIEWPORT_MARGIN;
      const spaceLeft = rect.left - VIEWPORT_MARGIN;

      let popTop = VIEWPORT_MARGIN;
      let popLeft = VIEWPORT_MARGIN;
      let centered = false;

      if (spaceBelow >= cardHeight + POPOVER_GAP) {
        // Place below target
        popTop = rect.top + rect.height + POPOVER_GAP;
        popLeft = rect.left;
      } else if (spaceAbove >= cardHeight + POPOVER_GAP) {
        // Place above target
        popTop = rect.top - cardHeight - POPOVER_GAP;
        popLeft = rect.left;
      } else if (spaceRight >= cardWidth + POPOVER_GAP) {
        // Place to the right of target
        popLeft = rect.left + rect.width + POPOVER_GAP;
        popTop = rect.top;
      } else if (spaceLeft >= cardWidth + POPOVER_GAP) {
        // Place to the left of target
        popLeft = rect.left - cardWidth - POPOVER_GAP;
        popTop = rect.top;
      } else {
        // Target fills most of viewport: pin cleanly at bottom center
        popTop = vh - cardHeight - VIEWPORT_MARGIN;
        popLeft = (vw - cardWidth) / 2;
        centered = true;
      }

      // Clamp strictly within viewport bounds
      popLeft = Math.max(VIEWPORT_MARGIN, Math.min(vw - cardWidth - VIEWPORT_MARGIN, popLeft));
      popTop = Math.max(VIEWPORT_MARGIN, Math.min(vh - cardHeight - VIEWPORT_MARGIN, popTop));

      setPopoverCoords({
        top: Math.round(popTop),
        left: Math.round(popLeft),
        width: cardWidth,
        centered,
      });
    },
    [isOpen, activeStep],
  );

  // Measure target with retries after tab/mode switches and observe scroll/resize
  useLayoutEffect(() => {
    if (!isOpen || !activeStep) return;

    let cancelled = false;
    let rafId: number | null = null;
    const timers: number[] = [];

    const runMeasure = (scrollIfFirst: boolean) => {
      if (cancelled) return;
      const shouldScroll = scrollIfFirst && lastScrolledStepRef.current !== stepIndex;
      const el = document.querySelector<HTMLElement>(activeStep.target);
      if (el && shouldScroll) {
        lastScrolledStepRef.current = stepIndex;
      }
      measureAndPosition(shouldScroll);
    };

    // Immediate + deferred measurements so newly switched tabs & smooth scrolls settle cleanly
    rafId = window.requestAnimationFrame(() => runMeasure(true));
    for (const delay of [80, 200, 380, 600]) {
      timers.push(window.setTimeout(() => runMeasure(true), delay));
    }

    const onViewportChange = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => runMeasure(false));
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onViewportChange);
      const targetEl = document.querySelector<HTMLElement>(activeStep.target);
      if (targetEl) resizeObserver.observe(targetEl);
      if (popoverRef.current) resizeObserver.observe(popoverRef.current);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      for (const t of timers) window.clearTimeout(t);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      resizeObserver?.disconnect();
    };
  }, [isOpen, stepIndex, activeStep, measureAndPosition]);

  // Keyboard navigation: Escape closes, Left/Right step
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' && stepIndex < steps.length - 1) {
        e.preventDefault();
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault();
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    }

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, stepIndex, steps.length, onClose]);

  if (!isOpen || !activeStep || steps.length === 0) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);

  return (
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-tour-step-title"
      aria-describedby="admin-tour-step-desc"
    >
      {/* Dim backdrop built from 4 cutout rectangles so the spotlighted element stays crisp */}
      {targetRect ? (
        <>
          <div
            aria-hidden="true"
            onClick={() => onClose(false)}
            className="fixed left-0 right-0 top-0 bg-black/55 transition-all duration-200"
            style={{ height: Math.max(0, targetRect.top) }}
          />
          <div
            aria-hidden="true"
            onClick={() => onClose(false)}
            className="fixed left-0 bg-black/55 transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              width: Math.max(0, targetRect.left),
            }}
          />
          <div
            aria-hidden="true"
            onClick={() => onClose(false)}
            className="fixed right-0 bg-black/55 transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              left: targetRect.left + targetRect.width,
            }}
          />
          <div
            aria-hidden="true"
            onClick={() => onClose(false)}
            className="fixed left-0 right-0 bottom-0 bg-black/55 transition-all duration-200"
            style={{ top: targetRect.top + targetRect.height }}
          />

          {/* Crisp editorial spotlight frame */}
          <div
            aria-hidden="true"
            className="fixed pointer-events-none border-2 border-[var(--accent)] ring-1 ring-[var(--bg-surface)]/80 transition-all duration-200"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          onClick={() => onClose(false)}
          className="fixed inset-0 bg-black/55"
        />
      )}

      {/* Editorial broadsheet popover card */}
      <div
        ref={popoverRef}
        className="fixed z-[91] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl transition-all duration-200"
        style={{
          top: popoverCoords.top,
          left: popoverCoords.left,
          width: popoverCoords.width,
          maxHeight: `calc(100vh - ${VIEWPORT_MARGIN * 2}px)`,
          overflowY: 'auto',
        }}
      >
        {/* Top thin progress track */}
        <div className="h-[2px] w-full bg-[var(--border-line)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header */}
        <div className="px-4 pt-3 pb-2 border-b border-[var(--border-line)] flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)] tabular-nums">
            Step {stepIndex + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label="Exit guided tour"
            title="Close guide (Esc)"
            className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-1.5">
          <h3
            id="admin-tour-step-title"
            className="font-serif text-lg font-medium text-[var(--text-primary)] leading-snug"
          >
            {activeStep.title}
          </h3>
          <p
            id="admin-tour-step-desc"
            className="text-xs leading-relaxed text-[var(--text-secondary)]"
          >
            {activeStep.description}
          </p>
        </div>

        {/* Footer controls */}
        <div className="px-4 py-2.5 border-t border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              className="min-h-[32px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose(true);
                } else {
                  setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
                }
              }}
              className="min-h-[32px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1 text-xs font-medium border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isLast ? 'Finish' : 'Next'}
              {!isLast && <ArrowRight className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
