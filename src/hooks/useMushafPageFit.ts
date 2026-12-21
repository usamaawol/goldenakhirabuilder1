import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

export type MushafFontSizePreset = "sm" | "md" | "lg" | "xl";

const MOBILE_MAX_PX: Record<MushafFontSizePreset, number> = {
  sm: 19,
  md: 22,
  lg: 25,
  xl: 28,
};

const DESKTOP_MAX_PX: Record<MushafFontSizePreset, number> = {
  sm: 22,
  md: 26,
  lg: 30,
  xl: 34,
};

const MIN_READABLE_PX = 12;

export function computeLineHeightForFontSize(fontSizePx: number, maxPx: number): number {
  if (maxPx <= MIN_READABLE_PX) return 1.72;
  const ratio = Math.max(0, Math.min(1, (fontSizePx - MIN_READABLE_PX) / (maxPx - MIN_READABLE_PX)));
  // Tuned for Scheherazade New: generous diacritic clearance without excessive line gaps
  return Number((1.54 + ratio * 0.36).toFixed(2));
}

export interface MushafPageFitResult {
  fontSizePx: number;
  lineHeight: number;
  needsFallbackScroll: boolean;
}

/**
 * Dynamically fits a single Mushaf page into the available reading viewport
 * without vertical scrolling, using binary search down from the user's
 * preferred font size to a readable minimum.
 */
export function useMushafPageFit(
  viewportRef: RefObject<HTMLDivElement | null>,
  contentRef: RefObject<HTMLDivElement | null>,
  preset: MushafFontSizePreset,
  deps: readonly unknown[],
): MushafPageFitResult {
  const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
  const defaultMax = isDesktop ? DESKTOP_MAX_PX[preset] : MOBILE_MAX_PX[preset];

  const [fit, setFit] = useState<MushafPageFitResult>(() => ({
    fontSizePx: defaultMax,
    lineHeight: computeLineHeightForFontSize(defaultMax, defaultMax),
    needsFallbackScroll: false,
  }));

  const isMeasuringRef = useRef(false);
  const lastViewportSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  const commitFit = useCallback((next: MushafPageFitResult) => {
    setFit((prev) =>
      prev.fontSizePx === next.fontSizePx &&
      prev.lineHeight === next.lineHeight &&
      prev.needsFallbackScroll === next.needsFallbackScroll
        ? prev
        : next,
    );
  }, []);

  const measureAndFit = useCallback(() => {
    if (isMeasuringRef.current) return;
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const vpStyle = typeof getComputedStyle === "function" ? getComputedStyle(viewport) : null;
    const padY = vpStyle
      ? (parseFloat(vpStyle.paddingTop) || 0) + (parseFloat(vpStyle.paddingBottom) || 0)
      : 0;
    const availableHeight = Math.max(0, viewport.clientHeight - padY - 6);
    // Ignore transient tiny viewport heights during TWA cold-start transitions
    if (availableHeight < 200) return;

    isMeasuringRef.current = true;
    try {
      lastViewportSizeRef.current = { w: viewport.clientWidth, h: viewport.clientHeight };
      const vw = typeof window !== "undefined" ? window.innerWidth : 390;
      const maxPx = vw >= 640 ? DESKTOP_MAX_PX[preset] : MOBILE_MAX_PX[preset];

      const applyCandidate = (px: number) => {
        const lh = computeLineHeightForFontSize(px, maxPx);
        const textEls = content.querySelectorAll<HTMLElement>(".quran-page-text");
        textEls.forEach((el) => {
          el.style.fontSize = `${px}px`;
          el.style.lineHeight = String(lh);
        });
        const headerEls = content.querySelectorAll<HTMLElement>(".mushaf-surah-header p");
        headerEls.forEach((el) => {
          el.style.fontSize = `${Math.max(13, Math.round(px * 0.92))}px`;
        });
        const bismillahEls = content.querySelectorAll<HTMLElement>(".mushaf-bismillah");
        bismillahEls.forEach((el) => {
          el.style.fontSize = `${Math.max(12, Math.round(px * 0.9))}px`;
        });
        return lh;
      };

      // Fast path: check if max preferred size already fits
      let chosenLh = applyCandidate(maxPx);
      if (content.scrollHeight <= availableHeight + 1) {
        commitFit({ fontSizePx: maxPx, lineHeight: chosenLh, needsFallbackScroll: false });
        return;
      }

      // Binary search between MIN_READABLE_PX and maxPx (0.5px precision)
      let low = MIN_READABLE_PX;
      let high = maxPx;
      let bestPx = MIN_READABLE_PX;
      let bestLh = computeLineHeightForFontSize(MIN_READABLE_PX, maxPx);
      let fitsAtMin = false;

      for (let iter = 0; iter < 9; iter++) {
        const mid = Math.round(((low + high) / 2) * 2) / 2;
        const lh = applyCandidate(mid);
        if (content.scrollHeight <= availableHeight + 1) {
          fitsAtMin = true;
          bestPx = mid;
          bestLh = lh;
          low = mid + 0.5;
        } else {
          high = mid - 0.5;
        }
        if (low > high) break;
      }

      if (!fitsAtMin) {
        chosenLh = applyCandidate(MIN_READABLE_PX);
        const stillOverflows = content.scrollHeight > availableHeight + 2;
        commitFit({
          fontSizePx: MIN_READABLE_PX,
          lineHeight: chosenLh,
          needsFallbackScroll: stillOverflows,
        });
        return;
      }

      applyCandidate(bestPx);
      commitFit({
        fontSizePx: bestPx,
        lineHeight: bestLh,
        needsFallbackScroll: false,
      });
    } finally {
      isMeasuringRef.current = false;
    }
  }, [viewportRef, contentRef, preset, commitFit]);

  useLayoutEffect(() => {
    measureAndFit();
    const rafId = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame(() => measureAndFit())
      : 0;
    const timerId = window.setTimeout(() => measureAndFit(), 120);
    let cancelled = false;
    let fontPollTimer = 0;
    let fontPollAttempts = 0;

    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (fonts?.ready) {
      void fonts.ready.then(() => {
        if (!cancelled) measureAndFit();
      });
    }

    const waitForQuranFont = () => {
      if (cancelled || !fonts?.check) return;
      if (fonts.check('16px "Scheherazade New"')) {
        measureAndFit();
        return;
      }
      if (fontPollAttempts < 20) {
        fontPollAttempts += 1;
        fontPollTimer = window.setTimeout(waitForQuranFont, 150);
      }
    };
    if (fonts?.check && !fonts.check('16px "Scheherazade New"')) {
      fontPollTimer = window.setTimeout(waitForQuranFont, 150);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      window.clearTimeout(fontPollTimer);
      if (rafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measureAndFit, ...deps]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleResize = () => {
      const w = viewport.clientWidth;
      const h = viewport.clientHeight;
      if (w !== lastViewportSizeRef.current.w || h !== lastViewportSizeRef.current.h) {
        measureAndFit();
      }
    };
    window.addEventListener("resize", handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      // Only observe the outer viewport container, never `content`, so font-size
      // adjustments cannot trigger a ResizeObserver feedback loop.
      observer = new ResizeObserver(handleResize);
      observer.observe(viewport);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportRef, measureAndFit, ...deps]);

  return fit;
}
