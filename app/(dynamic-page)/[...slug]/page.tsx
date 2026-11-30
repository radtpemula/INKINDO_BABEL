// app/(dynamic-page)/[...slug]/page.tsx
// Public dynamic catch-all route renderer for published CMS dynamic pages

import { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { TemplateRenderer } from "@/components/dynamic-pages";
import { getPublicDynamicPageBySlug } from "@/lib/public/dynamic-pages";
import { getSiteSettings } from "@/lib/public/settings";
import { getPublicNavigation } from "@/lib/public/navigation";

export const dynamic = "force-dynamic";

interface DynamicPageRouteProps {
  params: Promise<{ slug: string[] }>;
}

export async function generateMetadata({
  params,
}: DynamicPageRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const pageSlug = Array.isArray(slug) ? slug.join("/") : slug;
  const page = await getPublicDynamicPageBySlug(pageSlug);

  if (!page) {
    return {
      title: "Halaman Tidak Ditemukan - INKINDO BABEL",
      description: "Halaman yang Anda cari tidak ditemukan atau belum dipublikasikan.",
    };
  }

  const title = page.metaTitle || `${page.title} - DPP INKINDO Kepulauan Bangka Belitung`;
  const description = page.metaDescription || page.excerpt || "Halaman resmi DPP INKINDO Kepulauan Bangka Belitung.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      ...(page.coverImagePath ? { images: [{ url: page.coverImagePath }] } : {}),
    },
  };
}

export default async function DynamicCatchAllPage({
  params,
}: DynamicPageRouteProps) {
  const { slug } = await params;
  const pageSlug = Array.isArray(slug) ? slug.join("/") : slug;

  const [page, siteSettings, navItems] = await Promise.all([
    getPublicDynamicPageBySlug(pageSlug),
    getSiteSettings(),
    getPublicNavigation(),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header settings={siteSettings} navItems={navItems} />
      <main className="flex-grow">
        <TemplateRenderer page={page} navItems={navItems} />
      </main>
      <Footer settings={siteSettings} />
    </div>
  );
}
