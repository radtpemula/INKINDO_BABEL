"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FolderTree,
  Plus,
  Trash2,
} from "lucide-react";
import type { NavigationItemData } from "@/lib/admin/navigation-types";
import { NAV_ICON_COMPONENTS } from "./NavigationIconPicker";
import { NavigationDestinationBadge } from "./NavigationDestinationBadge";
import { NavigationContextualActions } from "./NavigationContextualActions";
import { NavigationSubmenuItem } from "./NavigationSubmenuItem";

interface NavigationTreeItemProps {
  readonly item: NavigationItemData;
  readonly index: number;
  readonly total: number;
  readonly onMoveOrder: (
    index: number,
    direction: "up" | "down",
    list: readonly NavigationItemData[]
  ) => void;
  readonly onToggleActive: (item: NavigationItemData) => void;
  readonly onOpenEdit: (item: NavigationItemData) => void;
  readonly onOpenCreateChild: (parent: NavigationItemData) => void;
  readonly onDeleteClick: (item: NavigationItemData) => void;
  readonly parentList: readonly NavigationItemData[];
}

export const NavigationTreeItem: React.FC<NavigationTreeItemProps> = ({
  item,
  index,
  total,
  onMoveOrder,
  onToggleActive,
  onOpenEdit,
  onOpenCreateChild,
  onDeleteClick,
  parentList,
}) => {
  const isExternal = item.target === "_blank" || item.path.startsWith("http");
  const Level1Icon = item.iconName ? NAV_ICON_COMPONENTS[item.iconName] ?? FolderTree : FolderTree;

  return (
    <div className="rounded-xl bg-[#1E293B] border border-slate-800 shadow-sm overflow-hidden">
      <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/40">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-slate-800 text-amber-400 shrink-0">
            <Level1Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-white text-sm truncate">{item.title}</span>
              <NavigationDestinationBadge item={item} />
              {isExternal && <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              {!item.isActive && (
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  Nonaktif
                </span>
              )}
            </div>
            <div className="text-xs font-mono text-slate-400 truncate">{item.path}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center flex-wrap">
          <NavigationContextualActions item={item} />
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveOrder(index, "up", parentList)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            title="Pindah Naik"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMoveOrder(index, "down", parentList)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            title="Pindah Turun"
          >
            <ArrowDown className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateChild(item)}
            title="Tambah Submenu (Tingkat 2)"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span className="hidden sm:inline">Submenu</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleActive(item)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title={item.isActive ? "Sembunyikan Menu" : "Tampilkan Menu"}
          >
            {item.isActive ? (
              <Eye className="w-4 h-4 text-emerald-400" />
            ) : (
              <EyeOff className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenEdit(item)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Ubah Menu"
          >
            <Edit2 className="w-4 h-4 text-blue-400" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteClick(item)}
            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
            title="Hapus Menu"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>

      {item.children && item.children.length > 0 && (
        <div className="p-3 pl-6 sm:pl-10 space-y-2 bg-[#0F172A]/50 border-t border-slate-800/80">
          {item.children.map((sub, sIdx) => (
            <NavigationSubmenuItem
              key={sub.id}
              sub={sub}
              sIdx={sIdx}
              totalSubs={item.children.length}
              siblings={item.children}
              onMoveOrder={onMoveOrder}
              onToggleActive={onToggleActive}
              onOpenEdit={onOpenEdit}
              onOpenCreateChild={onOpenCreateChild}
              onDeleteClick={onDeleteClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};
