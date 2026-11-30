"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { Plus, FileText, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { AdminDashboardShell } from "./AdminDashboardShell";
import { DynamicPageModal } from "./DynamicPageModal";
import { DynamicPageRow } from "./DynamicPageRow";
import { DynamicPageDeleteModal } from "./DynamicPageDeleteModal";
import { DynamicPageFilterBar } from "./DynamicPageFilterBar";
import type { DynamicPageItem, PageTemplate, CreateDynamicPageInput, UpdateDynamicPageInput } from "@/lib/admin/dynamic-page-types";
import {
  createDynamicPageAction,
  updateDynamicPageAction,
  deleteDynamicPageAction,
  toggleDynamicPagePublishAction,
  checkDynamicPageReferencesAction,
} from "@/lib/admin/dynamic-page-actions";

interface DynamicPagesClientProps {
  readonly initialPages: readonly DynamicPageItem[];
  readonly initialEditId?: string;
  readonly fromNavigation?: boolean;
}

export const DynamicPagesClient: React.FC<DynamicPagesClientProps> = ({
  initialPages,
  initialEditId,
  fromNavigation = false,
}) => {
  const [pages, setPages] = useState<readonly DynamicPageItem[]>(initialPages);
  const [search, setSearch] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<PageTemplate | "ALL">("ALL");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");

  const initialEditPage = useMemo(() => {
    if (!initialEditId) return null;
    return initialPages.find((p) => p.id === initialEditId) ?? null;
  }, [initialEditId, initialPages]);

  const [isModalOpen, setIsModalOpen] = useState(Boolean(initialEditPage));
  const [editingPage, setEditingPage] = useState<DynamicPageItem | null>(initialEditPage);
  const [deleteTarget, setDeleteTarget] = useState<DynamicPageItem | null>(null);
  const [referencingMenus, setReferencingMenus] = useState<readonly { id: string; title: string; path: string }[]>([]);
  const [isLoadingReferences, setIsLoadingReferences] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const { draftCount, publishedCount } = useMemo(() => ({
    draftCount: pages.filter((p) => !p.isPublished).length,
    publishedCount: pages.filter((p) => p.isPublished).length,
  }), [pages]);

  const getTemplateCount = useCallback(
    (templateId: string) => pages.filter((p) => p.template === templateId).length,
    [pages]
  );

  const filteredPages = useMemo(() => {
    return pages.filter((page) => {
      const q = search.toLowerCase();
      const matchesSearch =
        page.title.toLowerCase().includes(q) ||
        page.slug.toLowerCase().includes(q) ||
        Boolean(page.category && page.category.toLowerCase().includes(q));
      const matchesTemplate = selectedTemplate === "ALL" || page.template === selectedTemplate;
      const matchesStatus =
        selectedStatus === "ALL" ||
        (selectedStatus === "PUBLISHED" && page.isPublished) ||
        (selectedStatus === "DRAFT" && !page.isPublished);
      return matchesSearch && matchesTemplate && matchesStatus;
    });
  }, [pages, search, selectedTemplate, selectedStatus]);

  const handleTogglePublish = async (page: DynamicPageItem) => {
    const res = await toggleDynamicPagePublishAction(page.id, !page.isPublished);
    if (!res.success || !res.data) {
      showNotification("error", res.error || "Gagal mengubah status publikasi.");
      return;
    }
    const updatedStatus = res.data.isPublished;
    setPages((prev) => prev.map((p) => (p.id === page.id ? { ...p, isPublished: updatedStatus } : p)));
    showNotification("success", `Halaman "${page.title}" ${updatedStatus ? "diterbitkan" : "dijadikan draf"}.`);
  };

  const handleRequestDelete = async (page: DynamicPageItem) => {
    setDeleteTarget(page);
    setReferencingMenus([]);
    setIsLoadingReferences(true);
    const res = await checkDynamicPageReferencesAction(page.id);
    setIsLoadingReferences(false);
    if (res.success && res.data) {
      setReferencingMenus(res.data.referencingMenus);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteDynamicPageAction(deleteTarget.id);
    setIsDeleting(false);

    if (!res.success) {
      showNotification("error", res.error || "Gagal menghapus halaman.");
      return;
    }

    setPages((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
    showNotification("success", `Halaman "${deleteTarget.title}" berhasil dihapus.`);
  };

  const handleSubmitModal = async (data: CreateDynamicPageInput | UpdateDynamicPageInput) => {
    if ("id" in data) {
      const res = await updateDynamicPageAction(data);
      if (!res.success || !res.data) return { success: false, error: res.error || "Gagal memperbarui halaman." };
      const updatedPage = res.data;
      setPages((prev) => prev.map((p) => (p.id === data.id ? updatedPage : p)));
      showNotification("success", `Halaman "${updatedPage.title}" berhasil diperbarui.`);
      return { success: true };
    }
    const res = await createDynamicPageAction(data);
    if (!res.success || !res.data) return { success: false, error: res.error || "Gagal membuat halaman." };
    const createdPage = res.data;
    setPages((prev) => [createdPage, ...prev]);
    showNotification("success", `Halaman "${createdPage.title}" berhasil dibuat.`);
    return { success: true };
  };

  const resetFilters = () => { setSearch(""); setSelectedTemplate("ALL"); setSelectedStatus("ALL"); };

  return (
    <AdminDashboardShell activeItemId="pages">
      <div className="space-y-6">
        {fromNavigation && (
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-blue-300 text-sm">
            <div className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Anda diarahkan dari Manajemen Menu &amp; Submenu untuk mengelola halaman terkait.</span>
            </div>
            <Link
              href="/babel-and-adt/navigation"
              className="px-3 py-1 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition shrink-0 inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>Kembali ke Menu &amp; Submenu</span>
            </Link>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <FileText className="w-7 h-7 text-amber-500" />
              <span>Manajemen Halaman Dinamis</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Buat dan kelola halaman website khusus menggunakan berbagai template tanpa mengubah kode sumber.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setEditingPage(null); setIsModalOpen(true); }}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-amber-500 hover:bg-amber-400 shadow-md transition flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Halaman Baru</span>
          </button>
        </div>

        {notification && (
          <div
            className={`p-4 rounded-xl flex items-center gap-3 border ${
              notification.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            {notification.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
            <span className="text-sm font-medium">{notification.message}</span>
          </div>
        )}

        <DynamicPageFilterBar
          search={search}
          onSearchChange={setSearch}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          selectedTemplate={selectedTemplate}
          onTemplateChange={setSelectedTemplate}
          totalCount={pages.length}
          draftCount={draftCount}
          publishedCount={publishedCount}
          getTemplateCount={getTemplateCount}
        />

        {filteredPages.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-[#1E293B] border border-slate-800">
            <FileText className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">Tidak Ada Halaman Ditemukan</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              {search || selectedTemplate !== "ALL" || selectedStatus !== "ALL"
                ? "Tidak ada halaman yang cocok dengan kriteria pencarian dan filter aktif."
                : "Belum ada halaman dinamis yang dibuat."}
            </p>
            {(search || selectedTemplate !== "ALL" || selectedStatus !== "ALL") && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition"
              >
                Reset Filter & Tampilkan Semua ({pages.length})
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPages.map((page) => (
              <DynamicPageRow
                key={page.id}
                page={page}
                onTogglePublish={handleTogglePublish}
                onEdit={(p) => {
                  setEditingPage(p);
                  setIsModalOpen(true);
                }}
                onDelete={handleRequestDelete}
              />
            ))}
          </div>
        )}

        <DynamicPageModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmitModal}
          initialData={editingPage}
        />

        <DynamicPageDeleteModal
          target={deleteTarget}
          isDeleting={isDeleting}
          referencingMenus={referencingMenus}
          isLoadingReferences={isLoadingReferences}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      </div>
    </AdminDashboardShell>
  );
};
