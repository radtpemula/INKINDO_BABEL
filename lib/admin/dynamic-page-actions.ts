// lib/admin/dynamic-page-actions.ts
// Server Actions for Dynamic Page management and template workflows

"use server";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  normalizeSlug,
  isReservedSlug,
  isValidSlugFormat,
} from "@/lib/security/reserved-routes";
import type { ActionResult } from "./navigation-types";
import type {
  DynamicPageItem,
  DynamicPageTemplate,
  CreateDynamicPageInput,
  UpdateDynamicPageInput,
  GetDynamicPagesOptions,
} from "./dynamic-page-types";
import { cleanupUnusedInlineImagesPostSave, cleanupArticleInlineImagesOnDelete } from "./news-inline-cleanup";
import {
  verifyActiveAdmin,
  safeRevalidate,
  handlePrismaError,
  sanitizeAndEncodeContent,
  mapPageItem,
  validateCustomDataJson,
  validateOptionalCoverImagePath,
  getReferencingNavigationItems,
  buildCreatePagePayload,
  buildUpdatePagePayload,
  VALID_TEMPLATES,
} from "./dynamic-page-helpers";

export async function getDynamicPagesAction(
  options: GetDynamicPagesOptions = {}
): Promise<ActionResult<DynamicPageItem[]>> {
  try {
    await verifyActiveAdmin();
    const q = options.search?.trim();
    const where: Prisma.DynamicPageWhereInput = {
      ...(options.template ? { template: options.template } : {}),
      ...(typeof options.isPublished === "boolean" ? { isPublished: options.isPublished } : {}),
      ...(q ? { OR: [{ title: { contains: q } }, { slug: { contains: q } }, { excerpt: { contains: q } }] } : {}),
    };

    const rows = await prisma.dynamicPage.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
    });

    return { success: true, data: rows.map(mapPageItem) };
  } catch (err) {
    return handlePrismaError(err, "Gagal memuat daftar halaman dinamis.");
  }
}

export async function getDynamicPageByIdAction(id: string): Promise<ActionResult<DynamicPageItem>> {
  try {
    await verifyActiveAdmin();
    const row = await prisma.dynamicPage.findUnique({ where: { id } });
    if (!row) {
      return { success: false, error: "Halaman tidak ditemukan." };
    }
    return { success: true, data: mapPageItem(row) };
  } catch (err) {
    return handlePrismaError(err, "Gagal memuat data halaman.");
  }
}

export async function createDynamicPageAction(
  input: CreateDynamicPageInput
): Promise<ActionResult<DynamicPageItem>> {
  try {
    await verifyActiveAdmin();
    const title = input.title?.trim();
    if (!title || title.length > 255) {
      return { success: false, error: "Judul halaman wajib diisi (maksimal 255 karakter)." };
    }

    const rawSlug = normalizeSlug(input.slug || title);
    if (!rawSlug) {
      return { success: false, error: "Slug halaman wajib diisi." };
    }
    if (!isValidSlugFormat(rawSlug)) {
      return { success: false, error: "Format slug tidak valid. Gunakan huruf kecil, angka, dan tanda hubung." };
    }
    if (isReservedSlug(rawSlug)) {
      return { success: false, error: `Slug "${rawSlug}" dilindungi oleh sistem dan tidak dapat digunakan.` };
    }

    const template: DynamicPageTemplate = VALID_TEMPLATES.includes(input.template as DynamicPageTemplate)
      ? (input.template as DynamicPageTemplate)
      : "GENERAL";

    const customDataRes = validateCustomDataJson(input.customData, template);
    if (!customDataRes.valid) {
      return { success: false, error: customDataRes.error };
    }
    const customData = customDataRes.data;

    const coverCheck = validateOptionalCoverImagePath(input.coverImagePath);
    if (!coverCheck.valid) {
      return { success: false, error: coverCheck.error };
    }

    const finalContent = sanitizeAndEncodeContent(input.content?.trim() || "");
    const isPublished = Boolean(input.isPublished);

    const created = await prisma.dynamicPage.create({
      data: buildCreatePagePayload({
        title,
        slug: rawSlug,
        template,
        finalContent,
        customData,
        isPublished,
        input,
      }),
    });

    await cleanupUnusedInlineImagesPostSave({
      newHtml: finalContent,
      sessionUploads: input.inlineUploads,
    });

    safeRevalidate(rawSlug);
    return {
      success: true,
      message: "Halaman dinamis berhasil dibuat.",
      data: mapPageItem(created),
    };
  } catch (err) {
    return handlePrismaError(err, "Gagal membuat halaman dinamis.");
  }
}

export async function updateDynamicPageAction(
  input: UpdateDynamicPageInput
): Promise<ActionResult<DynamicPageItem>> {
  try {
    await verifyActiveAdmin();
    if (!input.id) {
      return { success: false, error: "ID halaman tidak valid." };
    }

    const existing = await prisma.dynamicPage.findUnique({ where: { id: input.id } });
    if (!existing) {
      return { success: false, error: "Halaman tidak ditemukan." };
    }

    const title = input.title !== undefined ? input.title.trim() : existing.title;
    if (!title) {
      return { success: false, error: "Judul halaman tidak boleh kosong." };
    }

    let finalSlug = existing.slug;
    if (input.slug !== undefined) {
      const normalized = normalizeSlug(input.slug);
      if (!normalized) {
        return { success: false, error: "Slug tidak boleh kosong." };
      }
      if (!isValidSlugFormat(normalized)) {
        return { success: false, error: "Format slug tidak valid." };
      }
      if (normalized !== existing.slug && isReservedSlug(normalized)) {
        return { success: false, error: `Slug "${normalized}" dilindungi oleh sistem.` };
      }
      finalSlug = normalized;
    }

    const nextTemplate: DynamicPageTemplate =
      input.template && VALID_TEMPLATES.includes(input.template)
        ? input.template
        : (existing.template as DynamicPageTemplate);

    let customData = existing.customData;
    if (input.customData !== undefined) {
      const customDataRes = validateCustomDataJson(input.customData, nextTemplate);
      if (!customDataRes.valid) {
        return { success: false, error: customDataRes.error };
      }
      customData = customDataRes.data;
    } else if (nextTemplate === "ORGANIZATION" && existing.customData) {
      const customDataRes = validateCustomDataJson(existing.customData, nextTemplate);
      if (!customDataRes.valid) {
        return { success: false, error: customDataRes.error };
      }
    }

    if (input.coverImagePath !== undefined) {
      const coverCheck = validateOptionalCoverImagePath(input.coverImagePath);
      if (!coverCheck.valid) {
        return { success: false, error: coverCheck.error };
      }
    }

    const finalContent = input.content !== undefined
      ? sanitizeAndEncodeContent(input.content)
      : existing.content;

    const isPublished = input.isPublished !== undefined ? Boolean(input.isPublished) : existing.isPublished;
    let publishedAt = existing.publishedAt;
    if (isPublished && !existing.publishedAt) {
      publishedAt = new Date();
    } else if (!isPublished) {
      publishedAt = null;
    }

    const updated = await prisma.dynamicPage.update({
      where: { id: input.id },
      data: buildUpdatePagePayload({
        title,
        finalSlug,
        finalContent,
        customData,
        isPublished,
        publishedAt,
        existing,
        input,
      }),
    });

    if (input.content !== undefined || (input.inlineUploads && input.inlineUploads.length > 0)) {
      await cleanupUnusedInlineImagesPostSave({
        oldHtml: existing.content,
        newHtml: finalContent,
        sessionUploads: input.inlineUploads,
      });
    }

    safeRevalidate(finalSlug);
    if (existing.slug !== finalSlug) {
      safeRevalidate(existing.slug);
    }

    return {
      success: true,
      message: "Halaman dinamis berhasil diperbarui.",
      data: mapPageItem(updated),
    };
  } catch (err) {
    return handlePrismaError(err, "Gagal memperbarui halaman dinamis.");
  }
}

export async function deleteDynamicPageAction(id: string): Promise<ActionResult<boolean>> {
  try {
    await verifyActiveAdmin();
    if (!id) {
      return { success: false, error: "ID halaman tidak valid." };
    }

    const existing = await prisma.dynamicPage.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Halaman tidak ditemukan." };
    }

    await prisma.dynamicPage.delete({ where: { id } });
    await cleanupArticleInlineImagesOnDelete(existing.content);
    safeRevalidate(existing.slug);
    return { success: true, message: "Halaman dinamis berhasil dihapus.", data: true };
  } catch (err) {
    return handlePrismaError(err, "Gagal menghapus halaman dinamis.");
  }
}

export async function toggleDynamicPagePublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult<{ id: string; isPublished: boolean }>> {
  try {
    await verifyActiveAdmin();
    const updated = await prisma.dynamicPage.update({
      where: { id },
      data: {
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
      select: { id: true, isPublished: true, slug: true },
    });
    safeRevalidate(updated.slug);
    return { success: true, data: { id: updated.id, isPublished: updated.isPublished } };
  } catch (err) {
    return handlePrismaError(err, "Gagal mengubah status publikasi halaman.");
  }
}

export async function checkDynamicPageReferencesAction(
  id: string
): Promise<ActionResult<{ readonly referencingMenus: readonly { id: string; title: string; path: string }[] }>> {
  try {
    await verifyActiveAdmin();
    if (!id) return { success: false, error: "ID halaman tidak valid." };
    const page = await prisma.dynamicPage.findUnique({ where: { id }, select: { slug: true } });
    if (!page) return { success: false, error: "Halaman tidak ditemukan." };
    const referencingMenus = await getReferencingNavigationItems(page.slug);
    return { success: true, data: { referencingMenus } };
  } catch (err) {
    return handlePrismaError(err, "Gagal memeriksa referensi halaman.");
  }
}
