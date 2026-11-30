export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface AutoSlugParent {
  readonly title?: string | null;
  readonly path?: string | null;
  readonly parentId?: string | null;
  readonly parent?: {
    readonly title?: string | null;
    readonly path?: string | null;
  } | null;
}

function getSectionRoot(info?: { readonly title?: string | null; readonly path?: string | null } | null): string {
  if (!info) return "";
  const path = (info.path || "").trim();
  if (path && path.startsWith("/") && path !== "/" && path !== "#") {
    const segments = path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    if (segments.length > 0 && segments[0]) {
      return slugify(segments[0]);
    }
  }
  return info.title ? slugify(info.title) : "";
}

export function generateAutoSlug(
  title: string,
  parent?: AutoSlugParent | null
): string {
  const childSlug = slugify(title);
  if (!parent) {
    return childSlug;
  }

  const isLevel2Parent = Boolean(parent.parentId || parent.parent);

  if (isLevel2Parent) {
    const path = (parent.path || "").trim();
    const segments = path && path.startsWith("/") && path !== "/" && path !== "#"
      ? path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean)
      : [];

    let parentSlug = "";
    if (segments.length >= 2) {
      parentSlug = segments.slice(0, 2).map(slugify).join("/");
    } else {
      const grandparentSlug = getSectionRoot(parent.parent);
      const currentParentSlug = segments[0]
        ? slugify(segments[0])
        : (parent.title ? slugify(parent.title) : "");

      if (grandparentSlug && currentParentSlug) {
        parentSlug = `${grandparentSlug}/${currentParentSlug}`;
      } else if (grandparentSlug) {
        parentSlug = grandparentSlug;
      } else if (currentParentSlug) {
        parentSlug = currentParentSlug;
      }
    }

    return parentSlug ? `${parentSlug}/${childSlug}` : childSlug;
  }

  const parentSlug = getSectionRoot(parent);
  return parentSlug ? `${parentSlug}/${childSlug}` : childSlug;
}
