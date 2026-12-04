// lib/public/dynamic-pages.ts
// Public loader for published dynamic CMS pages

import { prisma } from "@/lib/prisma";
import { normalizeSlug, isReservedSlug } from "@/lib/security/reserved-routes";
import { parseArticleContent, sanitizeNewsHtml } from "@/lib/security";
import type { DynamicPageTemplate } from "@/lib/admin/dynamic-page-types";

export interface PublicDynamicPage {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: DynamicPageTemplate;
  readonly category: string | null;
  readonly excerpt: string | null;
  readonly rawContent: string;
  readonly sanitizedHtml: string;
  readonly isRichText: boolean;
  readonly isSupported: boolean;
  readonly customDataJson: Record<string, unknown>;
  readonly coverImagePath: string | null;
  readonly coverImageAlt: string | null;
  readonly metaTitle: string | null;
  readonly metaDescription: string | null;
  readonly publishedAt: string | null;
  readonly views: number;
}

export async function getPublicDynamicPageBySlug(
  rawSlug: string
): Promise<PublicDynamicPage | null> {
  const normalizedSlug = normalizeSlug(rawSlug);
  if (!normalizedSlug || isReservedSlug(normalizedSlug)) {
    return null;
  }

  try {
    const page = await prisma.dynamicPage.findUnique({
      where: {
        slug: normalizedSlug,
        isPublished: true,
      },
    });

    if (!page) {
      return null;
    }

    // Process content format (Tiptap v1 HTML vs legacy plain text)
    const parsed = parseArticleContent(page.content);
    const sanitizedHtml = parsed.isRichText && parsed.isSupported
      ? sanitizeNewsHtml(parsed.body)
      : "";

    // Parse customData safely
    let customDataJson: Record<string, unknown> = {};
    if (page.customData) {
      try {
        const parsedData = JSON.parse(page.customData);
        if (typeof parsedData === "object" && parsedData !== null && !Array.isArray(parsedData)) {
          customDataJson = parsedData as Record<string, unknown>;
        }
      } catch {
        customDataJson = {};
      }
    }

    // Increment view count asynchronously in background
    prisma.dynamicPage
      .update({
        where: { id: page.id },
        data: { views: { increment: 1 } },
      })
      .catch(() => {
        // Silently ignore view counter increments on failure
      });

    return {
      id: page.id,
      title: page.title,
      slug: page.slug,
      template: page.template as DynamicPageTemplate,
      category: page.category?.trim() || null,
      excerpt: page.excerpt?.trim() || null,
      rawContent: page.content,
      sanitizedHtml,
      isRichText: parsed.isRichText,
      isSupported: parsed.isSupported,
      customDataJson,
      coverImagePath: page.coverImagePath?.trim() || null,
      coverImageAlt: page.coverImageAlt?.trim() || null,
      metaTitle: page.metaTitle?.trim() || null,
      metaDescription: page.metaDescription?.trim() || null,
      publishedAt: page.publishedAt ? page.publishedAt.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }) : null,
      views: page.views,
    };
  } catch {
    // Fail safe if table does not exist yet (P2021) or query fails
    return null;
  }
}
