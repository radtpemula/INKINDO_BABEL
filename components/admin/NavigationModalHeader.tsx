"use client";

import React from "react";
import { X } from "lucide-react";

export interface NavigationModalHeaderProps {
  readonly isEditMode: boolean;
  readonly isSubmitting: boolean;
  readonly onClose: () => void;
}

export function NavigationModalHeader({
  isEditMode,
  isSubmitting,
  onClose,
}: NavigationModalHeaderProps): React.JSX.Element {
  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700 bg-slate-900/50">
      <div>
        <h2 className="text-lg font-bold text-white">
          {isEditMode ? "Ubah Menu Navigasi" : "Tambah Menu & Halaman Baru"}
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          {isEditMode
            ? "Ubah data menu navigasi. URL lama tetap aman dan tidak berubah otomatis."
            : "Cukup isi judul menu. URL internal & halaman draf otomatis dibuatkan."}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={isSubmitting}
        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer disabled:cursor-not-allowed"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );
}
