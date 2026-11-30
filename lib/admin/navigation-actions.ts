// lib/admin/navigation-actions.ts
// Server Actions for Menu & Submenu Navigation Management

"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentAdmin, type AuthenticatedAdmin } from "@/lib/auth/server";
import {
  type ActionResult,
  type NavigationItemData,
  type CreateNavigationItemInput,
  type UpdateNavigationItemInput,
  type ReorderNavigationItemInput,
  formatNavigationData,
} from "./navigation-types";
import {
  fetchDynamicPageLookup,
  executeCombinedNavigationDelete,
  safeNavigationRevalidate,
} from "./navigation-integrated-helpers";
import {
  validateParentDepth,
  validateMoveNavigation,
  validateIconForLevel,
} from "./navigation-hierarchy-helper";

async function verifyActiveAdmin(): Promise<AuthenticatedAdmin> {
  const auth = await getCurrentAdmin();
  if (!auth.success || !auth.user.isActive) {
    throw new Error("Akses ditolak: Sesi administrator tidak valid atau akun dinonaktifkan.");
  }
  return auth.user;
}

export async function getNavigationItemsAction(): Promise<ActionResult<NavigationItemData[]>> {
  try {
    await verifyActiveAdmin();
    const [rows, pageLookup] = await Promise.all([
      prisma.navigationItem.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          children: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            include: {
              children: {
                orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
              },
            },
          },
        },
      }),
      fetchDynamicPageLookup(),
    ]);

    const parents = rows.filter((r) => !r.parentId);
    return { success: true, data: parents.map((p) => formatNavigationData(p, pageLookup)) };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memuat menu navigasi.",
    };
  }
}

export async function createNavigationItemAction(
  input: CreateNavigationItemInput
): Promise<ActionResult<NavigationItemData>> {
  try {
    await verifyActiveAdmin();
    const title = input.title?.trim();
    if (!title || title.length > 255) {
      return { success: false, error: "Judul menu wajib diisi (maks 255 karakter)." };
    }

    const path = input.path?.trim();
    if (!path || path.length > 500) {
      return { success: false, error: "Jalur (URL / path) wajib diisi (maks 500 karakter)." };
    }

    let parentId: string | null = null;
    if (input.parentId) {
      const depthCheck = await validateParentDepth(input.parentId);
      if (!depthCheck.isValid) {
        return { success: false, error: depthCheck.error };
      }
      if (path === "#" && depthCheck.depth > 2) {
        return { success: false, error: "Sub-submenu (Tingkat 3) tidak dapat dijadikan menu dropdown induk." };
      }
      parentId = input.parentId;
    }

    const isRoot = !parentId;
    const iconCheck = validateIconForLevel(input.iconName, isRoot);
    if (!iconCheck.isValid) {
      return { success: false, error: iconCheck.error };
    }
    const finalIconName = iconCheck.iconName;

    let sortOrder = typeof input.sortOrder === "number" ? input.sortOrder : 0;
    if (input.sortOrder === undefined) {
      const last = await prisma.navigationItem.findFirst({
        where: { parentId },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      });
      sortOrder = (last?.sortOrder ?? -1) + 1;
    }

    const created = await prisma.navigationItem.create({
      data: {
        title,
        path,
        iconName: finalIconName,
        target: input.target === "_blank" ? "_blank" : "_self",
        sortOrder,
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
        parentId,
      },
    });

    const [pageLookup] = await Promise.all([fetchDynamicPageLookup(), safeNavigationRevalidate()]);
    return { success: true, message: "Menu berhasil ditambahkan.", data: formatNavigationData(created, pageLookup) };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal membuat menu navigasi.",
    };
  }
}

export async function updateNavigationItemAction(
  input: UpdateNavigationItemInput
): Promise<ActionResult<NavigationItemData>> {
  try {
    await verifyActiveAdmin();
    if (!input.id) {
      return { success: false, error: "ID menu tidak valid." };
    }

    const existing = await prisma.navigationItem.findUnique({
      where: { id: input.id },
      include: { children: true },
    });
    if (!existing) {
      return { success: false, error: "Menu tidak ditemukan." };
    }

    let parentId = existing.parentId;
    if (input.parentId !== undefined) {
      if (input.parentId === null || input.parentId === "") {
        parentId = null;
      } else {
        const moveCheck = await validateMoveNavigation(input.id, input.parentId);
        if (!moveCheck.isValid) {
          return { success: false, error: moveCheck.error };
        }
        parentId = input.parentId;
      }
    }

    const isRoot = !parentId;
    let finalIconName = existing.iconName;
    if (input.iconName !== undefined) {
      const iconCheck = validateIconForLevel(input.iconName, isRoot);
      if (!iconCheck.isValid) {
        return { success: false, error: iconCheck.error };
      }
      finalIconName = iconCheck.iconName;
    } else if (!isRoot) {
      finalIconName = null;
    }

    const title = input.title !== undefined ? input.title.trim() : existing.title;
    if (!title) {
      return { success: false, error: "Judul menu tidak boleh kosong." };
    }

    const path = input.path !== undefined ? input.path.trim() : existing.path;
    if (!path) {
      return { success: false, error: "Jalur (path) menu tidak boleh kosong." };
    }
    if (path === "#" && parentId) {
      const parentDepth = await validateParentDepth(parentId);
      if (parentDepth.depth > 2) {
        return { success: false, error: "Sub-submenu (Tingkat 3) tidak dapat dijadikan menu dropdown induk." };
      }
    }

    const updated = await prisma.navigationItem.update({
      where: { id: input.id },
      data: {
        title,
        path,
        iconName: finalIconName,
        target: input.target !== undefined ? (input.target === "_blank" ? "_blank" : "_self") : existing.target,
        sortOrder: typeof input.sortOrder === "number" ? input.sortOrder : existing.sortOrder,
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive,
        parentId,
      },
    });

    const [pageLookup] = await Promise.all([fetchDynamicPageLookup(), safeNavigationRevalidate()]);
    return { success: true, message: "Menu berhasil diperbarui.", data: formatNavigationData(updated, pageLookup) };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui menu navigasi.",
    };
  }
}

export async function deleteNavigationItemAction(
  id: string,
  options?: { deletePage?: boolean }
): Promise<ActionResult<boolean>> {
  try {
    await verifyActiveAdmin();
    if (!id) return { success: false, error: "ID menu tidak valid." };
    if (options?.deletePage) return await executeCombinedNavigationDelete(id);
    await prisma.navigationItem.delete({ where: { id } });
    safeNavigationRevalidate();
    return { success: true, message: "Menu berhasil dihapus.", data: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menghapus menu navigasi." };
  }
}

export async function toggleNavigationActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  try {
    await verifyActiveAdmin();
    const updated = await prisma.navigationItem.update({
      where: { id },
      data: { isActive },
      select: { id: true, isActive: true },
    });
    safeNavigationRevalidate();
    return { success: true, data: updated };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal mengubah status aktif menu." };
  }
}

export async function reorderNavigationItemsAction(
  items: ReorderNavigationItemInput[]
): Promise<ActionResult<boolean>> {
  try {
    await verifyActiveAdmin();
    await prisma.$transaction(
      items.map((item) =>
        prisma.navigationItem.update({
          where: { id: item.id },
          data: {
            sortOrder: item.sortOrder,
            ...(item.parentId !== undefined ? { parentId: item.parentId } : {}),
          },
        })
      )
    );
    safeNavigationRevalidate();
    return { success: true, message: "Urutan menu berhasil disimpan.", data: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui urutan menu.",
    };
  }
}

