"use client";

import React from "react";
import Link from "next/link";
import { FolderTree, Plus, DownloadCloud, Loader2, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";

export interface NavigationNotification {
  readonly type: "success" | "error";
  readonly message: string;
  readonly link?: {
    readonly href: string;
    readonly label: string;
  };
}

interface NavigationHeaderProps {
  readonly isImporting: boolean;
  readonly onImport: () => void;
  readonly onOpenCreate: () => void;
  readonly notification: NavigationNotification | null;
}

export const NavigationHeader: React.FC<NavigationHeaderProps> = ({
  isImporting,
  onImport,
  onOpenCreate,
  notification,
}) => {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FolderTree className="w-7 h-7 text-amber-500" />
            <span>Manajemen Menu & Submenu</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Atur struktur navigasi header website, hierarki submenu, tautan eksternal, dan urutan tampil.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isImporting}
            onClick={onImport}
            className="px-3.5 py-2.5 rounded-lg text-sm font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isImporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            ) : (
              <DownloadCloud className="w-4 h-4 text-amber-400" />
            )}
            <span>{isImporting ? "Mengimpor..." : "Impor Menu Bawaan"}</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreate}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-amber-500 hover:bg-amber-400 shadow-md hover:shadow-amber-500/20 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Menu Utama</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl flex items-start sm:items-center justify-between gap-3 border ${
            notification.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          <div className="flex items-center gap-3">
            {notification.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span className="text-sm font-medium">{notification.message}</span>
          </div>
          {notification.link && (
            <Link
              href={notification.link.href}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 transition flex items-center gap-1.5 shrink-0"
            >
              <span>{notification.link.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </>
  );
};
