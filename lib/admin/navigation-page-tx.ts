import { prisma } from "@/lib/prisma";
import {
  encodeArticleContent,
  CONTENT_MARKER_V1_HTML,
} from "@/lib/security/content-format";
import type { DynamicPageTemplate } from "./dynamic-page-types";

export interface CreateNavigationWithPageTxParams {
  readonly title: string;
  readonly slug: string;
  readonly template: DynamicPageTemplate;
  readonly category?: string | null;
  readonly iconName?: string | null;
  readonly target?: "_self" | "_blank";
  readonly sortOrder?: number;
  readonly isActive?: boolean;
  readonly parentId?: string | null;
}

export async function resolveNextSortOrder(
  parentId?: string | null,
  requestedOrder?: number
): Promise<number> {
  if (requestedOrder !== undefined) {
    return requestedOrder;
  }
  const maxOrder = await prisma.navigationItem.aggregate({
    where: { parentId: parentId || null },
    _max: { sortOrder: true },
  });
  return (maxOrder._max.sortOrder ?? -1) + 1;
}

export async function executeCreateNavigationWithPageTx(
  params: CreateNavigationWithPageTxParams
) {
  return prisma.$transaction(async (tx) => {
    const maxOrder = await tx.navigationItem.aggregate({
      where: { parentId: params.parentId || null },
      _max: { sortOrder: true },
    });
    const sortOrder =
      params.sortOrder ?? ((maxOrder._max.sortOrder ?? -1) + 1);

    const createdPage = await tx.dynamicPage.create({
      data: {
        title: params.title,
        slug: params.slug,
        template: params.template,
        category: params.category ? params.category.trim() : null,
        excerpt: `Draf konten untuk halaman ${params.title}.`,
        content: encodeArticleContent(
          `<p>Halaman ini sedang dalam tahap penyusunan draf konten.</p>`,
          CONTENT_MARKER_V1_HTML
        ),
        customData: null,
        coverImagePath: null,
        coverImageAlt: null,
        metaTitle: params.title,
        metaDescription: `Halaman resmi ${params.title} - INKINDO Kepulauan Bangka Belitung`,
        isPublished: false,
        publishedAt: null,
      },
    });

    const createdNav = await tx.navigationItem.create({
      data: {
        title: params.title,
        path: `/${params.slug}`,
        iconName: params.parentId ? null : (params.iconName?.trim() || null),
        target: params.target === "_blank" ? "_blank" : "_self",
        sortOrder,
        isActive: params.isActive !== undefined ? Boolean(params.isActive) : true,
        parentId: params.parentId || null,
      },
    });

    return { navItem: createdNav, pageItem: createdPage };
  });
}

export async function createDropdownOnlyNav(
  title: string,
  iconName?: string | null,
  sortOrderParam?: number,
  isActiveParam?: boolean,
  parentId?: string | null
) {
  const sortOrder = await resolveNextSortOrder(parentId, sortOrderParam);
  return prisma.navigationItem.create({
    data: {
      title,
      path: "#",
      iconName: parentId ? null : (iconName?.trim() || null),
      target: "_self",
      sortOrder,
      isActive: isActiveParam !== undefined ? Boolean(isActiveParam) : true,
      parentId: parentId || null,
    },
  });
}

export async function createCustomUrlNav(
  title: string,
  customUrl: string,
  parentId?: string | null,
  targetParam?: "_self" | "_blank",
  iconName?: string | null,
  sortOrderParam?: number,
  isActiveParam?: boolean
) {
  const sortOrder = await resolveNextSortOrder(parentId, sortOrderParam);
  return prisma.navigationItem.create({
    data: {
      title,
      path: customUrl,
      iconName: parentId ? null : (iconName?.trim() || null),
      target: targetParam || (customUrl.startsWith("http") ? "_blank" : "_self"),
      sortOrder,
      isActive: isActiveParam !== undefined ? Boolean(isActiveParam) : true,
      parentId: parentId || null,
    },
  });
}

export async function createExistingPageNav(
  title: string,
  pageSlug: string,
  parentId?: string | null,
  targetParam?: "_self" | "_blank",
  iconName?: string | null,
  sortOrderParam?: number,
  isActiveParam?: boolean
) {
  const sortOrder = await resolveNextSortOrder(parentId, sortOrderParam);
  return prisma.navigationItem.create({
    data: {
      title,
      path: `/${pageSlug}`,
      iconName: parentId ? null : (iconName?.trim() || null),
      target: targetParam || "_self",
      sortOrder,
      isActive: isActiveParam !== undefined ? Boolean(isActiveParam) : true,
      parentId: parentId || null,
    },
  });
}

export async function executeConnectExistingPageNav(params: {
  readonly title: string;
  readonly pageSlug: string;
  readonly parentId?: string | null;
  readonly target?: "_self" | "_blank";
  readonly iconName?: string | null;
  readonly sortOrder?: number;
  readonly isActive?: boolean;
}) {
  const existingNav = await prisma.navigationItem.findFirst({
    where: { path: `/${params.pageSlug}` },
    select: { id: true, title: true },
  });
  if (existingNav) {
    return {
      success: false as const,
      error: `Jalur "/${params.pageSlug}" sudah digunakan oleh menu "${existingNav.title}".`,
    };
  }

  const created = await createExistingPageNav(
    params.title,
    params.pageSlug,
    params.parentId,
    params.target,
    params.iconName,
    params.sortOrder,
    params.isActive
  );
  return { success: true as const, created };
}
