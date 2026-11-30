"use client";

import React from "react";
import { FolderTree, DownloadCloud, Plus, Loader2 } from "lucide-react";

interface NavigationEmptyStateProps {
  readonly isImporting: boolean;
  readonly onImport: () => void;
  readonly onCreate: () => void;
}

export const NavigationEmptyState: React.FC<NavigationEmptyStateProps> = ({
  isImporting,
  onImport,
  onCreate,
}) => {
  return (
    <div className="p-10 text-center rounded-2xl bg-[#1E293B] border border-slate-800 space-y-4">
      <FolderTree className="w-12 h-12 text-slate-600 mx-auto" />
      <div className="max-w-md mx-auto space-y-2">
        <h3 className="text-base font-semibold text-white">Database Menu Belum Diinisialisasi</h3>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          Header website saat ini menampilkan navigasi bawaan dari kode sumber. Disarankan mengimpor menu bawaan terlebih dahulu agar 8 menu utama (Beranda, Tentang Kami, Regulasi, dll) masuk ke database sebagai titik awal sebelum menambah atau mengubah menu.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          disabled={isImporting}
          onClick={onImport}
          className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-amber-500 hover:bg-amber-400 shadow-md transition inline-flex items-center gap-2 disabled:opacity-50"
        >
          {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <DownloadCloud className="w-4 h-4" />}
          <span>{isImporting ? "Mengimpor Menu Bawaan..." : "Inisialisasi & Impor Menu Bawaan"}</span>
        </button>
        <button
          type="button"
          onClick={onCreate}
          className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Menu Manual Dari Awal</span>
        </button>
      </div>
    </div>
  );
};
