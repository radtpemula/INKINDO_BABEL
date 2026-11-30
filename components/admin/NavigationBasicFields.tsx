"use client";

import React from "react";
import type { NavigationParentOption } from "./navigation-modal-helper";

export interface NavigationBasicFieldsProps {
  readonly isEditMode: boolean;
  readonly parentId: string;
  readonly onChangeParentId: (id: string) => void;
  readonly parentOptions: readonly NavigationParentOption[];
  readonly disabledHierarchy: boolean;
  readonly title: string;
  readonly onChangeTitle: (title: string) => void;
  readonly path: string;
  readonly onChangePath: (path: string) => void;
  readonly targetLevel?: 1 | 2 | 3;
  readonly disabled?: boolean;
}

export function NavigationBasicFields({
  isEditMode,
  parentId,
  onChangeParentId,
  parentOptions,
  disabledHierarchy,
  title,
  onChangeTitle,
  path,
  onChangePath,
  targetLevel,
  disabled,
}: NavigationBasicFieldsProps): React.JSX.Element {
  return (
    <>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
          Tingkat Hierarki Menu
        </label>
        <select
          value={parentId}
          onChange={(e) => onChangeParentId(e.target.value)}
          disabled={disabled || disabledHierarchy}
          className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500"
        >
          <option value="">Menu Utama (Tingkat 1)</option>
          {parentOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.level === 1 ? `Submenu dari: ${p.label}` : `Sub-submenu dari: ${p.label}`}
            </option>
          ))}
        </select>
        {disabledHierarchy && (
          <p className="text-[11px] text-amber-400 mt-1">
            Menu ini memiliki sub-elemen, sehingga harus tetap berada pada tingkat saat ini.
          </p>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
          Judul Menu <span className="text-amber-400">*</span>
        </label>
        <input
          type="text"
          required
          disabled={disabled}
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Contoh: Sejarah, Sertifikasi Keahlian, dsb."
          className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500 placeholder-slate-500"
        />
      </div>

      {isEditMode && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Jalur / URL Tautan <span className="text-amber-400">*</span>
            </label>
            {targetLevel !== 3 && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangePath(path === "#" ? "" : "#")}
                className="text-[11px] text-amber-400 hover:text-amber-300 underline cursor-pointer disabled:opacity-50"
              >
                {path === "#" ? "Ganti ke URL Halaman" : "Jadikan Dropdown Saja (#)"}
              </button>
            )}
          </div>
          <input
            type="text"
            required
            disabled={disabled}
            value={path}
            onChange={(e) => onChangePath(e.target.value)}
            placeholder="Contoh: /tentang-kami/profil, #, atau https://..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500 font-mono text-xs"
          />
          <p className="text-[11px] text-slate-400">
            {path === "#"
              ? "Menu ini berfungsi sebagai wadah dropdown saja (tidak membuka halaman)."
              : "URL lama tidak diubah otomatis saat judul diedit untuk mencegah broken link."}
          </p>
        </div>
      )}
    </>
  );
}
