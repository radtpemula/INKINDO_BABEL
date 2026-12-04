// lib/admin/dynamic-page-helpers.ts
// Shared helpers and error mappers for Dynamic Page actions

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/security/reserved-routes";
import {
  findInvalidOrganizationMemberPhotoError,
  isValidMemberPhotoUrl,
} from "@/lib/security/image-path";
import { getCurrentAdmin, type AuthenticatedAdmin } from "@/lib/auth/server";
import { sanitizeNewsHtml } from "@/lib/security/content-sanitizer";
import {
  CONTENT_MARKER_V1_HTML,
  encodeArticleContent,
  parseArticleContent,
} from "@/lib/security/content-format";
import type { ActionResult } from "./navigation-types";
import type {
  CreateDynamicPageInput,
  DynamicPageItem,
  DynamicPageTemplate,
} from "./dynamic-page-types";

export const VALID_TEMPLATES: readonly DynamicPageTemplate[] = [
  "ABOUT",
  "ORGANIZATION",
  "ARTICLE",
  "SERVICES",
  "GENERAL",
];

export async function verifyActiveAdmin(): Promise<AuthenticatedAdmin> {
  const auth = await getCurrentAdmin();
  if (!auth.success || !auth.user.isActive) {
    throw new Error("Akses ditolak: Sesi administrator tidak valid atau akun dinonaktifkan.");
  }
  return auth.user;
}

export function safeRevalidate(slug?: string): void {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/babel-and-adt/pages");
    revalidatePath("/babel-and-adt/navigation");
    if (slug) {
      revalidatePath(`/${slug}`);
    }
  } catch {
    // Ignore in non-request environments
  }
}

export function handlePrismaError(err: unknown, defaultMsg: string): ActionResult<never> {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2021") {
      return {
        success: false,
        error: "Tabel DynamicPage belum dimigrasikan pada basis data aktif. Persetujuan migrasi diperlukan.",
      };
    }
    if (err.code === "P2002") {
      return {
        success: false,
        error: "Slug halaman sudah digunakan. Silakan gunakan slug lain.",
      };
    }
  }
  return {
    success: false,
    error: err instanceof Error ? err.message : defaultMsg,
  };
}

export function sanitizeAndEncodeContent(rawContent: string): string {
  const trimmed = rawContent.trim();
  const parsed = parseArticleContent(trimmed);
  const cleanBody = sanitizeNewsHtml(parsed.isRichText ? parsed.body : trimmed);
  return encodeArticleContent(cleanBody, CONTENT_MARKER_V1_HTML);
}

export function mapPageItem(row: {
  id: string;
  title: string;
  slug: string;
  template: string;
  category: string | null;
  excerpt: string | null;
  content: string;
  customData: string | null;
  coverImagePath: string | null;
  coverImageAlt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isPublished: boolean;
  publishedAt: Date | null;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}): DynamicPageItem {
  return {
    ...row,
    template: row.template as DynamicPageTemplate,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function validateCustomDataJson(
  raw?: string | null,
  template?: DynamicPageTemplate
): { valid: true; data: string | null } | { valid: false; error: string } {
  if (raw === undefined || raw === null || raw.trim() === "") {
    return { valid: true, data: null };
  }
  try {
    const parsed: unknown = JSON.parse(raw.trim());
    if (
      template === "ORGANIZATION" &&
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      const photoErr = findInvalidOrganizationMemberPhotoError(
        parsed as Record<string, unknown>
      );
      if (photoErr) {
        return { valid: false, error: photoErr };
      }
    }
    return { valid: true, data: raw.trim() };
  } catch {
    return { valid: false, error: "Format customData harus berupa JSON valid." };
  }
}

export async function getReferencingNavigationItems(
  slug: string
): Promise<readonly { id: string; title: string; path: string }[]> {
  const normalized = normalizeSlug(slug);
  const rows = await prisma.navigationItem.findMany({
    select: { id: true, title: true, path: true },
  });
  return rows.filter((r) => normalizeSlug(r.path) === normalized);
}

export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateOptionalCoverImagePath(
  coverImagePath: string | null | undefined
): { readonly valid: true } | { readonly valid: false; readonly error: string } {
  const normalized = normalizeOptionalText(coverImagePath);
  if (normalized === null) {
    return { valid: true };
  }
  if (!isValidMemberPhotoUrl(normalized)) {
    return {
      valid: false,
      error: "Jalur gambar sampul tidak valid. Gunakan path internal /uploads/... atau /images/... berformat .jpg, .jpeg, .png, atau .webp.",
    };
  }
  return { valid: true };
}

export function buildCreatePagePayload(params: {
  readonly title: string;
  readonly slug: string;
  readonly template: DynamicPageTemplate;
  readonly finalContent: string;
  readonly customData: string | null;
  readonly isPublished: boolean;
  readonly input: CreateDynamicPageInput;
}) {
  const { title, slug, template, finalContent, customData, isPublished, input } = params;
  return {
    title,
    slug,
    template,
    category: normalizeOptionalText(input.category),
    excerpt: normalizeOptionalText(input.excerpt),
    content: finalContent,
    customData,
    coverImagePath: normalizeOptionalText(input.coverImagePath),
    coverImageAlt: normalizeOptionalText(input.coverImageAlt),
    metaTitle: normalizeOptionalText(input.metaTitle),
    metaDescription: normalizeOptionalText(input.metaDescription),
    isPublished,
    publishedAt: isPublished ? new Date() : null,
  };
}

export function buildUpdatePagePayload(params: {
  readonly title: string;
  readonly finalSlug: string;
  readonly finalContent: string;
  readonly customData: string | null;
  readonly isPublished: boolean;
  readonly publishedAt: Date | null;
  readonly existing: {
    readonly template: string;
    readonly category: string | null;
    readonly excerpt: string | null;
    readonly coverImagePath: string | null;
    readonly coverImageAlt: string | null;
    readonly metaTitle: string | null;
    readonly metaDescription: string | null;
  };
  readonly input: Partial<CreateDynamicPageInput>;
}) {
  const { title, finalSlug, finalContent, customData, isPublished, publishedAt, existing, input } = params;
  return {
    title,
    slug: finalSlug,
    template: input.template && VALID_TEMPLATES.includes(input.template) ? input.template : existing.template,
    category: input.category !== undefined ? normalizeOptionalText(input.category) : existing.category,
    excerpt: input.excerpt !== undefined ? normalizeOptionalText(input.excerpt) : existing.excerpt,
    content: finalContent,
    customData,
    coverImagePath: input.coverImagePath !== undefined ? normalizeOptionalText(input.coverImagePath) : existing.coverImagePath,
    coverImageAlt: input.coverImageAlt !== undefined ? normalizeOptionalText(input.coverImageAlt) : existing.coverImageAlt,
    metaTitle: input.metaTitle !== undefined ? normalizeOptionalText(input.metaTitle) : existing.metaTitle,
    metaDescription: input.metaDescription !== undefined ? normalizeOptionalText(input.metaDescription) : existing.metaDescription,
    isPublished,
    publishedAt,
  };
}
