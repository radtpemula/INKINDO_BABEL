// components/dynamic-pages/GeneralTemplate.tsx
import Image from "next/image";
import { Calendar } from "lucide-react";
import { PageHero } from "./PageHero";
import { ContentRenderer } from "./ContentRenderer";
import type { DynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";

interface GeneralTemplateProps {
  page: PublicDynamicPage;
  navContext?: DynamicPageNavContext;
}

export function GeneralTemplate({ page, navContext }: GeneralTemplateProps) {
  return (
    <div>
      <PageHero
        title={page.title}
        fallbackLabel={page.category || "Halaman Informasi"}
        navContext={navContext}
        description={page.excerpt}
        maxWidthClass="max-w-5xl"
        metaBadges={
          page.publishedAt ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              {page.publishedAt}
            </span>
          ) : undefined
        }
      />

      {/* Konten Utama */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <article className="bg-white rounded-xl border border-[#E2E8F0] p-6 sm:p-10 shadow-xs space-y-8">
          {page.coverImagePath && (
            <figure className="space-y-2">
              <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-[#0F172A] border border-[#E2E8F0]">
                <Image
                  src={page.coverImagePath}
                  alt={page.coverImageAlt || page.title}
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 1024px"
                />
              </div>
              {page.coverImageAlt && (
                <figcaption className="text-xs text-slate-500 italic text-center">
                  {page.coverImageAlt}
                </figcaption>
              )}
            </figure>
          )}

          {page.excerpt && (
            <div className="p-5 sm:p-6 rounded-r-xl bg-[#F8FAFC] border-l-4 border-[#D97706] border-y border-r border-[#E2E8F0]">
              <p className="text-sm sm:text-base font-medium text-[#1E293B] leading-relaxed italic">
                &ldquo;{page.excerpt}&rdquo;
              </p>
            </div>
          )}

          <ContentRenderer page={page} />
        </article>
      </div>
    </div>
  );
}
