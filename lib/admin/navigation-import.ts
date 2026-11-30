// lib/admin/navigation-import.ts
// Server Action to import default navigation structure from data/landing.ts into database

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth/server";
import { navigationLinks } from "@/data/landing";
import type { ActionResult } from "./navigation-types";

export interface ImportNavigationResult {
  readonly importedCount: number;
  readonly skippedCount: number;
  readonly totalRootCount: number;
}

export async function importDefaultNavigationAction(): Promise<ActionResult<ImportNavigationResult>> {
  try {
    const auth = await getCurrentAdmin();
    if (!auth.success || !auth.user.isActive) {
      return { success: false, error: "Akses ditolak: Sesi administrator tidak valid atau akun dinonaktifkan." };
    }

    const existingRows = await prisma.navigationItem.findMany({
      select: {
        id: true,
        title: true,
        path: true,
        parentId: true,
      },
    });

    let importedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < navigationLinks.length; i++) {
      const parentLink = navigationLinks[i];
      if (!parentLink) continue;

      let parentId: string;
      const existingParent = existingRows.find(
        (r) => r.parentId === null && (r.title.toLowerCase() === parentLink.label.toLowerCase() || r.path === parentLink.href)
      );

      if (existingParent) {
        parentId = existingParent.id;
        skippedCount++;
      } else {
        const createdParent = await prisma.navigationItem.create({
          data: {
            title: parentLink.label,
            path: parentLink.href,
            iconName: parentLink.iconName || null,
            target: parentLink.target || "_self",
            sortOrder: i,
            isActive: true,
            parentId: null,
          },
        });
        parentId = createdParent.id;
        importedCount++;
        // Keep in memory for subItem duplicate checks
        existingRows.push({
          id: createdParent.id,
          title: createdParent.title,
          path: createdParent.path,
          parentId: null,
        });
      }

      if (parentLink.subItems && parentLink.subItems.length > 0) {
        for (let j = 0; j < parentLink.subItems.length; j++) {
          const subItem = parentLink.subItems[j];
          if (!subItem) continue;

          const existingSub = existingRows.find(
            (r) => r.parentId === parentId && (r.title.toLowerCase() === subItem.label.toLowerCase() || r.path === subItem.href)
          );

          if (existingSub) {
            skippedCount++;
          } else {
            const createdSub = await prisma.navigationItem.create({
              data: {
                title: subItem.label,
                path: subItem.href,
                target: subItem.target || "_self",
                sortOrder: j,
                isActive: true,
                parentId,
              },
            });
            importedCount++;
            existingRows.push({
              id: createdSub.id,
              title: createdSub.title,
              path: createdSub.path,
              parentId,
            });
          }
        }
      }
    }

    try {
      revalidatePath("/", "layout");
      revalidatePath("/babel-and-adt/navigation");
    } catch {
      // Ignore in non-request environments
    }

    const currentTotal = await prisma.navigationItem.count({ where: { parentId: null } });

    return {
      success: true,
      message:
        importedCount > 0
          ? `Berhasil mengimpor ${importedCount} menu bawaan (${skippedCount} item sudah ada sebelumnya).`
          : `Seluruh menu bawaan (${skippedCount} item) sudah ada di database. Tidak ada duplikasi dibuat.`,
      data: {
        importedCount,
        skippedCount,
        totalRootCount: currentTotal,
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengimpor menu bawaan.",
    };
  }
}
