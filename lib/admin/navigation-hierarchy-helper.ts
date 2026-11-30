// lib/admin/navigation-hierarchy-helper.ts
// Hierarchy depth, cycle prevention, and icon level rules for Navigation

import { prisma } from "@/lib/prisma";
import { isValidNavIconName, sanitizeNavIconName } from "@/lib/security/navigation-icons";

export interface ParentDepthValidationResult {
  readonly isValid: boolean;
  readonly depth: number;
  readonly parentId: string | null;
  readonly error?: string;
}

export async function validateParentDepth(
  parentId?: string | null
): Promise<ParentDepthValidationResult> {
  if (!parentId) {
    return { isValid: true, depth: 1, parentId: null };
  }

  const parent = await prisma.navigationItem.findUnique({
    where: { id: parentId },
    select: {
      id: true,
      parentId: true,
      parent: {
        select: {
          id: true,
          parentId: true,
        },
      },
    },
  });

  if (!parent) {
    return { isValid: false, depth: 0, parentId: null, error: "Menu induk tidak ditemukan." };
  }

  // Parent has no parent -> Parent is Level 1 -> New item is Level 2
  if (!parent.parentId) {
    return { isValid: true, depth: 2, parentId: parent.id };
  }

  // Parent has a parent, but grandparent has no parent -> Parent is Level 2 -> New item is Level 3
  if (!parent.parent?.parentId) {
    return { isValid: true, depth: 3, parentId: parent.id };
  }

  // Grandparent has a parent -> Parent is Level 3 -> New item would be Level 4 (Rejected)
  return {
    isValid: false,
    depth: 4,
    parentId: parent.id,
    error: "Batas hierarki: Maksimal 3 tingkat navigasi (Menu Utama → Submenu → Sub-submenu).",
  };
}

export interface MoveValidationResult {
  readonly isValid: boolean;
  readonly newParentId: string | null;
  readonly error?: string;
}

export async function validateMoveNavigation(
  itemId: string,
  targetParentId?: string | null
): Promise<MoveValidationResult> {
  if (!targetParentId) {
    return { isValid: true, newParentId: null };
  }

  if (targetParentId === itemId) {
    return {
      isValid: false,
      newParentId: null,
      error: "Menu tidak dapat menjadi induk bagi dirinya sendiri.",
    };
  }

  const item = await prisma.navigationItem.findUnique({
    where: { id: itemId },
    include: {
      children: {
        include: {
          children: true,
        },
      },
    },
  });

  if (!item) {
    return { isValid: false, newParentId: null, error: "Menu tidak ditemukan." };
  }

  // Cycle check: collect all descendants of item
  const descendantIds = new Set<string>();
  for (const child of item.children || []) {
    descendantIds.add(child.id);
    for (const grand of child.children || []) {
      descendantIds.add(grand.id);
    }
  }

  if (descendantIds.has(targetParentId)) {
    return {
      isValid: false,
      newParentId: null,
      error: "Menu tidak dapat dipindahkan ke dalam submenunya sendiri.",
    };
  }

  // Subtree height of the item being moved
  let subtreeHeight = 1;
  const hasGrandchildren = (item.children || []).some(
    (c) => c.children && c.children.length > 0
  );
  if (hasGrandchildren) {
    subtreeHeight = 3;
  } else if ((item.children || []).length > 0) {
    subtreeHeight = 2;
  }

  // Depth of target parent
  const parentValidation = await validateParentDepth(targetParentId);
  if (!parentValidation.isValid) {
    return {
      isValid: false,
      newParentId: null,
      error: parentValidation.error || "Menu induk tujuan tidak valid.",
    };
  }

  const targetParentDepth = parentValidation.depth - 1; // Level of target parent (1 or 2)
  if (targetParentDepth + subtreeHeight > 3) {
    return {
      isValid: false,
      newParentId: null,
      error:
        "Batas hierarki: Pemindahan menu ini akan melebihi batas maksimal 3 tingkat navigasi.",
    };
  }

  return { isValid: true, newParentId: targetParentId };
}

export interface IconLevelValidationResult {
  readonly isValid: boolean;
  readonly iconName: string | null;
  readonly error?: string;
}

export function validateIconForLevel(
  iconName: string | null | undefined,
  isRootLevel: boolean
): IconLevelValidationResult {
  // Level 2 and Level 3 MUST have iconName === null
  if (!isRootLevel) {
    return { isValid: true, iconName: null };
  }

  if (!iconName || !iconName.trim() || iconName.trim().toLowerCase() === "none") {
    return { isValid: true, iconName: null };
  }

  const trimmed = iconName.trim();
  if (!isValidNavIconName(trimmed)) {
    return {
      isValid: false,
      iconName: null,
      error: "Nama ikon navigasi tidak valid. Pilih dari daftar ikon yang tersedia.",
    };
  }

  return { isValid: true, iconName: sanitizeNavIconName(trimmed) };
}
