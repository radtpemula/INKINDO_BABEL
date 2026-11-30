"use client";

import React from "react";
import Link from "next/link";
import { FileEdit, Globe, ExternalLink } from "lucide-react";
import type { NavigationItemData } from "@/lib/admin/navigation-types";

interface NavigationContextualActionsProps {
  readonly item: NavigationItemData;
  readonly isSubmenu?: boolean;
}

export const NavigationContextualActions: React.FC<NavigationContextualActionsProps> = ({
  item,
  isSubmenu,
}) => {
  const iconSize = isSubmenu ? "w-3.5 h-3.5" : "w-4 h-4";
  const btnClass = isSubmenu
    ? "p-1.5 rounded text-slate-400 hover:text-white transition inline-flex items-center"
    : "p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition inline-flex items-center";

  if (item.destinationKind === "DYNAMIC_PAGE" && item.pageInfo) {
    return (
      <>
        <Link
          href={`/babel-and-adt/pages?edit=${item.pageInfo.id}&from=navigation`}
          className={btnClass}
          title={`Edit Halaman "${item.pageInfo.title}"`}
        >
          <FileEdit className={`${iconSize} text-amber-400`} />
        </Link>
        {item.pageInfo.isPublished && (
          <Link
            href={item.path}
            target="_blank"
            rel="noopener noreferrer"
            className={btnClass}
            title="Lihat Halaman Terbit"
          >
            <Globe className={`${iconSize} text-emerald-400`} />
          </Link>
        )}
      </>
    );
  }

  if (item.destinationKind === "STATIC_PAGE") {
    return (
      <Link
        href={item.path}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
        title="Buka Halaman Bawaan"
      >
        <Globe className={`${iconSize} text-indigo-400`} />
      </Link>
    );
  }

  if (item.destinationKind === "EXTERNAL_LINK") {
    return (
      <a
        href={item.path}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
        title="Buka Tautan Luar"
      >
        <ExternalLink className={`${iconSize} text-sky-400`} />
      </a>
    );
  }

  return null;
};
