"use client";

import React, { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  House,
  Building2,
  Users,
  BriefcaseBusiness,
  Newspaper,
  Scale,
  Gavel,
  Handshake,
  CircleHelp,
  Phone,
  FileText,
  Award,
  BookOpen,
  Calendar,
  Globe,
  ShieldCheck,
  Ban,
  ChevronDown,
} from "lucide-react";
import { CURATED_NAV_ICONS, sanitizeNavIconName } from "@/lib/security/navigation-icons";

export const NAV_ICON_COMPONENTS: Record<string, LucideIcon> = {
  House,
  Building2,
  Users,
  BriefcaseBusiness,
  Newspaper,
  Scale,
  Gavel,
  Handshake,
  CircleHelp,
  Phone,
  FileText,
  Award,
  BookOpen,
  Calendar,
  Globe,
  ShieldCheck,
  Home: House,
  HelpCircle: CircleHelp,
};

export interface NavigationIconPickerProps {
  readonly value: string | null;
  readonly onChange: (iconName: string | null) => void;
  readonly disabled?: boolean;
}

export function NavigationIconPicker({
  value,
  onChange,
  disabled,
}: NavigationIconPickerProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);

  const sanitizedValue = sanitizeNavIconName(value);
  const CurrentIcon = sanitizedValue ? NAV_ICON_COMPONENTS[sanitizedValue] ?? null : null;
  const currentItem = CURATED_NAV_ICONS.find((i) => i.name === sanitizedValue);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
          Ikon Menu Utama
        </label>
        <span className="text-[11px] text-slate-400">Hanya untuk Menu Tingkat 1</span>
      </div>

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-900 border text-sm transition focus:outline-hidden ${
            isOpen ? "border-amber-500 ring-1 ring-amber-500/30" : "border-slate-700 hover:border-slate-600"
          } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <div className="flex items-center gap-2.5 text-white">
            {CurrentIcon ? (
              <>
                <div className="w-6 h-6 rounded-md bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <CurrentIcon className="w-3.5 h-3.5" />
                </div>
                <span className="font-medium text-slate-200">
                  {currentItem?.label ?? sanitizedValue}
                </span>
                <span className="text-xs text-slate-400">({sanitizedValue})</span>
              </>
            ) : (
              <>
                <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400">
                  <Ban className="w-3.5 h-3.5" />
                </div>
                <span className="text-slate-400">Tanpa Ikon (Standar)</span>
              </>
            )}
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-amber-400" : ""
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 z-50 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-medium text-slate-300">Pilih Ikon Lucide</span>
              {sanitizedValue && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(null);
                    setIsOpen(false);
                  }}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                >
                  Hapus Ikon
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 p-2 rounded-lg text-left text-xs transition cursor-pointer ${
                  !sanitizedValue
                    ? "bg-amber-500/15 border border-amber-500/40 text-amber-300"
                    : "bg-slate-800/60 border border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Ban className="w-4 h-4 shrink-0" />
                <span className="truncate">Tanpa Ikon</span>
              </button>

              {CURATED_NAV_ICONS.map((item) => {
                const IconComp = NAV_ICON_COMPONENTS[item.name];
                const isSelected = sanitizedValue === item.name;
                if (!IconComp) return null;

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      onChange(item.name);
                      setIsOpen(false);
                    }}
                    className={`flex items-center gap-2 p-2 rounded-lg text-left text-xs transition cursor-pointer ${
                      isSelected
                        ? "bg-amber-500/15 border border-amber-500/40 text-amber-300"
                        : "bg-slate-800/60 border border-slate-700/50 text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0 text-amber-400" />
                    <span className="truncate" title={item.label}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
