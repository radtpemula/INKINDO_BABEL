"use client";

import React from "react";
import { AlertTriangle, Loader2, Link2 } from "lucide-react";
import type { DynamicPageItem } from "@/lib/admin/dynamic-page-types";

interface DynamicPageDeleteModalProps {
  readonly target: DynamicPageItem | null;
  readonly isDeleting: boolean;
  readonly referencingMenus?: readonly { id: string; title: string; path: string }[];
  readonly isLoadingReferences?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export const DynamicPageDeleteModal: React.FC<DynamicPageDeleteModalProps> = ({
  target,
  isDeleting,
  referencingMenus = [],
  isLoadingReferences = false,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-modal-backdrop">
      <div className="w-full max-w-md p-6 rounded-xl bg-[#1E293B] border border-slate-700 shadow-2xl animate-modal-panel">
        <div className="flex items-center gap-3 text-red-400 mb-3">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <h3 className="text-base font-bold text-white">Konfirmasi Hapus Halaman</h3>
        </div>
        <p className="text-sm text-slate-300">
          Apakah Anda yakin ingin menghapus halaman <strong className="text-white font-semibold">&ldquo;{target.title}&rdquo;</strong> (/{target.slug})?
        </p>

        {isLoadingReferences ? (
          <div className="mt-3 p-3 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
            <span>Memeriksa keterkaitan menu navigasi...</span>
          </div>
        ) : referencingMenus.length > 0 ? (
          <div className="mt-3 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
            <div className="font-semibold text-amber-300 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Halaman ini masih ditautkan oleh {referencingMenus.length} menu navigasi:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-300 pl-1">
              {referencingMenus.map((m) => (
                <li key={m.id}>
                  <strong className="text-white">{m.title}</strong> <span className="text-slate-400">({m.path})</span>
                </li>
              ))}
            </ul>
            <p className="text-amber-400/90 leading-relaxed pt-1 border-t border-amber-500/20">
              Peringatan: Menghapus halaman ini tidak akan menghapus atau menonaktifkan menu di atas, namun pengunjung yang mengklik menu tersebut akan menemui halaman kosong (404).
            </p>
          </div>
        ) : null}

        <p className="text-xs text-slate-400 mt-3">
          Tindakan ini tidak dapat dibatalkan. Konten halaman akan dihapus dari sistem.
        </p>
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
            disabled={isDeleting || isLoadingReferences}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500 transition flex items-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Hapus Halaman</span>
          </button>
        </div>
      </div>
    </div>
  );
};
