import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { computeLineHeightForFontSize, useMushafPageFit } from "@/hooks/useMushafPageFit";
import { getPageContent, getPageForAyah } from "@/lib/tanzilMushafData";

function PageFitHarness({
  viewportHeight,
  scrollHeightForFont,
  preset = "md",
}: {
  viewportHeight: number;
  scrollHeightForFont: (fontPx: number) => number;
  preset?: "sm" | "md" | "lg" | "xl";
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const attachViewport = (el: HTMLDivElement | null) => {
    viewportRef.current = el;
    if (el) {
      Object.defineProperty(el, "clientHeight", {
        configurable: true,
        get: () => viewportHeight,
      });
    }
  };

  const attachContent = (el: HTMLDivElement | null) => {
    contentRef.current = el;
    if (el) {
      Object.defineProperty(el, "scrollHeight", {
        configurable: true,
        get: () => {
          const textEl = el.querySelector(".quran-page-text") as HTMLElement | null;
          const raw = textEl?.style.fontSize;
          const px = raw ? parseFloat(raw) : 22;
          return scrollHeightForFont(px);
        },
      });
    }
  };

  const fit = useMushafPageFit(viewportRef, contentRef, preset, [viewportHeight, preset]);

  return (
    <div ref={attachViewport}>
      <div ref={attachContent}>
        <div className="quran-page-text" />
        <span data-testid="fit-px">{fit.fontSizePx}</span>
        <span data-testid="fit-lh">{fit.lineHeight}</span>
        <span data-testid="fit-scroll">{String(fit.needsFallbackScroll)}</span>
      </div>
    </div>
  );
}

describe("useMushafPageFit & 604-page boundaries", () => {
  it("keeps preferred font size when page already fits without vertical scrolling", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    render(<PageFitHarness viewportHeight={520} scrollHeightForFont={(px) => px * 15} preset="md" />);

    expect(Number(screen.getByTestId("fit-px").textContent)).toBe(22);
    expect(screen.getByTestId("fit-scroll").textContent).toBe("false");
  });

  it("scales font size down via binary search so dense pages fit within viewport height", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    // At 22px -> 660px (> 480px); at 16px -> 480px (fits!)
    render(<PageFitHarness viewportHeight={480} scrollHeightForFont={(px) => px * 30} preset="md" />);

    const px = Number(screen.getByTestId("fit-px").textContent);
    expect(px).toBeGreaterThanOrEqual(12);
    expect(px).toBeLessThanOrEqual(16);
    expect(screen.getByTestId("fit-scroll").textContent).toBe("false");
  });

  it("clamps at 12px minimum readable size and enables fallback scroll only when still overflowing", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 360 });
    render(<PageFitHarness viewportHeight={240} scrollHeightForFont={(px) => px * 35} preset="lg" />);

    expect(Number(screen.getByTestId("fit-px").textContent)).toBe(12);
    expect(screen.getByTestId("fit-scroll").textContent).toBe("true");
  });

  it("computes valid line-height ratios for Arabic diacritics", () => {
    expect(computeLineHeightForFontSize(12, 22)).toBe(1.54);
    expect(computeLineHeightForFontSize(22, 22)).toBe(1.9);
  });

  it("preserves authentic 604-page Madinah Mushaf boundaries", () => {
    const quranData = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "public/quran-text.json"), "utf-8"),
    ) as { id: number; name: string; transliteration: string; verses: { id: number; text: string }[] }[];

    expect(getPageForAyah(114, 6)).toBe(604);
    const p1 = getPageContent(1, quranData);
    expect(p1[0]).toMatchObject({ surahId: 1, ayah: 1 });
    expect(p1[p1.length - 1]).toMatchObject({ surahId: 1, ayah: 7 });

    const p2 = getPageContent(2, quranData);
    expect(p2[0]).toMatchObject({ surahId: 2, ayah: 1 });
    expect(p2[p2.length - 1]).toMatchObject({ surahId: 2, ayah: 5 });

    const p604 = getPageContent(604, quranData);
    expect(p604[0]).toMatchObject({ surahId: 112, ayah: 1 });
    expect(p604[p604.length - 1]).toMatchObject({ surahId: 114, ayah: 6 });
  });

  it("attaches ResizeObserver only to the outer viewport to prevent feedback loops", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      vi.fn(() => ({ observe, unobserve: vi.fn(), disconnect })),
    );

    render(<PageFitHarness viewportHeight={500} scrollHeightForFont={() => 300} />);
    expect(observe).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });
});
