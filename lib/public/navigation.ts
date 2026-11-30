import { prisma } from "@/lib/prisma";
import type { NavItem, SubNavItem } from "@/data/landing";

function isDraftPath(path: string, draftSlugs: Set<string>): boolean {
  if (!path || path === "#" || /^https?:\/\/|^mailto:|^tel:/i.test(path)) {
    return false;
  }
  const slug = path.replace(/^\/+|\/+$/g, "").toLowerCase();
  return Boolean(slug && draftSlugs.has(slug));
}

export async function getPublicNavigation(): Promise<readonly NavItem[]> {
  try {
    const items = await prisma.navigationItem.findMany({
      where: {
        isActive: true,
        parentId: null,
      },
      orderBy: {
        sortOrder: "asc",
      },
      include: {
        children: {
          where: {
            isActive: true,
          },
          orderBy: {
            sortOrder: "asc",
          },
          include: {
            children: {
              where: {
                isActive: true,
              },
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },
      },
    });

    if (!items || items.length === 0) {
      return [];
    }

    let draftSlugs = new Set<string>();
    try {
      const draftPages = await prisma.dynamicPage.findMany({
        where: { isPublished: false },
        select: { slug: true },
      });
      draftSlugs = new Set(draftPages.map((p) => p.slug.trim().toLowerCase()));
    } catch {
      // Gracefully handle if DynamicPage table is not present
    }

    const publicItems: NavItem[] = [];

    for (const item of items) {
      const validSubItems: SubNavItem[] = [];

      for (const child of item.children || []) {
        const validGrandchildren: SubNavItem[] = (child.children || [])
          .filter((g) => !isDraftPath(g.path, draftSlugs))
          .map((g) => ({
            label: g.title,
            href: g.path,
            target: g.target === "_blank" ? ("_blank" as const) : ("_self" as const),
          }));

        const hasGrandchildren = validGrandchildren.length > 0;
        const isChildDraft = isDraftPath(child.path, draftSlugs);

        if ((child.path === "#" || !child.path) && !hasGrandchildren) {
          continue;
        }
        if (isChildDraft && !hasGrandchildren) {
          continue;
        }

        const childHref = isChildDraft && hasGrandchildren ? "#" : child.path;

        validSubItems.push({
          label: child.title,
          href: childHref,
          target: child.target === "_blank" ? ("_blank" as const) : ("_self" as const),
          subItems: hasGrandchildren ? validGrandchildren : undefined,
        });
      }

      const hasSubItems = validSubItems.length > 0;
      const isParentDraft = isDraftPath(item.path, draftSlugs);

      if ((item.path === "#" || !item.path) && !hasSubItems) {
        continue;
      }
      if (isParentDraft && !hasSubItems) {
        continue;
      }

      const href = isParentDraft && hasSubItems ? "#" : item.path;

      publicItems.push({
        label: item.title,
        href,
        target: item.target === "_blank" ? ("_blank" as const) : ("_self" as const),
        iconName: item.iconName || undefined,
        subItems: hasSubItems ? validSubItems : undefined,
      });
    }

    return publicItems;
  } catch {
    return [];
  }
}
