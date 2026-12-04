// components/dynamic-pages/ArticleTemplate.tsx
import Image from "next/image";
import Link from "next/link";
import { Calendar, User, Eye, ArrowLeft, Bookmark } from "lucide-react";
import { PageHero } from "./PageHero";
import { ContentRenderer } from "./ContentRenderer";
import type { DynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";

interface ArticleTemplateProps {
  page: PublicDynamicPage;
  navContext?: DynamicPageNavContext;
}

export function ArticleTemplate({ page, navContext }: ArticleTemplateProps) {
  const author = typeof page.customDataJson.author === "string"
    ? page.customDataJson.author
    : "Sekretariat INKINDO BABEL";

  const readTime = typeof page.customDataJson.readTime === "string"
    ? page.customDataJson.readTime
    : "3 menit baca";

  return (
    <div>
      <PageHero
        title={page.title}
        fallbackLabel={page.category || "Artikel & Informasi"}
        navContext={navContext}
        badgeIcon={<Bookmark className="w-3.5 h-3.5 fill-current" aria-hidden="true" />}
        maxWidthClass="max-w-4xl lg:max-w-5xl"
        footerSlot={
          <div className="flex flex-wrap items-center gap-y-2 gap-x-5 text-xs text-slate-300 pt-3 mt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              <span>{author}</span>
            </div>
            {page.publishedAt && (
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                <span>{page.publishedAt}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-slate-400">
              <span>{readTime}</span>
            </div>
            {page.views > 0 && (
              <div className="flex items-center gap-1.5 text-slate-400">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{page.views} kali dilihat</span>
              </div>
            )}
          </div>
        }
      />

      {/* Konten Utama Artikel */}
      <section className="py-10 sm:py-14 bg-white">
        <div className="max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <article className="space-y-8">
            {/* Gambar Sampul */}
            {page.coverImagePath && (
              <figure className="space-y-2">
                <div className="relative w-full aspect-video sm:aspect-[21/9] rounded-xl overflow-hidden bg-[#0F172A] border border-[#E2E8F0] shadow-xs">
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

            {/* Ringkasan / Lead Paragraph */}
            {page.excerpt && (
              <div className="p-5 sm:p-6 rounded-r-xl bg-[#F8FAFC] border-l-4 border-[#D97706] border-y border-r border-[#E2E8F0]">
                <p className="text-sm sm:text-base font-medium text-[#1E293B] leading-relaxed italic">
                  &ldquo;{page.excerpt}&rdquo;
                </p>
              </div>
            )}

            {/* Badan Naskah */}
            <ContentRenderer page={page} />

            {/* Tombol Kembali */}
            <div className="pt-8 border-t border-slate-200">
              <Link
                href="/"
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 active:scale-[0.99] transition-all duration-150"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                Kembali ke Beranda
              </Link>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
