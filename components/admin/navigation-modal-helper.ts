import type {
  NavigationItemData,
  CreateNavigationWithPageInput,
  UpdateNavigationItemInput,
  NavigationDestinationType,
} from "@/lib/admin/navigation-types";
import type { PageTemplate } from "@/lib/admin/dynamic-page-types";
import { sanitizeNavIconName } from "@/lib/security/navigation-icons";

export interface NavigationParentOption {
  readonly id: string;
  readonly label: string;
  readonly level: 1 | 2;
  readonly rawItem: NavigationItemData;
}

export function getAvailableParentOptions(
  items: readonly NavigationItemData[],
  editingItem?: NavigationItemData | null
): readonly NavigationParentOption[] {
  const options: NavigationParentOption[] = [];
  const editingId = editingItem?.id;
  const hasChildren = Boolean(editingItem?.children && editingItem.children.length > 0);
  const hasGrandchildren = Boolean(
    editingItem?.children?.some((c) => c.children && c.children.length > 0)
  );

  // If item has grandchildren (height 2), it cannot have any parent (must remain Level 1)
  if (hasGrandchildren) {
    return options;
  }

  for (const p of items) {
    if (editingId && p.id === editingId) {
      continue;
    }
    options.push({
      id: p.id,
      label: p.title,
      level: 1,
      rawItem: p,
    });

    // If item has children, it cannot become Level 3 (its children would become Level 4)
    if (hasChildren) {
      continue;
    }

    for (const sub of p.children || []) {
      if (editingId && sub.id === editingId) {
        continue;
      }
      options.push({
        id: sub.id,
        label: `${p.title} → ${sub.title}`,
        level: 2,
        rawItem: sub,
      });
      // Level 3 items are omitted as Level 4 is forbidden
    }
  }

  return options;
}

export function findParentInTree(
  items: readonly NavigationItemData[],
  parentId: string
): { item: NavigationItemData; parent?: NavigationItemData } | null {
  if (!parentId) return null;
  for (const p of items) {
    if (p.id === parentId) return { item: p };
    for (const sub of p.children || []) {
      if (sub.id === parentId) return { item: sub, parent: p };
    }
  }
  return null;
}

export interface BuildPayloadParams {
  readonly isEditMode: boolean;
  readonly initialData?: NavigationItemData | null;
  readonly title: string;
  readonly path: string;
  readonly parentId: string;
  readonly target: "_self" | "_blank";
  readonly sortOrder: number;
  readonly isActive: boolean;
  readonly iconName?: string | null;
  readonly destinationType: NavigationDestinationType;
  readonly pageTemplate: PageTemplate;
  readonly existingPageSlug: string;
  readonly customUrl: string;
  readonly previewPath: string;
}

export type BuildPayloadResult =
  | { readonly success: true; readonly payload: UpdateNavigationItemInput | CreateNavigationWithPageInput }
  | { readonly success: false; readonly error: string };

export function validateAndBuildNavPayload(params: BuildPayloadParams): BuildPayloadResult {
  const cleanTitle = params.title.trim();
  if (!cleanTitle) {
    return { success: false, error: "Judul menu wajib diisi." };
  }

  // Enforce Level 1 icons only: Level 2 & 3 must have null iconName
  const resolvedIconName = params.parentId ? null : sanitizeNavIconName(params.iconName);

  if (params.isEditMode && params.initialData) {
    const cleanPath = params.path.trim();
    if (!cleanPath) {
      return { success: false, error: "Jalur / URL tautan wajib diisi." };
    }
    return {
      success: true,
      payload: {
        id: params.initialData.id,
        title: cleanTitle,
        path: cleanPath,
        target: params.target,
        parentId: params.parentId || null,
        iconName: resolvedIconName,
        sortOrder: Number(params.sortOrder) || 0,
        isActive: params.isActive,
      },
    };
  }

  if (params.destinationType === "NEW_PAGE" && !params.previewPath) {
    return { success: false, error: "Judul menu harus mengandung karakter yang dapat dijadikan URL." };
  }
  if (params.destinationType === "EXISTING_PAGE" && !params.existingPageSlug) {
    return { success: false, error: "Silakan pilih salah satu halaman website yang terdaftar." };
  }
  if (params.destinationType === "CUSTOM_URL" && !params.customUrl.trim()) {
    return { success: false, error: "Jalur / URL kustom wajib diisi." };
  }

  return {
    success: true,
    payload: {
      title: cleanTitle,
      parentId: params.parentId || null,
      destinationType: params.destinationType,
      template: params.destinationType === "NEW_PAGE" ? params.pageTemplate : undefined,
      existingPageSlug: params.destinationType === "EXISTING_PAGE" ? params.existingPageSlug : undefined,
      customUrl: params.destinationType === "CUSTOM_URL" ? params.customUrl.trim() : undefined,
      target: params.destinationType === "DROPDOWN_ONLY" ? "_self" : params.target,
      iconName: resolvedIconName,
      sortOrder: Number(params.sortOrder) || 0,
      isActive: params.isActive,
    },
  };
}
