// lib/admin/navigation-integrated-helpers.ts
// Helper utilities for Navigation Menu and Dynamic Page integrated lifecycle

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/security/reserved-routes";
import type { ActionResult, DynamicPageBasicInfo } from "./navigation-types";
import type { DynamicPageTemplate } from "./dynamic-page-types";

export async function fetchDynamicPageLookup(): Promise<ReadonlyMap<string, DynamicPageBasicInfo>> {
  const map = new Map<string, DynamicPageBasicInfo>();
  try {
    const pages = await prisma.dynamicPage.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        template: true,
        isPublished: true,
      },
    });

    for (const page of pages) {
      const norm = normalizeSlug(page.slug);
      if (norm) {
        map.set(norm, {
          id: page.id,
          title: page.title,
          slug: page.slug,
          template: page.template as DynamicPageTemplate,
          isPublished: page.isPublished,
        });
      }
    }
  } catch {
    // Graceful fallback if DynamicPage table is not yet present
  }
  return map;
}

export function buildSinglePageLookup(page: {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: string;
  readonly isPublished: boolean;
}): ReadonlyMap<string, DynamicPageBasicInfo> {
  const norm = normalizeSlug(page.slug);
  return new Map<string, DynamicPageBasicInfo>([
    [
      norm,
      {
        id: page.id,
        title: page.title,
        slug: page.slug,
        template: page.template as DynamicPageTemplate,
        isPublished: page.isPublished,
      },
    ],
  ]);
}

export async function executeCombinedNavigationDelete(
  id: string
): Promise<ActionResult<boolean>> {
  try {
    const item = await prisma.navigationItem.findUnique({
      where: { id },
      include: {
        children: {
          include: { children: true },
        },
      },
    });
    if (!item) {
      return { success: false, error: "Menu tidak ditemukan." };
    }

    const normPath = normalizeSlug(item.path);
    if (!normPath) {
      return { success: false, error: "Jalur menu tidak valid untuk penghapusan halaman." };
    }

    const page = await prisma.dynamicPage.findFirst({
      where: {
        OR: [
          { slug: normPath },
          { slug: item.path.replace(/^\/+/, "") },
        ],
      },
      select: { id: true, title: true, slug: true },
    });

    if (!page) {
      return {
        success: false,
        error: "Halaman dinamis terkait tidak ditemukan di basis data. Silakan pilih 'Hapus Menu Saja'.",
      };
    }

    const descendantIds = new Set<string>();
    for (const child of item.children || []) {
      descendantIds.add(child.id);
      for (const grandChild of child.children || []) {
        descendantIds.add(grandChild.id);
      }
    }

    const referencingNavs = await prisma.navigationItem.findMany({
      where: {
        OR: [
          { path: item.path },
          { path: `/${page.slug}` },
          { path: page.slug },
        ],
        id: { not: id },
      },
      select: { id: true, title: true, parentId: true },
    });

    const externalRefs = referencingNavs.filter((nav) => !descendantIds.has(nav.id));
    if (externalRefs.length > 0) {
      return {
        success: false,
        error: `Halaman "${page.title}" tidak dapat dihapus karena masih digunakan oleh menu lain: "${externalRefs[0].title}". Silakan pilih "Hapus Menu Saja".`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.navigationItem.delete({ where: { id } });
      await tx.dynamicPage.delete({ where: { id: page.id } });
    });

    try {
      revalidatePath("/", "layout");
      revalidatePath("/babel-and-adt/navigation");
      revalidatePath("/babel-and-adt/pages");
      revalidatePath(`/${page.slug}`);
    } catch {
      // Ignore in non-request environments
    }

    return {
      success: true,
      message: `Menu dan halaman "${page.title}" berhasil dihapus.`,
      data: true,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus menu dan halaman dinamis.",
    };
  }
}

export function safeNavigationRevalidate(): void {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/babel-and-adt/navigation");
  } catch {
    // Ignore in non-request environments
  }
}

