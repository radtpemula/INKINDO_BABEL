// lib/admin/dynamic-page-types.ts
// Data contracts for Dynamic Page system and content templates

import type { SessionInlineUploadItem } from "./news-inline-cleanup";

export type DynamicPageTemplate =
  | "ABOUT"
  | "ORGANIZATION"
  | "ARTICLE"
  | "SERVICES"
  | "GENERAL";

export type PageTemplate = DynamicPageTemplate;

export const DYNAMIC_PAGE_TEMPLATES: readonly {
  id: DynamicPageTemplate;
  label: string;
  description: string;
}[] = [
  {
    id: "ABOUT",
    label: "Profil / About",
    description: "Tata letak profil institusi dengan visi-misi, nilai inti, dan sejarah.",
  },
  {
    id: "ORGANIZATION",
    label: "Organisasi / Struktur",
    description: "Tata letak bagan organisasi dan susunan pengurus/anggota tim.",
  },
  {
    id: "ARTICLE",
    label: "Informasi / Artikel",
    description: "Tata letak bacaan artikel informatif dengan penulis, tanggal, dan cover.",
  },
  {
    id: "SERVICES",
    label: "Layanan / Tahapan",
    description: "Tata letak tahapan layanan atau alur proses terstruktur dengan timeline/step.",
  },
  {
    id: "GENERAL",
    label: "Halaman Umum",
    description: "Tata letak standar serbaguna untuk berbagai kebutuhan konten institusi.",
  },
];

export const PAGE_TEMPLATES = DYNAMIC_PAGE_TEMPLATES;

export interface DynamicPageItem {
  id: string;
  title: string;
  slug: string;
  template: DynamicPageTemplate;
  category: string | null;
  excerpt: string | null;
  content: string;
  customData: string | null;
  coverImagePath: string | null;
  coverImageAlt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDynamicPageInput {
  title: string;
  slug: string;
  template?: DynamicPageTemplate;
  category?: string | null;
  excerpt?: string | null;
  content: string;
  customData?: string | null;
  coverImagePath?: string | null;
  coverImageAlt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isPublished?: boolean;
  inlineUploads?: readonly SessionInlineUploadItem[];
}

export interface UpdateDynamicPageInput {
  id: string;
  title?: string;
  slug?: string;
  template?: DynamicPageTemplate;
  category?: string | null;
  excerpt?: string | null;
  content?: string;
  customData?: string | null;
  coverImagePath?: string | null;
  coverImageAlt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isPublished?: boolean;
  inlineUploads?: readonly SessionInlineUploadItem[];
}

export interface GetDynamicPagesOptions {
  search?: string;
  template?: DynamicPageTemplate;
  isPublished?: boolean;
}
