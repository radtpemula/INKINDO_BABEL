"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react";
import type { NavigationItemData } from "@/lib/admin/navigation-types";
import { NavigationDestinationBadge } from "./NavigationDestinationBadge";
import { NavigationContextualActions } from "./NavigationContextualActions";

export interface NavigationSubmenuItemProps {
  readonly sub: NavigationItemData;
  readonly sIdx: number;
  readonly totalSubs: number;
  readonly siblings: readonly NavigationItemData[];
  readonly onMoveOrder: (
    index: number,
    direction: "up" | "down",
    list: readonly NavigationItemData[]
  ) => void;
  readonly onToggleActive: (item: NavigationItemData) => void;
  readonly onOpenEdit: (item: NavigationItemData) => void;
  readonly onOpenCreateChild: (parent: NavigationItemData) => void;
  readonly onDeleteClick: (item: NavigationItemData) => void;
}

export function NavigationSubmenuItem({
  sub,
  sIdx,
  totalSubs,
  siblings,
  onMoveOrder,
  onToggleActive,
  onOpenEdit,
  onOpenCreateChild,
  onDeleteClick,
}: NavigationSubmenuItemProps): React.JSX.Element {
  const hasGrandchildren = Boolean(sub.children && sub.children.length > 0);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80 gap-3 hover:border-slate-700/80 transition">
        <div className="flex items-center gap-2.5 min-w-0">
          <CornerDownRight className="w-3.5 h-3.5 text-amber-500/70 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-200 truncate flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-white">{sub.title}</span>
              <NavigationDestinationBadge item={sub} />
              {!sub.isActive && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  Nonaktif
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">{sub.path}</div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 flex-wrap">
          <NavigationContextualActions item={sub} isSubmenu />
          <button
            type="button"
            disabled={sIdx === 0}
            onClick={() => onMoveOrder(sIdx, "up", siblings)}
            className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
            title="Pindah Naik"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={sIdx === totalSubs - 1}
            onClick={() => onMoveOrder(sIdx, "down", siblings)}
            className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
            title="Pindah Turun"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateChild(sub)}
            title="Tambah Sub-submenu (Tingkat 3)"
            className="px-2 py-1 rounded text-[11px] font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span className="hidden sm:inline">Sub-submenu</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleActive(sub)}
            className="p-1.5 rounded text-slate-400 hover:text-white cursor-pointer"
            title={sub.isActive ? "Sembunyikan" : "Tampilkan"}
          >
            {sub.isActive ? (
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenEdit(sub)}
            className="p-1.5 rounded text-slate-400 hover:text-white cursor-pointer"
            title="Ubah Submenu"
          >
            <Edit2 className="w-3.5 h-3.5 text-blue-400" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteClick(sub)}
            className="p-1.5 rounded text-slate-400 hover:text-red-400 cursor-pointer"
            title="Hapus Submenu"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
          </button>
        </div>
      </div>

      {hasGrandchildren && sub.children && (
        <div className="pl-6 sm:pl-9 space-y-1.5 border-l-2 border-amber-500/20 ml-3">
          {sub.children.map((child, cIdx) => (
            <div
              key={child.id}
              className="flex items-center justify-between p-2 rounded-lg bg-slate-950/60 border border-slate-800/60 gap-2.5 hover:border-slate-700/60 transition"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400/80 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-300 truncate flex items-center gap-1.5 flex-wrap">
                    <span className="text-white">{child.title}</span>
                    <NavigationDestinationBadge item={child} />
                    {!child.isActive && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 truncate">{child.path}</div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 flex-wrap">
                <NavigationContextualActions item={child} isSubmenu />
                <button
                  type="button"
                  disabled={cIdx === 0}
                  onClick={() => onMoveOrder(cIdx, "up", sub.children!)}
                  className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Pindah Naik"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={cIdx === (sub.children?.length ?? 1) - 1}
                  onClick={() => onMoveOrder(cIdx, "down", sub.children!)}
                  className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Pindah Turun"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleActive(child)}
                  className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                  title={child.isActive ? "Sembunyikan" : "Tampilkan"}
                >
                  {child.isActive ? (
                    <Eye className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEdit(child)}
                  className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                  title="Ubah Sub-submenu"
                >
                  <Edit2 className="w-3 h-3 text-blue-400" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClick(child)}
                  className="p-1 rounded text-slate-400 hover:text-red-400 cursor-pointer"
                  title="Hapus Sub-submenu"
                >
                  <Trash2 className="w-3 h-3 text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
