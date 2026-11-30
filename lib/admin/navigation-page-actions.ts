"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  checkRouteCollision,
  isValidSlugFormat,
} from "@/lib/security/reserved-routes";
import {
  type ActionResult,
  type CreateNavigationWithPageInput,
  type CreateNavigationWithPageResult,
  formatNavigationData,
} from "./navigation-types";
import { generateAutoSlug } from "./navigation-slug-helper";
import { verifyActiveAdmin, safeRevalidate } from "./dynamic-page-helpers";
import {
  executeCreateNavigationWithPageTx,
  createDropdownOnlyNav,
  createCustomUrlNav,
  executeConnectExistingPageNav,
} from "./navigation-page-tx";
import { buildSinglePageLookup } from "./navigation-integrated-helpers";
import {
  validateParentDepth,
  validateIconForLevel,
} from "./navigation-hierarchy-helper";

export async function createNavigationWithPageAction(
  input: CreateNavigationWithPageInput
): Promise<ActionResult<CreateNavigationWithPageResult>> {
  try {
    await verifyActiveAdmin();

    const title = input.title?.trim();
    if (!title) {
      return { success: false, error: "Judul menu tidak boleh kosong." };
    }

    let parentRecord: {
      id: string;
      title: string;
      path: string;
      parentId: string | null;
      parent?: { id: string; title: string; path: string; parentId: string | null } | null;
    } | null = null;
    let parentDepth = 1;

    if (input.parentId) {
      const depthCheck = await validateParentDepth(input.parentId);
      if (!depthCheck.isValid) {
        return { success: false, error: depthCheck.error };
      }
      parentDepth = depthCheck.depth;
      parentRecord = await prisma.navigationItem.findUnique({
        where: { id: input.parentId },
        select: {
          id: true,
          title: true,
          path: true,
          parentId: true,
          parent: {
            select: { id: true, title: true, path: true, parentId: true },
          },
        },
      });
      if (!parentRecord) {
        return { success: false, error: "Menu induk tidak ditemukan." };
      }
    }

    const isRoot = !parentRecord;
    const iconCheck = validateIconForLevel(input.iconName, isRoot);
    if (!iconCheck.isValid) {
      return { success: false, error: iconCheck.error };
    }
    const finalIconName = iconCheck.iconName;

    if (input.destinationType === "DROPDOWN_ONLY") {
      if (parentDepth >= 3) {
        return {
          success: false,
          error: "Batas hierarki: Sub-submenu (Tingkat 3) tidak dapat dijadikan menu dropdown induk.",
        };
      }
      const created = await createDropdownOnlyNav(
        title,
        finalIconName,
        input.sortOrder,
        input.isActive,
        parentRecord ? parentRecord.id : null
      );
      safeRevalidate();
      return {
        success: true,
        message: parentRecord ? "Submenu dropdown induk berhasil dibuat." : "Menu dropdown induk berhasil dibuat.",
        data: { navigationItem: formatNavigationData(created), destinationType: "DROPDOWN_ONLY" },
      };
    }

    if (input.destinationType === "CUSTOM_URL") {
      const customUrl = input.customUrl?.trim();
      if (!customUrl) {
        return { success: false, error: "Tautan URL kustom wajib diisi." };
      }
      if (customUrl.startsWith("/")) {
        const pathSlug = customUrl.replace(/^\/+/, "");
        const collision = checkRouteCollision(pathSlug);
        if (collision.isBlocked) {
          return {
            success: false,
            error: collision.reason || `Jalur "${customUrl}" bertabrakan dengan rute sistem yang dilindungi.`,
          };
        }
      }

      const created = await createCustomUrlNav(
        title,
        customUrl,
        parentRecord ? parentRecord.id : null,
        input.target,
        finalIconName,
        input.sortOrder,
        input.isActive
      );
      safeRevalidate();
      return {
        success: true,
        message: "Menu tautan kustom berhasil dibuat.",
        data: { navigationItem: formatNavigationData(created), destinationType: "CUSTOM_URL" },
      };
    }

    if (input.destinationType === "EXISTING_PAGE") {
      const pageSlug = input.existingPageSlug?.trim().replace(/^\/+|\/+$/g, "");
      if (!pageSlug) {
        return { success: false, error: "Pilih halaman website yang ingin dihubungkan." };
      }

      const page = await prisma.dynamicPage.findUnique({
        where: { slug: pageSlug },
        select: { id: true, slug: true, title: true, template: true, isPublished: true },
      });
      if (!page) {
        return { success: false, error: `Halaman website dengan slug "${pageSlug}" tidak ditemukan.` };
      }

      const connectRes = await executeConnectExistingPageNav({
        title,
        pageSlug,
        parentId: parentRecord ? parentRecord.id : null,
        target: input.target,
        iconName: finalIconName,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      });
      if (!connectRes.success) {
        return { success: false, error: connectRes.error };
      }
      safeRevalidate();
      return {
        success: true,
        message: "Menu berhasil dihubungkan ke Halaman Website.",
        data: {
          navigationItem: formatNavigationData(connectRes.created, buildSinglePageLookup(page)),
          createdPageId: page.id,
          createdPageSlug: page.slug,
          destinationType: "EXISTING_PAGE",
        },
      };
    }

    // NEW_PAGE
    const slug = generateAutoSlug(title, parentRecord);
    if (!slug || !isValidSlugFormat(slug)) {
      return { success: false, error: `Format URL otomatis "${slug}" tidak valid.` };
    }

    const collision = checkRouteCollision(slug);
    if (collision.isBlocked) {
      return {
        success: false,
        error: collision.reason || `Jalur "/${slug}" bertabrakan dengan rute sistem yang dilindungi.`,
      };
    }

    const existingPage = await prisma.dynamicPage.findUnique({
      where: { slug },
      select: { id: true, title: true, slug: true, template: true, isPublished: true },
    });
    if (existingPage) {
      const connectRes = await executeConnectExistingPageNav({
        title,
        pageSlug: existingPage.slug,
        parentId: parentRecord ? parentRecord.id : null,
        target: input.target,
        iconName: finalIconName,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      });
      if (!connectRes.success) {
        return { success: false, error: connectRes.error };
      }
      safeRevalidate();
      return {
        success: true,
        message: `Menu berhasil dibuat dan dihubungkan ke halaman "${existingPage.title}" yang sudah ada.`,
        data: {
          navigationItem: formatNavigationData(connectRes.created, buildSinglePageLookup(existingPage)),
          createdPageId: existingPage.id,
          createdPageSlug: existingPage.slug,
          destinationType: "EXISTING_PAGE",
        },
      };
    }

    const existingNav = await prisma.navigationItem.findFirst({
      where: { path: `/${slug}` },
      select: { id: true, title: true },
    });
    if (existingNav) {
      return {
        success: false,
        error: `Jalur "/${slug}" sudah digunakan oleh menu "${existingNav.title}".`,
      };
    }

    const { navItem, pageItem } = await executeCreateNavigationWithPageTx({
      title,
      slug,
      template: input.template || "GENERAL",
      category: input.category,
      iconName: finalIconName,
      target: input.target,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
      parentId: parentRecord ? parentRecord.id : null,
    });

    safeRevalidate();
    return {
      success: true,
      message: "Menu dan Halaman Website (Draf) berhasil dibuat.",
      data: {
        navigationItem: formatNavigationData(navItem, buildSinglePageLookup(pageItem)),
        createdPageId: pageItem.id,
        createdPageSlug: pageItem.slug,
        destinationType: "NEW_PAGE",
      },
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2021") {
      return {
        success: false,
        error: "Tabel DynamicPage belum siap di basis data. Jalankan migrasi terlebih dahulu sebelum membuat halaman baru.",
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal membuat menu dan halaman website.",
    };
  }
}
