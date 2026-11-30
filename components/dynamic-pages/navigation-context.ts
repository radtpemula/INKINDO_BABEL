// components/dynamic-pages/navigation-context.ts
import type { NavItem, SubNavItem } from "@/data/landing";
import { normalizeNavigationPath } from "./AboutSidebarNav";

export interface BreadcrumbSegment {
  readonly label: string;
  readonly href: string | null;
  readonly target?: "_self" | "_blank";
  readonly isCurrent?: boolean;
}

export interface DynamicPageNavContext {
  readonly rootLabel: string | null;
  readonly breadcrumbs: readonly BreadcrumbSegment[];
  readonly matchedLevel: 1 | 2 | 3 | null;
}

function toLinkHref(rawHref: string | null | undefined): string | null {
  const normalized = normalizeNavigationPath(rawHref);
  if (!normalized || normalized === "#") {
    return null;
  }
  return rawHref?.trim() || normalized;
}

function buildFallbackBreadcrumbs(pageTitle: string): readonly BreadcrumbSegment[] {
  return [
    { label: "Beranda", href: "/" },
    { label: pageTitle, href: null, isCurrent: true },
  ];
}

function matchSubtree(
  root: NavItem,
  currentPath: string,
  pageTitle: string
): DynamicPageNavContext | null {
  const subItems: readonly SubNavItem[] = root.subItems ?? [];

  for (const sub of subItems) {
    const grandchildren = sub.subItems ?? [];
    for (const grandchild of grandchildren) {
      if (normalizeNavigationPath(grandchild.href) === currentPath) {
        return {
          rootLabel: root.label,
          matchedLevel: 3,
          breadcrumbs: [
            { label: "Beranda", href: "/" },
            { label: root.label, href: toLinkHref(root.href), target: root.target },
            { label: sub.label, href: toLinkHref(sub.href), target: sub.target },
            { label: pageTitle, href: null, isCurrent: true },
          ],
        };
      }
    }

    if (normalizeNavigationPath(sub.href) === currentPath) {
      return {
        rootLabel: root.label,
        matchedLevel: 2,
        breadcrumbs: [
          { label: "Beranda", href: "/" },
          { label: root.label, href: toLinkHref(root.href), target: root.target },
          { label: pageTitle, href: null, isCurrent: true },
        ],
      };
    }
  }

  if (normalizeNavigationPath(root.href) === currentPath) {
    return {
      rootLabel: root.label,
      matchedLevel: 1,
      breadcrumbs: [
        { label: "Beranda", href: "/" },
        { label: pageTitle, href: null, isCurrent: true },
      ],
    };
  }

  return null;
}

/**
 * Resolves hero Level-1 label and up to 3-level breadcrumb hierarchy from public navigation.
 * Deterministic rule: iterates `navItems` in sort order; within a matching root group,
 * prefers deeper hierarchical matches (Level 3 -> Level 2 -> Level 1) so parent context is preserved.
 */
export function resolveDynamicPageNavContext(
  navItems: readonly NavItem[] | undefined,
  pageSlug: string,
  pageTitle: string
): DynamicPageNavContext {
  const fallback: DynamicPageNavContext = {
    rootLabel: null,
    breadcrumbs: buildFallbackBreadcrumbs(pageTitle),
    matchedLevel: null,
  };

  if (!navItems || navItems.length === 0) {
    return fallback;
  }

  const currentPath = normalizeNavigationPath(pageSlug);
  if (!currentPath || currentPath === "#") {
    return fallback;
  }

  for (const root of navItems) {
    const matched = matchSubtree(root, currentPath, pageTitle);
    if (matched) {
      return matched;
    }
  }

  return fallback;
}
