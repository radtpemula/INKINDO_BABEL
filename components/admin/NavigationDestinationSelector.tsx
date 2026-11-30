"use client";

import React from "react";
import { FilePlus, Link2, ChevronDown, Globe } from "lucide-react";
import type { NavigationDestinationType } from "@/lib/admin/navigation-types";

interface NavigationDestinationSelectorProps {
  readonly destinationType: NavigationDestinationType;
  readonly onChangeDestinationType: (type: NavigationDestinationType) => void;
  readonly isSubmenu?: boolean;
  readonly targetLevel?: 1 | 2 | 3;
  readonly disabled?: boolean;
}

export function NavigationDestinationSelector({
  destinationType,
  onChangeDestinationType,
  isSubmenu,
  targetLevel,
  disabled = false,
}: NavigationDestinationSelectorProps): React.JSX.Element {
  const level: 1 | 2 | 3 = targetLevel ?? (isSubmenu ? 2 : 1);
  const isDropdownDisabled = level === 3;

  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
        Pilihan Tujuan / Aksi Menu <span className="text-amber-400">*</span>
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChangeDestinationType("NEW_PAGE")}
          className={`flex items-start gap-3 p-3 rounded-lg border text-left transition ${
            destinationType === "NEW_PAGE"
              ? "bg-amber-500/10 border-amber-500 text-white shadow-sm"
              : "bg-slate-900/60 border-slate-700/70 text-slate-300 hover:bg-slate-900 hover:border-slate-600"
          }`}
        >
          <FilePlus
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              destinationType === "NEW_PAGE" ? "text-amber-400" : "text-slate-400"
            }`}
          />
          <div>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              <span>Buat Halaman Baru</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-normal">
                {level === 2 ? "Halaman + Dropdown" : "Rekomendasi"}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {level === 2
                ? "Submenu memiliki halaman sendiri dan dapat memiliki sub-submenu."
                : "Otomatis buat URL & halaman draf dengan template pilihan."}
            </div>
          </div>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onChangeDestinationType("EXISTING_PAGE")}
          className={`flex items-start gap-3 p-3 rounded-lg border text-left transition ${
            destinationType === "EXISTING_PAGE"
              ? "bg-amber-500/10 border-amber-500 text-white shadow-sm"
              : "bg-slate-900/60 border-slate-700/70 text-slate-300 hover:bg-slate-900 hover:border-slate-600"
          }`}
        >
          <Link2
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              destinationType === "EXISTING_PAGE" ? "text-amber-400" : "text-slate-400"
            }`}
          />
          <div>
            <div className="text-sm font-semibold">Hubungkan Halaman Ada</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {level === 2
                ? "Pilih halaman yang ada (Halaman + Dropdown)."
                : "Pilih dari daftar halaman dinamis yang telah dibuat."}
            </div>
          </div>
        </button>

        <button
          type="button"
          disabled={disabled || isDropdownDisabled}
          onClick={() => onChangeDestinationType("DROPDOWN_ONLY")}
          className={`flex items-start gap-3 p-3 rounded-lg border text-left transition ${
            isDropdownDisabled
              ? "opacity-40 cursor-not-allowed bg-slate-900/40 border-slate-800 text-slate-500"
              : destinationType === "DROPDOWN_ONLY"
              ? "bg-amber-500/10 border-amber-500 text-white shadow-sm"
              : "bg-slate-900/60 border-slate-700/70 text-slate-300 hover:bg-slate-900 hover:border-slate-600"
          }`}
        >
          <ChevronDown
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              destinationType === "DROPDOWN_ONLY" ? "text-amber-400" : "text-slate-400"
            }`}
          />
          <div>
            <div className="text-sm font-semibold">
              {level === 2 ? "Dropdown Saja" : "Menu Dropdown Saja"}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {level === 3
                ? "Sub-submenu (Tingkat 3) tidak dapat dijadikan dropdown."
                : level === 2
                ? "Wadah sub-submenu (path '#') tanpa membuka halaman."
                : "Khusus menu utama yang hanya membuka dropdown submenu."}
            </div>
          </div>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onChangeDestinationType("CUSTOM_URL")}
          className={`flex items-start gap-3 p-3 rounded-lg border text-left transition ${
            destinationType === "CUSTOM_URL"
              ? "bg-amber-500/10 border-amber-500 text-white shadow-sm"
              : "bg-slate-900/60 border-slate-700/70 text-slate-300 hover:bg-slate-900 hover:border-slate-600"
          }`}
        >
          <Globe
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              destinationType === "CUSTOM_URL" ? "text-amber-400" : "text-slate-400"
            }`}
          />
          <div>
            <div className="text-sm font-semibold">Tautan Kustom / Luar</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Masukkan URL internal atau eksternal secara manual.
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
