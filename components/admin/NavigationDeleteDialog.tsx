"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { NavigationItemData } from "@/lib/admin/navigation-types";

interface NavigationDeleteDialogProps {
  readonly target: NavigationItemData | null;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: (deletePage: boolean) => void;
}

interface NavigationDeleteDialogContentProps {
  readonly target: NavigationItemData;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: (deletePage: boolean) => void;
}

function countDescendants(item: NavigationItemData): { submenus: number; subSubmenus: number; total: number } {
  let submenus = 0;
  let subSubmenus = 0;
  for (const child of item.children || []) {
    submenus++;
    if (child.children) {
      subSubmenus += child.children.length;
    }
  }
  return { submenus, subSubmenus, total: submenus + subSubmenus };
}

const NavigationDeleteDialogContent: React.FC<NavigationDeleteDialogContentProps> = ({
  target,
  isDeleting,
  onCancel,
  onConfirm,
}) => {
  const [deletePage, setDeletePage] = useState(false);
  const descendantCounts = countDescendants(target);
  const isDynamicPage = target.destinationKind === "DYNAMIC_PAGE" && Boolean(target.pageInfo);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-modal-backdrop">
      <div className="w-full max-w-md p-6 rounded-xl bg-[#1E293B] border border-slate-700 shadow-2xl animate-modal-panel">
        <div className="flex items-center gap-3 text-red-400 mb-3">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <h3 className="text-base font-bold text-white">Konfirmasi Hapus Menu</h3>
        </div>
        <p className="text-sm text-slate-300">
          Apakah Anda yakin ingin menghapus menu <strong className="text-white font-semibold">&ldquo;{target.title}&rdquo;</strong>?
        </p>

        {isDynamicPage && target.pageInfo && (
          <div className="mt-4 p-3 rounded-lg bg-slate-800/80 border border-slate-700 space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">Pilihan Halaman Terkait:</div>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-300">
              <input
                type="radio"
                name="deleteOption"
                checked={!deletePage}
                onChange={() => setDeletePage(false)}
                className="mt-0.5 text-amber-500 focus:ring-amber-500"
              />
              <div>
                <span className="font-medium text-white">Hapus Menu Saja (Disarankan)</span>
                <p className="text-[11px] text-slate-400">
                  Halaman &ldquo;{target.pageInfo.title}&rdquo; tetap ada di Halaman Website.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-300">
              <input
                type="radio"
                name="deleteOption"
                checked={deletePage}
                onChange={() => setDeletePage(true)}
                className="mt-0.5 text-red-500 focus:ring-red-500"
              />
              <div>
                <span className="font-medium text-red-400">Hapus Menu &amp; Halaman Website Sekaligus</span>
                <p className="text-[11px] text-slate-400">
                  Halaman &ldquo;{target.pageInfo.title}&rdquo; (/{target.pageInfo.slug}) juga akan dihapus permanen.
                </p>
              </div>
            </label>
          </div>
        )}

        {descendantCounts.total > 0 && (
          <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300 space-y-1">
            <div className="font-semibold text-red-200">
              Perhatian: Menu ini memiliki {descendantCounts.total} sub-elemen (
              {descendantCounts.submenus} submenu
              {descendantCounts.subSubmenus > 0 ? ` dan ${descendantCounts.subSubmenus} sub-submenu` : ""}).
            </div>
            <p className="text-[11px] text-red-300/80">
              Seluruh sub-elemen di bawahnya akan otomatis dihapus dari struktur navigasi. Halaman Website yang terhubung ke sub-elemen tersebut TIDAK akan terhapus.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => onConfirm(deletePage)}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500 transition flex items-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Hapus Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const NavigationDeleteDialog: React.FC<NavigationDeleteDialogProps> = ({
  target,
  isDeleting,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;

  return (
    <NavigationDeleteDialogContent
      key={target.id}
      target={target}
      isDeleting={isDeleting}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
};
