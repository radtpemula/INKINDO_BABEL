"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AdminDashboardShell } from "./AdminDashboardShell";
import { NavigationModal, type NavigationModalSubmitPayload } from "./NavigationModal";
import { NavigationDeleteDialog } from "./NavigationDeleteDialog";
import { NavigationTreeItem } from "./NavigationTreeItem";
import { NavigationEmptyState } from "./NavigationEmptyState";
import { NavigationHeader, type NavigationNotification } from "./NavigationHeader";
import type { NavigationItemData } from "@/lib/admin/navigation-types";
import {
  deleteNavigationItemAction,
  toggleNavigationActiveAction,
  reorderNavigationItemsAction,
  updateNavigationItemAction,
  getNavigationItemsAction,
} from "@/lib/admin/navigation-actions";
import { createNavigationWithPageAction } from "@/lib/admin/navigation-page-actions";
import { importDefaultNavigationAction } from "@/lib/admin/navigation-import";

interface NavigationManagementClientProps {
  readonly initialItems: readonly NavigationItemData[];
}

export const NavigationManagementClient: React.FC<NavigationManagementClientProps> = ({ initialItems }) => {
  const router = useRouter();
  const [items, setItems] = useState<readonly NavigationItemData[]>(initialItems);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NavigationItemData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NavigationItemData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [notification, setNotification] = useState<NavigationNotification | null>(null);

  const showNotification = (type: "success" | "error", message: string, link?: { href: string; label: string }) => {
    setNotification({ type, message, link });
    setTimeout(() => setNotification(null), 8000);
  };

  const handleImportDefaultNavigation = async () => {
    if (isImporting) return;
    setIsImporting(true);
    const res = await importDefaultNavigationAction();
    setIsImporting(false);
    if (!res.success) {
      showNotification("error", res.error || "Gagal mengimpor menu bawaan.");
      return;
    }
    showNotification("success", res.message || "Menu bawaan berhasil diimpor.");
    router.refresh();
  };

  const handleOpenCreate = (parent?: NavigationItemData) => {
    setEditingItem(
      parent
        ? {
            id: "",
            title: "",
            path: "",
            iconName: null,
            target: "_self",
            sortOrder: parent.children ? parent.children.length : 0,
            isActive: true,
            parentId: parent.id,
            destinationKind: "CUSTOM_INTERNAL",
            pageInfo: null,
            createdAt: "",
            updatedAt: "",
            children: [],
          }
        : null
    );
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: NavigationItemData) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (item: NavigationItemData) => {
    const res = await toggleNavigationActiveAction(item.id, !item.isActive);
    if (!res.success || !res.data) {
      showNotification("error", res.error || "Gagal mengubah status aktif menu.");
      return;
    }
    const updatedStatus = res.data.isActive;
    const updateItemInTree = (list: readonly NavigationItemData[]): readonly NavigationItemData[] =>
      list.map((node) => {
        if (node.id === item.id) {
          return { ...node, isActive: updatedStatus };
        }
        if (node.children) {
          return { ...node, children: updateItemInTree(node.children) };
        }
        return node;
      });

    setItems((prev) => updateItemInTree(prev));
    showNotification("success", `Menu "${item.title}" ${updatedStatus ? "diaktifkan" : "dinonaktifkan"}.`);
  };

  const handleMoveOrder = async (
    index: number,
    direction: "up" | "down",
    list: readonly NavigationItemData[]
  ) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const currentItem = list[index];
    const targetItem = list[targetIndex];
    if (!currentItem || !targetItem) return;

    const res = await reorderNavigationItemsAction([
      { id: currentItem.id, sortOrder: targetItem.sortOrder, parentId: currentItem.parentId },
      { id: targetItem.id, sortOrder: currentItem.sortOrder, parentId: targetItem.parentId },
    ]);

    if (!res.success) {
      showNotification("error", res.error || "Gagal mengubah urutan menu.");
      return;
    }

    const swapInList = (nodes: readonly NavigationItemData[]): readonly NavigationItemData[] => {
      const copy = [...nodes];
      const foundIdx1 = copy.findIndex((n) => n.id === currentItem.id);
      const foundIdx2 = copy.findIndex((n) => n.id === targetItem.id);
      if (foundIdx1 !== -1 && foundIdx2 !== -1) {
        const item1 = copy[foundIdx1];
        const item2 = copy[foundIdx2];
        if (item1 && item2) {
          copy[foundIdx1] = { ...item2, sortOrder: item1.sortOrder };
          copy[foundIdx2] = { ...item1, sortOrder: item2.sortOrder };
        }
        return copy.sort((a, b) => a.sortOrder - b.sortOrder);
      }
      return copy.map((parent) =>
        parent.children ? { ...parent, children: swapInList(parent.children) } : parent
      );
    };

    setItems((prev) => swapInList(prev));
    showNotification("success", "Urutan menu berhasil diperbarui.");
  };

  const handleDeleteConfirm = async (deletePage = false) => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteNavigationItemAction(deleteTarget.id, { deletePage });
    setIsDeleting(false);

    if (!res.success) {
      showNotification("error", res.error || "Gagal menghapus menu.");
      return;
    }

    const removeRecursive = (nodes: readonly NavigationItemData[]): readonly NavigationItemData[] =>
      nodes
        .filter((n) => n.id !== deleteTarget.id)
        .map((n) => (n.children ? { ...n, children: removeRecursive(n.children) } : n));

    setItems((prev) => removeRecursive(prev));
    const msg = deletePage
      ? `Menu "${deleteTarget.title}" dan halaman terkait berhasil dihapus.`
      : `Menu "${deleteTarget.title}" berhasil dihapus.`;
    setDeleteTarget(null);
    showNotification("success", msg);
  };

  const handleSubmitModal = async (data: NavigationModalSubmitPayload): Promise<boolean> => {
    if ("id" in data) {
      const res = await updateNavigationItemAction(data);
      if (!res.success) {
        showNotification("error", res.error || "Gagal memperbarui menu.");
        return false;
      }
      showNotification("success", res.message || "Menu berhasil diperbarui.");
      const fresh = await getNavigationItemsAction();
      if (fresh.success && fresh.data) setItems(fresh.data);
      router.refresh();
      return true;
    }
    const res = await createNavigationWithPageAction(data);
    if (!res.success) {
      showNotification("error", res.error || "Gagal membuat menu.");
      return false;
    }

    const fresh = await getNavigationItemsAction();
    if (fresh.success && fresh.data) {
      setItems(fresh.data);
    } else if (res.data?.navigationItem) {
      const newItem = res.data.navigationItem;
      setItems((prev) =>
        !newItem.parentId
          ? [...prev, newItem].sort((a, b) => a.sortOrder - b.sortOrder)
          : prev.map((p) =>
              p.id === newItem.parentId
                ? { ...p, children: [...(p.children || []), newItem].sort((a, b) => a.sortOrder - b.sortOrder) }
                : p
            )
      );
    }

    if (res.data?.createdPageId) {
      showNotification(
        "success",
        `Menu "${res.data.navigationItem.title}" berhasil disimpan dengan halaman draf (${res.data.navigationItem.path}).`,
        { href: "/babel-and-adt/pages", label: "Buka Halaman Website" }
      );
    } else {
      showNotification("success", res.message || "Menu berhasil dibuat.");
    }
    router.refresh();
    return true;
  };

  return (
    <AdminDashboardShell activeItemId="navigation">
      <div className="space-y-6">
        <NavigationHeader
          isImporting={isImporting}
          onImport={handleImportDefaultNavigation}
          onOpenCreate={() => handleOpenCreate()}
          notification={notification}
        />

        {items.length === 0 ? (
          <NavigationEmptyState
            isImporting={isImporting}
            onImport={handleImportDefaultNavigation}
            onCreate={() => handleOpenCreate()}
          />
        ) : (
          <div className="space-y-4">
            {items.map((item, idx) => (
              <NavigationTreeItem
                key={item.id}
                item={item}
                index={idx}
                total={items.length}
                parentList={items}
                onMoveOrder={handleMoveOrder}
                onToggleActive={handleToggleActive}
                onOpenEdit={handleOpenEdit}
                onOpenCreateChild={handleOpenCreate}
                onDeleteClick={setDeleteTarget}
              />
            ))}
          </div>
        )}

        <NavigationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmitModal}
          initialData={editingItem}
          parents={items}
        />

        <NavigationDeleteDialog
          target={deleteTarget}
          isDeleting={isDeleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      </div>
    </AdminDashboardShell>
  );
};
