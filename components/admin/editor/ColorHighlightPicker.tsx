import React, { useState, useRef, useEffect, useCallback, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Palette, Highlighter, RotateCcw } from "lucide-react";
import { EDITOR_TEXT_COLORS, EDITOR_HIGHLIGHT_COLORS } from "./editor-constants";
import {
  type ColorPanelKind,
  type PopoverPosition,
  PANEL_ESTIMATED_WIDTH,
  PANEL_ESTIMATED_HEIGHT,
  computePopoverPosition,
} from "./color-picker-position";

interface ColorHighlightPickerProps {
  readonly activeTextColor?: string | null;
  readonly activeHighlightColor?: string | null;
  readonly disabled?: boolean;
  readonly onSetTextColor: (hex: string) => void;
  readonly onResetTextColor: () => void;
  readonly onSetHighlightColor: (hex: string) => void;
  readonly onResetHighlightColor: () => void;
}

const emptySubscribe = () => () => {};

export const ColorHighlightPicker: React.FC<ColorHighlightPickerProps> = ({
  activeTextColor,
  activeHighlightColor,
  disabled = false,
  onSetTextColor,
  onResetTextColor,
  onSetHighlightColor,
  onResetHighlightColor,
}) => {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [openPanel, setOpenPanel] = useState<ColorPanelKind | null>(null);
  const [popoverPos, setPopoverPos] = useState<PopoverPosition>({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const textBtnRef = useRef<HTMLButtonElement>(null);
  const highlightBtnRef = useRef<HTMLButtonElement>(null);

  const getActiveTrigger = useCallback(
    (kind: ColorPanelKind) => (kind === "text" ? textBtnRef.current : highlightBtnRef.current),
    []
  );

  const updatePopoverPosition = useCallback(
    (kind: ColorPanelKind) => {
      const trigger = getActiveTrigger(kind);
      if (!trigger) return;
      const w = popoverRef.current?.offsetWidth || PANEL_ESTIMATED_WIDTH[kind];
      const h = popoverRef.current?.offsetHeight || PANEL_ESTIMATED_HEIGHT[kind];
      setPopoverPos(
        computePopoverPosition(trigger.getBoundingClientRect(), w, h, window.innerWidth, window.innerHeight)
      );
    },
    [getActiveTrigger]
  );

  const togglePanel = useCallback(
    (kind: ColorPanelKind) => {
      if (openPanel === kind) {
        setOpenPanel(null);
        return;
      }
      updatePopoverPosition(kind);
      setOpenPanel(kind);
    },
    [openPanel, updatePopoverPosition]
  );

  useEffect(() => {
    if (!openPanel) return;

    const rafId = requestAnimationFrame(() => {
      updatePopoverPosition(openPanel);
      popoverRef.current?.focus({ preventScroll: true });
    });

    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target) ?? false;
      const inPopover = popoverRef.current?.contains(target) ?? false;
      if (!inContainer && !inPopover) {
        setOpenPanel(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        const trigger = getActiveTrigger(openPanel);
        setOpenPanel(null);
        trigger?.focus();
      }
    };

    const handleReposition = () => updatePopoverPosition(openPanel);

    document.addEventListener("mousedown", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handleDocumentClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [openPanel, getActiveTrigger, updatePopoverPosition]);

  const activePopoverContent =
    openPanel === "text" ? (
      <div
        ref={popoverRef}
        role="dialog"
        aria-label="Palet Warna Teks"
        tabIndex={-1}
        style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
        className="fixed z-[70] w-56 max-w-[calc(100vw-1rem)] p-3 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl focus:outline-hidden"
      >
        <div className="text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wider">Warna Teks</div>
        <div className="grid grid-cols-5 gap-1.5 mb-2.5">
          {EDITOR_TEXT_COLORS.map((c) => {
            const isSelected = activeTextColor?.toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onSetTextColor(c.hex); setOpenPanel(null); }}
                aria-label={c.label}
                aria-pressed={isSelected}
                style={{ backgroundColor: c.hex }}
                title={c.label}
                className={`w-7 h-7 rounded-md border transition flex items-center justify-center focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSelected ? "border-amber-400 ring-2 ring-amber-400/40 scale-105" : "border-slate-700 hover:scale-105"
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { onResetTextColor(); setOpenPanel(null); }}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 rounded-lg transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Reset ke Warna Default</span>
        </button>
      </div>
    ) : openPanel === "highlight" ? (
      <div
        ref={popoverRef}
        role="dialog"
        aria-label="Palet Warna Stabilo"
        tabIndex={-1}
        style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
        className="fixed z-[70] w-[308px] sm:w-[324px] max-w-[calc(100vw-1rem)] p-3.5 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl focus:outline-hidden"
      >
        <div className="text-[11px] font-semibold text-slate-200 mb-2.5 uppercase tracking-wider">Stabilo (Highlight)</div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          {EDITOR_HIGHLIGHT_COLORS.map((c) => {
            const isSelected = activeHighlightColor?.toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onSetHighlightColor(c.hex); setOpenPanel(null); }}
                aria-label={c.label}
                aria-pressed={isSelected}
                style={{ backgroundColor: c.hex }}
                title={c.label}
                className={`flex items-center justify-start gap-2 px-2.5 py-2 rounded-lg border text-xs text-slate-900 font-semibold transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSelected ? "border-amber-400 ring-2 ring-amber-400/50 shadow-sm" : "border-slate-700/80 hover:brightness-95"
                }`}
              >
                <span className="w-3 h-3 rounded-full border border-slate-900/35 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{c.label.replace(" Stabilo", "")}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { onResetHighlightColor(); setOpenPanel(null); }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-600/80 rounded-lg transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Hapus Stabilo</span>
        </button>
      </div>
    ) : null;

  return (
    <div ref={containerRef} className="relative flex items-center gap-0.5">
      <button
        ref={textBtnRef}
        type="button"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => togglePanel("text")}
        className={`flex flex-col items-center justify-center p-1.5 rounded-md border transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-40 disabled:pointer-events-none ${
          openPanel === "text"
            ? "bg-amber-100 text-[#D97706] border-amber-300"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border-transparent"
        }`}
        title="Warna Teks"
        aria-label="Pilih Warna Teks"
        aria-expanded={openPanel === "text"}
      >
        <Palette className="w-4 h-4" />
        <span
          className="w-3.5 h-1 rounded-xs mt-0.5"
          style={{ backgroundColor: activeTextColor || "#1E293B" }}
        />
      </button>

      <button
        ref={highlightBtnRef}
        type="button"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => togglePanel("highlight")}
        className={`flex flex-col items-center justify-center p-1.5 rounded-md border transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-40 disabled:pointer-events-none ${
          openPanel === "highlight"
            ? "bg-amber-100 text-[#D97706] border-amber-300"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border-transparent"
        }`}
        title="Warna Stabilo (Highlight)"
        aria-label="Pilih Warna Stabilo (Highlight)"
        aria-expanded={openPanel === "highlight"}
      >
        <Highlighter className="w-4 h-4" />
        <span
          className="w-3.5 h-1 rounded-xs mt-0.5 border border-slate-400"
          style={{ backgroundColor: activeHighlightColor || "transparent" }}
        />
      </button>

      {isClient && activePopoverContent ? createPortal(activePopoverContent, document.body) : null}
    </div>
  );
};
