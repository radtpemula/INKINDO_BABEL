"use client";

import React from "react";
import { Sparkles, Loader2, AlertCircle } from "lucide-react";
import type { NavigationDestinationType } from "@/lib/admin/navigation-types";
import { DYNAMIC_PAGE_TEMPLATES, type PageTemplate } from "@/lib/admin/dynamic-page-types";
import { NavigationDestinationSelector } from "./NavigationDestinationSelector";

export interface ExistingPageOption {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: PageTemplate;
}

export interface NavigationDestinationFieldsProps {
  readonly destinationType: NavigationDestinationType;
  readonly onChangeDestinationType: (type: NavigationDestinationType) => void;
  readonly pageTemplate: PageTemplate;
  readonly onChangePageTemplate: (tpl: PageTemplate) => void;
  readonly existingPageSlug: string;
  readonly onChangeExistingPageSlug: (slug: string) => void;
  readonly existingPages: readonly ExistingPageOption[];
  readonly isLoadingPages: boolean;
  readonly customUrl: string;
  readonly onChangeCustomUrl: (url: string) => void;
  readonly previewPath: string;
  readonly isSubmenu?: boolean;
  readonly targetLevel?: 1 | 2 | 3;
  readonly disabled?: boolean;
}

export function NavigationDestinationFields({
  destinationType,
  onChangeDestinationType,
  pageTemplate,
  onChangePageTemplate,
  existingPageSlug,
  onChangeExistingPageSlug,
  existingPages,
  isLoadingPages,
  customUrl,
  onChangeCustomUrl,
  previewPath,
  isSubmenu,
  targetLevel,
  disabled = false,
}: NavigationDestinationFieldsProps): React.JSX.Element {
  const normalizedPreview = previewPath.replace(/^\/+|\/+$/g, "").toLowerCase();
  const matchedExistingPage = normalizedPreview
    ? existingPages.find((p) => p.slug.trim().toLowerCase() === normalizedPreview)
    : undefined;
  const level: 1 | 2 | 3 = targetLevel ?? (isSubmenu ? 2 : 1);

  return (
    <div className="space-y-4">
      <NavigationDestinationSelector
        destinationType={destinationType}
        onChangeDestinationType={onChangeDestinationType}
        isSubmenu={isSubmenu}
        targetLevel={level}
        disabled={disabled}
      />

      {destinationType === "NEW_PAGE" && (
        <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-700/80 space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Pilih Template Halaman <span className="text-amber-400">*</span>
            </label>
            <select
              value={pageTemplate}
              onChange={(e) => onChangePageTemplate(e.target.value as PageTemplate)}
              disabled={disabled}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500"
            >
              {DYNAMIC_PAGE_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.label} &mdash; {tpl.description}
                </option>
              ))}
            </select>
          </div>

          <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div className="flex-1">
              <div className="font-semibold text-white">URL Otomatis Dibuat:</div>
              <div className="font-mono text-amber-300 font-bold mt-0.5 break-all">
                {previewPath || "/[judul-menu]"}
              </div>
              <div className="text-[11px] text-slate-300 mt-1">
                Halaman baru dibuat sebagai <strong>Draf</strong>. Lengkapi isi naskah dan klik <strong>Terbitkan</strong> di menu Halaman Website agar tampil ke publik.
              </div>
            </div>
          </div>

          {matchedExistingPage && (
            <div className="p-2.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-xs text-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
                <div>
                  <span className="font-semibold text-white">Halaman Sudah Ada: </span>
                  <span>Halaman &quot;{matchedExistingPage.title}&quot; dengan URL ini sudah terdaftar di sistem.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeDestinationType("EXISTING_PAGE");
                  onChangeExistingPageSlug(matchedExistingPage.slug);
                }}
                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] whitespace-nowrap transition shrink-0"
              >
                Hubungkan ke Halaman Ini
              </button>
            </div>
          )}
        </div>
      )}

      {destinationType === "EXISTING_PAGE" && (
        <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-700/80 space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Pilih Halaman Website Terdaftar <span className="text-amber-400">*</span>
          </label>
          {isLoadingPages ? (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>Memuat daftar halaman website...</span>
            </div>
          ) : existingPages.length === 0 ? (
            <div className="text-xs text-slate-400 py-1">
              Belum ada halaman website dinamis di sistem. Silakan pilih &quot;Buat Halaman Baru&quot;.
            </div>
          ) : (
            <select
              value={existingPageSlug}
              onChange={(e) => onChangeExistingPageSlug(e.target.value)}
              disabled={disabled}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500 font-mono text-xs"
            >
              <option value="">-- Pilih Halaman --</option>
              {existingPages.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.title} &mdash; /{p.slug} [{p.template}]
                </option>
              ))}
            </select>
          )}
          {existingPageSlug && (
            <div className="text-xs text-slate-300 font-mono pt-1">
              Tautan aktif: <span className="text-amber-400 font-bold">/{existingPageSlug}</span>
            </div>
          )}
        </div>
      )}

      {destinationType === "DROPDOWN_ONLY" && (
        <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-700/60 text-xs text-slate-300">
          <span className="font-semibold text-white">
            {level === 2 ? "Submenu Penampung Dropdown Saja:" : "Menu Penampung Dropdown:"}
          </span>{" "}
          Menu ini diberi path <code className="text-amber-400 font-bold">#</code> dan tidak membuka
          halaman sendiri. Saat diklik di navbar (desktop maupun mobile), submenu ini akan membuka
          daftar sub-submenu di bawahnya.
        </div>
      )}

      {destinationType === "CUSTOM_URL" && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Jalur / URL Tautan Kustom <span className="text-amber-400">*</span>
          </label>
          <input
            type="text"
            required
            value={customUrl}
            onChange={(e) => onChangeCustomUrl(e.target.value)}
            disabled={disabled}
            placeholder="Contoh: /tentang-kami/profil atau https://..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500 placeholder-slate-500 font-mono text-xs"
          />
          <p className="text-[11px] text-slate-400">
            Gunakan awalan &quot;/&quot; untuk rute internal atau &quot;https://&quot; untuk tautan eksternal.
          </p>
        </div>
      )}
    </div>
  );
}
