import { Parser } from "htmlparser2";
import { prisma as defaultPrisma } from "@/lib/prisma";
import {
  isValidHeroImagePath,
  isValidNewsCoverImagePath,
  isValidNewsInlineImagePath,
  isValidPartnerLogoPath,
  isValidMemberWorkImagePath,
} from "./image-path";

type FindFirstFn = (args: { readonly where: Record<string, unknown>; readonly select?: Record<string, unknown> }) => Promise<unknown>;
type FindManyContentFn = (args: {
  readonly where: Record<string, unknown>;
  readonly select?: Record<string, unknown>;
}) => Promise<readonly { readonly id: string; readonly content: string }[]>;

export interface PrismaReferenceClient {
  readonly heroSlide?: { findFirst: FindFirstFn };
  readonly siteSetting?: { findFirst: FindFirstFn };
  readonly newsArticle?: { findFirst: FindFirstFn; findMany: FindManyContentFn };
  readonly dynamicPage?: { findFirst: FindFirstFn; findMany: FindManyContentFn };
  readonly partner?: { findFirst: FindFirstFn };
  readonly memberWork?: { findFirst: FindFirstFn };
}

export function extractImageSourcesFromHtml(html: string): readonly string[] {
  if (!html || typeof html !== "string") return [];
  const sources: string[] = [];
  try {
    const parser = new Parser({
      onopentag(name, attribs) {
        if (name.toLowerCase() === "img" && attribs.src) {
          const cleanSrc = attribs.src.split("?")[0]?.split("#")[0]?.trim();
          if (cleanSrc) sources.push(cleanSrc);
        }
      },
    });
    parser.write(html);
    parser.end();
  } catch {
    return [];
  }
  return sources;
}

export function normalizePathVariants(path: string): { readonly withSlash: string; readonly withoutSlash: string } {
  const trimmed = (path || "").trim();
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const withoutSlash = trimmed.replace(/^\/+/, "");
  return { withSlash, withoutSlash };
}

function isPrismaMissingTableError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2021";
}

function hasHtmlImageMatch(
  records: readonly { readonly id: string; readonly content: string }[],
  withSlash: string,
  withoutSlash: string
): boolean {
  for (const record of records) {
    for (const src of extractImageSourcesFromHtml(record.content)) {
      const { withSlash: sWith, withoutSlash: sWithout } = normalizePathVariants(src);
      if (sWith === withSlash || sWithout === withoutSlash || src === withSlash || src === withoutSlash) {
        return true;
      }
    }
  }
  return false;
}

async function isImageReferencedInNewsOrPages(
  withSlash: string,
  withoutSlash: string,
  client: PrismaReferenceClient,
  options?: { readonly excludeArticleId?: string; readonly excludePageId?: string }
): Promise<boolean> {
  if (!client.newsArticle) return true;

  const coverWhere: Record<string, unknown> = { coverImagePath: { in: [withSlash, withoutSlash] } };
  if (options?.excludeArticleId) coverWhere.id = { not: options.excludeArticleId };
  if (await client.newsArticle.findFirst({ where: coverWhere, select: { id: true } })) return true;

  const newsContentWhere: Record<string, unknown> = {
    OR: [{ content: { contains: withSlash } }, { content: { contains: withoutSlash } }],
  };
  if (options?.excludeArticleId) newsContentWhere.id = { not: options.excludeArticleId };
  const newsCandidates = await client.newsArticle.findMany({ where: newsContentWhere, select: { id: true, content: true } });
  if (hasHtmlImageMatch(newsCandidates, withSlash, withoutSlash)) return true;

  if (client.dynamicPage) {
    try {
      const pageCoverWhere: Record<string, unknown> = { coverImagePath: { in: [withSlash, withoutSlash] } };
      if (options?.excludePageId) pageCoverWhere.id = { not: options.excludePageId };
      if (await client.dynamicPage.findFirst({ where: pageCoverWhere, select: { id: true } })) return true;

      const pageContentWhere: Record<string, unknown> = {
        OR: [{ content: { contains: withSlash } }, { content: { contains: withoutSlash } }],
      };
      if (options?.excludePageId) pageContentWhere.id = { not: options.excludePageId };
      const pageCandidates = await client.dynamicPage.findMany({ where: pageContentWhere, select: { id: true, content: true } });
      if (hasHtmlImageMatch(pageCandidates, withSlash, withoutSlash)) return true;
    } catch (err) {
      if (!isPrismaMissingTableError(err)) return true;
    }
  }
  return false;
}

export async function isHeroImageReferenced(
  imagePath: string,
  options?: { readonly excludeSlideId?: string; readonly client?: PrismaReferenceClient; readonly prisma?: PrismaReferenceClient }
): Promise<boolean> {
  try {
    if (!imagePath || !isValidHeroImagePath(imagePath, { allowDefaultImages: true })) return true;
    const { withSlash, withoutSlash } = normalizePathVariants(imagePath);
    if (withSlash.startsWith("/images/")) return true;

    const client = (options?.client ?? options?.prisma ?? defaultPrisma) as PrismaReferenceClient;
    if (!client.heroSlide || !client.siteSetting) return true;

    const slideWhere: Record<string, unknown> = { imagePath: { in: [withSlash, withoutSlash] } };
    if (options?.excludeSlideId) slideWhere.id = { not: options.excludeSlideId };
    if (await client.heroSlide.findFirst({ where: slideWhere, select: { id: true } })) return true;

    const settingMatch = await client.siteSetting.findFirst({
      where: { value: { in: [withSlash, withoutSlash] } },
      select: { key: true },
    });
    return Boolean(settingMatch);
  } catch {
    return true;
  }
}

export async function isNewsCoverImageReferenced(
  imagePath: string,
  options?: { readonly excludeArticleId?: string; readonly excludePageId?: string; readonly client?: PrismaReferenceClient; readonly prisma?: PrismaReferenceClient }
): Promise<boolean> {
  try {
    if (!imagePath || !isValidNewsCoverImagePath(imagePath)) return true;
    const { withSlash, withoutSlash } = normalizePathVariants(imagePath);
    const client = (options?.client ?? options?.prisma ?? defaultPrisma) as PrismaReferenceClient;
    return await isImageReferencedInNewsOrPages(withSlash, withoutSlash, client, options);
  } catch {
    return true;
  }
}

export async function isNewsInlineImageReferenced(
  imagePath: string,
  options?: { readonly excludeArticleId?: string; readonly excludePageId?: string; readonly client?: PrismaReferenceClient; readonly prisma?: PrismaReferenceClient }
): Promise<boolean> {
  try {
    if (!imagePath || !isValidNewsInlineImagePath(imagePath)) return true;
    const { withSlash, withoutSlash } = normalizePathVariants(imagePath);
    const client = (options?.client ?? options?.prisma ?? defaultPrisma) as PrismaReferenceClient;
    return await isImageReferencedInNewsOrPages(withSlash, withoutSlash, client, options);
  } catch {
    return true;
  }
}

export async function isPartnerLogoReferenced(
  logoPath: string,
  options?: { readonly excludePartnerId?: string; readonly client?: PrismaReferenceClient; readonly prisma?: PrismaReferenceClient }
): Promise<boolean> {
  try {
    if (!logoPath || !isValidPartnerLogoPath(logoPath)) return true;
    const { withSlash, withoutSlash } = normalizePathVariants(logoPath);
    const client = (options?.client ?? options?.prisma ?? defaultPrisma) as PrismaReferenceClient;
    if (!client.partner) return true;
    const where: Record<string, unknown> = { logoPath: { in: [withSlash, withoutSlash] } };
    if (options?.excludePartnerId) where.id = { not: options.excludePartnerId };
    return Boolean(await client.partner.findFirst({ where, select: { id: true } }));
  } catch {
    return true;
  }
}

export async function isMemberWorkImageReferenced(
  imagePath: string,
  options?: { readonly excludeWorkId?: string; readonly excludeMemberWorkId?: string; readonly client?: PrismaReferenceClient; readonly prisma?: PrismaReferenceClient }
): Promise<boolean> {
  try {
    if (!imagePath || !isValidMemberWorkImagePath(imagePath)) return true;
    const { withSlash, withoutSlash } = normalizePathVariants(imagePath);
    const client = (options?.client ?? options?.prisma ?? defaultPrisma) as PrismaReferenceClient;
    if (!client.memberWork) return true;
    const excludeId = options?.excludeWorkId ?? options?.excludeMemberWorkId;
    const where: Record<string, unknown> = { imagePath: { in: [withSlash, withoutSlash] } };
    if (excludeId) where.id = { not: excludeId };
    return Boolean(await client.memberWork.findFirst({ where, select: { id: true } }));
  } catch {
    return true;
  }
}
