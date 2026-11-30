import React, { useState, useRef, useEffect, useCallback, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "@tiptap/react";
import { Table2, Plus, Minus, Trash2, Merge, Split } from "lucide-react";
import { type PopoverPosition, computePopoverPosition } from "./color-picker-position";

interface TablePopoverProps {
  readonly editor: Editor | null;
  readonly disabled: boolean;
}

const emptySubscribe = () => () => {};
const TABLE_POPOVER_WIDTH = 288;
const TABLE_POPOVER_HEIGHT = 270;

export const TablePopover: React.FC<TablePopoverProps> = ({ editor, disabled }) => {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [isOpen, setIsOpen] = useState(false);
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [withHeaderRow, setWithHeaderRow] = useState(true);
  const [popoverPos, setPopoverPos] = useState<PopoverPosition>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const isInTable = Boolean(editor?.isActive("table"));

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const w = popoverRef.current?.offsetWidth || TABLE_POPOVER_WIDTH;
    const h = popoverRef.current?.offsetHeight || TABLE_POPOVER_HEIGHT;
    setPopoverPos(
      computePopoverPosition(trigger.getBoundingClientRect(), w, h, window.innerWidth, window.innerHeight)
    );
  }, []);

  const handleToggle = useCallback(() => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    updatePosition();
    setIsOpen(true);
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const rafId = requestAnimationFrame(() => {
      updatePosition();
      popoverRef.current?.focus({ preventScroll: true });
    });

    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleDocClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handleDocClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, updatePosition]);

  const runTableCmd = (fn: () => void, closeAfter = false) => {
    fn();
    if (closeAfter) setIsOpen(false);
  };

  const canMerge = Boolean(editor?.can().mergeCells());
  const canSplit = Boolean(editor?.can().splitCell());

  const popoverContent = isOpen ? (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={isInTable ? "Kelola Tabel" : "Sisipkan Tabel"}
      tabIndex={-1}
      style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
      className="fixed z-[70] w-72 max-w-[calc(100vw-1rem)] p-3.5 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl text-slate-100 focus:outline-hidden"
    >
      {!isInTable ? (
        <div className="space-y-3">
          <div className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">Sisipkan Tabel</div>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              [2, 2],
              [3, 3],
              [4, 3],
              [4, 4],
            ] as const).map(([r, c]) => (
              <button
                key={`${r}x${c}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runTableCmd(() => editor?.chain().focus().insertTable({ rows: r, cols: c, withHeaderRow }).run(), true)}
                className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {r}×{c}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1.5">
              <span className="text-slate-300">Baris</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setRows((v) => Math.max(1, v - 1))}
                  aria-label="Kurangi baris"
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-300"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-5 text-center font-semibold">{rows}</span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setRows((v) => Math.min(10, v + 1))}
                  aria-label="Tambah baris"
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-300"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1.5">
              <span className="text-slate-300">Kolom</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setCols((v) => Math.max(1, v - 1))}
                  aria-label="Kurangi kolom"
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-300"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-5 text-center font-semibold">{cols}</span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setCols((v) => Math.min(8, v + 1))}
                  aria-label="Tambah kolom"
                  className="p-0.5 rounded hover:bg-slate-700 text-slate-300"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={withHeaderRow}
              onChange={(e) => setWithHeaderRow(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-800 accent-[#D97706]"
            />
            <span>Sertakan baris header</span>
          </label>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runTableCmd(() => editor?.chain().focus().insertTable({ rows, cols, withHeaderRow }).run(), true)}
            className="w-full py-2 px-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Sisipkan Tabel ({rows}×{cols})
          </button>
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          <div className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">Kelola Tabel</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().addRowBefore().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">+ Baris Atas</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().addRowAfter().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">+ Baris Bawah</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().addColumnBefore().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">+ Kolom Kiri</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().addColumnAfter().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">+ Kolom Kanan</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().deleteRow().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950/60 border border-slate-700 text-red-300 text-left">Hapus Baris</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().deleteColumn().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950/60 border border-slate-700 text-red-300 text-left">Hapus Kolom</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().toggleHeaderRow().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">Header Baris</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().toggleHeaderColumn().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left">Header Kolom</button>
            <button type="button" disabled={!canMerge} onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().mergeCells().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none"><Merge className="w-3.5 h-3.5 shrink-0" />Gabung Sel</button>
            <button type="button" disabled={!canSplit} onMouseDown={(e) => e.preventDefault()} onClick={() => runTableCmd(() => editor?.chain().focus().splitCell().run())} className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none"><Split className="w-3.5 h-3.5 shrink-0" />Pisah Sel</button>
          </div>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runTableCmd(() => editor?.chain().focus().deleteTable().run(), true)}
            className="w-full py-2 px-3 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-800/70 text-red-200 font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Hapus Tabel</span>
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="relative flex items-center">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleToggle}
        className={`p-1.5 rounded-md text-xs font-medium flex items-center justify-center border transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-35 disabled:cursor-not-allowed ${
          isInTable || isOpen
            ? "bg-amber-100 text-[#D97706] border-amber-300 font-semibold"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border-transparent"
        }`}
        title={isInTable ? "Kelola Tabel" : "Sisipkan Tabel"}
        aria-label={isInTable ? "Kelola Tabel" : "Sisipkan Tabel"}
        aria-expanded={isOpen}
      >
        <Table2 className="w-4 h-4" />
      </button>
      {isClient && popoverContent ? createPortal(popoverContent, document.body) : null}
    </div>
  );
};
