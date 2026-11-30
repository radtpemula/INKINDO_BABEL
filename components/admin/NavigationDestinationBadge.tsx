"use client";

import React from "react";
import type { NavigationItemData } from "@/lib/admin/navigation-types";

interface NavigationDestinationBadgeProps {
  readonly item: NavigationItemData;
}

export const NavigationDestinationBadge: React.FC<NavigationDestinationBadgeProps> = ({ item }) => {
  const kind = item.destinationKind;
  const page = item.pageInfo;

  if (kind === "DYNAMIC_PAGE" && page) {
    return (
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
          {page.template}
        </span>
        <span
          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
            page.isPublished
              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              : "bg-amber-500/15 text-amber-300 border-amber-500/30"
          }`}
        >
          {page.isPublished ? "Terbit" : "Draf"}
        </span>
      </div>
    );
  }

  if (kind === "STATIC_PAGE") {
    return (
      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
        Bawaan Sistem
      </span>
    );
  }

  if (kind === "DROPDOWN_ONLY") {
    return (
      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
        Dropdown Saja
      </span>
    );
  }

  if (kind === "EXTERNAL_LINK") {
    return (
      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
        Tautan Luar
      </span>
    );
  }

  return null;
};
