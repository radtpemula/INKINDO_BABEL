// components/dynamic-pages/AboutTemplate.tsx
import Image from "next/image";
import Link from "next/link";
import { Building2, MapPin, Mail, Clock, ArrowRight, CheckCircle2 } from "lucide-react";
import { PageHero } from "./PageHero";
import { ContentRenderer } from "./ContentRenderer";
import { AboutSidebarNav } from "./AboutSidebarNav";
import type { DynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";
import type { NavItem } from "@/data/landing";

interface AboutTemplateProps {
  page: PublicDynamicPage;
  navItems?: readonly NavItem[];
  navContext?: DynamicPageNavContext;
}

export function AboutTemplate({ page, navItems, navContext }: AboutTemplateProps) {
  const highlights = Array.isArray(page.customDataJson.highlights)
    ? (page.customDataJson.highlights as string[])
    : null;

  const vision = typeof page.customDataJson.vision === "string" ? page.customDataJson.vision : null;
  const mission = Array.isArray(page.customDataJson.mission)
    ? (page.customDataJson.mission as string[])
    : null;

  return (
    <div>
      <PageHero
        title={page.title}
        fallbackLabel={page.category || "Profil Organisasi"}
        navContext={navContext}
        description={page.excerpt}
      />

      {/* Main Content Area: 2 Kolom (8 / 4) */}
      <div className="max-w-[1280px] 2xl:max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Kolom Kiri: Konten Utama */}
          <article className="lg:col-span-8 bg-white rounded-xl border border-[#E2E8F0] p-6 sm:p-10 shadow-xs space-y-8">
            {page.coverImagePath && (
              <figure className="space-y-2">
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-[#0F172A] border border-[#E2E8F0]">
                  <Image
                    src={page.coverImagePath}
                    alt={page.coverImageAlt || page.title}
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 896px) 100vw, 896px"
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

            {/* Visi & Misi Custom Box */}
            {(vision || mission) && (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                {vision && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#D97706] mb-1">
                      Visi Organisasi
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-[#0F172A] leading-relaxed">
                      {vision}
                    </p>
                  </div>
                )}
                {mission && mission.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#D97706] mb-2">
                      Misi Organisasi
                    </h3>
                    <ul className="space-y-2">
                      {mission.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Highlights List */}
            {highlights && highlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {highlights.map((h, i) => (
                  <div key={i} className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20 flex items-start gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs hover:border-amber-500/40">
                    <Building2 className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm text-slate-800 font-medium">{h}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Badan Teks */}
            <ContentRenderer page={page} />
          </article>

          {/* Kolom Kanan: Sidebar Navigasi Otomatis & Kontak */}
          <aside className="lg:col-span-4 space-y-6">
            <AboutSidebarNav currentSlug={page.slug} navItems={navItems} />

            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#0F172A] border-b border-slate-100 pb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#D97706]" />
                Sekretariat INKINDO BABEL
              </h2>
              <div className="space-y-3 text-xs sm:text-sm text-slate-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <span>Kota Pangkalpinang, Kepulauan Bangka Belitung</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>sekretariat@inkindo-babel.org</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>Senin - Jumat: 08.00 - 16.00 WIB</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <Link
                  href="/hubungi-kami"
                  className="group/btn inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] active:scale-[0.99] text-xs font-semibold transition-all duration-150"
                >
                  Hubungi Sekretariat
                  <ArrowRight className="w-3.5 h-3.5 text-[#D97706] transition-transform duration-150 group-hover/btn:translate-x-0.5" />
                </Link>
              </div>
            </div>

            <div className="bg-[#1E293B] text-white rounded-xl p-6 shadow-xs transition-all duration-200 hover:shadow-md">
              <span className="text-xs font-bold text-[#D97706] uppercase tracking-wider block mb-1">
                Layanan Anggota
              </span>
              <p className="text-sm font-semibold text-white mb-2">
                Konsultasi & Pengurusan Keanggotaan
              </p>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Dapatkan pendampingan profesional untuk sertifikasi, keanggotaan, dan advokasi jasa konsultansi.
              </p>
              <Link
                href="/klinik-konsultasi"
                className="group/link inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706] hover:text-[#B45309] transition-colors"
              >
                Klinik Konsultasi <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
