export function hasDangerousCharacters(path: string): boolean {
  return (
    path.includes("..") ||
    path.includes("\\") ||
    path.includes("//") ||
    path.includes("%") ||
    path.includes(":") ||
    path.includes("?") ||
    path.includes("#") ||
    path.includes("\0")
  );
}

export function normalizeLeadingSlash(path: string): string {
  const trimmed = path.trim();
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function isValidNewsUploadImagePath(src: string | null | undefined): boolean {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);
  return /^\/uploads\/news\/(?:inline\/)?[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    normalized
  );
}

export function isValidNewsCoverImagePath(src: string | null | undefined): boolean {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);
  return /^\/uploads\/news\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    normalized
  );
}

export function isValidNewsInlineImagePath(src: string | null | undefined): boolean {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);
  return /^\/uploads\/news\/inline\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    normalized
  );
}

export function isValidHeroImagePath(
  src: string | null | undefined,
  options?: { readonly allowDefaultImages?: boolean }
): boolean {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);

  if (/^\/uploads\/hero\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(normalized)) {
    return true;
  }

  if (
    options?.allowDefaultImages &&
    /^\/images\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(normalized)
  ) {
    return true;
  }

  return false;
}

export function isValidMemberPhotoUrl(src: string | null | undefined): boolean {
  if (src === null || src === undefined) {
    return true;
  }
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (trimmed === "") {
    return true;
  }
  if (!trimmed.startsWith("/")) return false;
  if (hasDangerousCharacters(trimmed)) return false;
  return /^\/(?:uploads|images)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    trimmed
  );
}

export function getSafeMemberPhotoUrl(src: unknown): string | null {
  if (typeof src !== "string") return null;
  const trimmed = src.trim();
  if (!trimmed || !isValidMemberPhotoUrl(trimmed)) return null;
  return trimmed;
}

export function findInvalidOrganizationMemberPhotoError(
  parsedCustomData: Record<string, unknown>
): string | null {
  const members = parsedCustomData.members;
  if (!Array.isArray(members)) return null;
  for (let i = 0; i < members.length; i += 1) {
    const item = members[i];
    if (!item || typeof item !== "object") continue;
    const photoUrl = (item as { readonly photoUrl?: unknown }).photoUrl;
    if (photoUrl !== undefined && photoUrl !== null && typeof photoUrl !== "string") {
      return `URL foto pengurus #${i + 1} tidak valid.`;
    }
    if (!isValidMemberPhotoUrl(photoUrl)) {
      return `URL foto pengurus #${i + 1} tidak valid. Gunakan path internal /uploads/... atau /images/... berformat .jpg, .jpeg, .png, atau .webp (atau kosongkan).`;
    }
  }
  return null;
}

export function isValidPartnerLogoPath(
  src: string | null | undefined,
  options?: { readonly optional?: boolean }
): boolean {
  if (src === null || src === undefined) {
    return Boolean(options?.optional);
  }
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (trimmed === "") {
    return Boolean(options?.optional);
  }
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);
  return /^\/uploads\/partners\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    normalized
  );
}

export function isValidMemberWorkImagePath(
  src: string | null | undefined,
  options?: { readonly optional?: boolean }
): boolean {
  if (src === null || src === undefined) {
    return Boolean(options?.optional);
  }
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (trimmed === "") {
    return Boolean(options?.optional);
  }
  if (hasDangerousCharacters(trimmed)) return false;
  const normalized = normalizeLeadingSlash(trimmed);
  return /^\/uploads\/member-works\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(
    normalized
  );
}
