// lib/admin/navigation-types.ts
// Data contracts for Navigation Menu & Submenu management

import type { DynamicPageTemplate } from "./dynamic-page-types";
import { isExactStaticRoute, normalizeSlug } from "@/lib/security/reserved-routes";

export type NavigationDestinationType =
  | "NEW_PAGE"
  | "EXISTING_PAGE"
  | "DROPDOWN_ONLY"
  | "CUSTOM_URL";

export type NavigationDestinationKind =
  | "DYNAMIC_PAGE"
  | "STATIC_PAGE"
  | "DROPDOWN_ONLY"
  | "EXTERNAL_LINK"
  | "CUSTOM_INTERNAL";

export interface DynamicPageBasicInfo {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: DynamicPageTemplate;
  readonly isPublished: boolean;
}

export function classifyNavigationDestination(
  path: string,
  pageInfo?: DynamicPageBasicInfo | null
): NavigationDestinationKind {
  const trimmed = (path || "").trim();
  if (!trimmed || trimmed === "#") {
    return "DROPDOWN_ONLY";
  }
  if (/^https?:\/\/|^\/\//i.test(trimmed)) {
    return "EXTERNAL_LINK";
  }
  if (pageInfo) {
    return "DYNAMIC_PAGE";
  }
  if (isExactStaticRoute(trimmed)) {
    return "STATIC_PAGE";
  }
  return "CUSTOM_INTERNAL";
}

export interface ActionResult<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface NavigationItemData {
  readonly id: string;
  readonly title: string;
  readonly path: string;
  readonly iconName: string | null;
  readonly target: string;
  readonly sortOrder: number;
  readonly isActive: boolean;
  readonly parentId: string | null;
  readonly children: readonly NavigationItemData[];
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly destinationKind: NavigationDestinationKind;
  readonly pageInfo: DynamicPageBasicInfo | null;
}

export interface CreateNavigationItemInput {
  title: string;
  path: string;
  iconName?: string | null;
  target?: "_self" | "_blank";
  sortOrder?: number;
  isActive?: boolean;
  parentId?: string | null;
}

export interface CreateNavigationWithPageInput {
  title: string;
  destinationType: NavigationDestinationType;
  parentId?: string | null;
  template?: DynamicPageTemplate;
  category?: string | null;
  existingPageSlug?: string | null;
  customUrl?: string | null;
  target?: "_self" | "_blank";
  iconName?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CreateNavigationWithPageResult {
  navigationItem: NavigationItemData;
  createdPageId?: string | null;
  createdPageSlug?: string | null;
  destinationType: NavigationDestinationType;
}

export interface UpdateNavigationItemInput {
  id: string;
  title?: string;
  path?: string;
  iconName?: string | null;
  target?: "_self" | "_blank";
  sortOrder?: number;
  isActive?: boolean;
  parentId?: string | null;
}

export interface ReorderNavigationItemInput {
  id: string;
  sortOrder: number;
  parentId?: string | null;
}

export interface RawNavigationRow {
  id: string;
  title: string;
  path: string;
  iconName: string | null;
  target: string;
  sortOrder: number;
  isActive: boolean;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  children?: RawNavigationRow[];
}

export function formatNavigationData(
  row: RawNavigationRow,
  pageLookup?: ReadonlyMap<string, DynamicPageBasicInfo>
): NavigationItemData {
  const normPath = normalizeSlug(row.path);
  const pageInfo = pageLookup?.get(normPath) ?? null;
  const destinationKind = classifyNavigationDestination(row.path, pageInfo);

  return {
    id: row.id,
    title: row.title,
    path: row.path,
    iconName: row.iconName,
    target: row.target,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    parentId: row.parentId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    destinationKind,
    pageInfo,
    children: (row.children || []).map((c) => formatNavigationData(c, pageLookup)),
  };
}
