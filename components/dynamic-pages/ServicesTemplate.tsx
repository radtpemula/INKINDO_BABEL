// components/dynamic-pages/ServicesTemplate.tsx
import Image from "next/image";
import Link from "next/link";
import { Wrench, CheckCircle2, PhoneCall, HelpCircle, FileCheck } from "lucide-react";
import { Reveal } from "@/components/ui";
import { PageHero } from "./PageHero";
import { ContentRenderer } from "./ContentRenderer";
import type { DynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";

interface ServicesTemplateProps {
  page: PublicDynamicPage;
  navContext?: DynamicPageNavContext;
}

interface StepItem {
  readonly stepNumber?: number | string;
  readonly title: string;
  readonly description: string;
}

export function ServicesTemplate({ page, navContext }: ServicesTemplateProps) {
  const steps = Array.isArray(page.customDataJson.steps)
    ? (page.customDataJson.steps as readonly StepItem[])
    : null;

  const requirements = Array.isArray(page.customDataJson.requirements)
    ? (page.customDataJson.requirements as string[])
    : null;

  return (
    <div>
      <PageHero
        title={page.title}
        fallbackLabel={page.category || "Prosedur & Layanan Organisasi"}
        navContext={navContext}
        description={page.excerpt}
      />

      {/* Main Content Area */}
      <div className="max-w-[1280px] 2xl:max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* Tahapan / Alur Proses (jika ada steps di customData) */}
        {steps && steps.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Wrench className="w-5 h-5 text-[#D97706]" />
              <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                Tahapan & Alur Pelaksanaan
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {steps.map((step, idx) => (
                <Reveal
                  key={idx}
                  delayMs={Math.min(idx, 5) * 70}
                  className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs relative flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md hover:border-amber-300 transition-all duration-200"
                >
                  <div className="space-y-3">
                    <span className="w-10 h-10 rounded-lg bg-[#0F172A] text-[#D97706] font-black text-sm flex items-center justify-center border border-slate-700">
                      {step.stepNumber ? String(step.stepNumber).padStart(2, "0") : String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Persyaratan & Dokumen (jika ada requirements di customData) */}
        {requirements && requirements.length > 0 && (
          <section className="bg-amber-500/5 rounded-xl border border-amber-500/20 p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <FileCheck className="w-5 h-5 text-[#D97706]" />
              <h2 className="text-lg font-bold">Persyaratan & Berkas Pendukung</h2>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Detail Konten Lengkap */}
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
                  sizes="(max-width: 1200px) 100vw, 1200px"
                />
              </div>
              {page.coverImageAlt && (
                <figcaption className="text-xs text-slate-500 italic text-center">
                  {page.coverImageAlt}
                </figcaption>
              )}
            </figure>
          )}

          <ContentRenderer page={page} />
        </article>

        {/* CTA Bantuan / Konsultasi */}
        <section className="rounded-xl bg-[#1E293B] text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl text-center md:text-left">
            <span className="text-xs font-bold text-[#D97706] uppercase tracking-wider block">
              Bantuan Layanan & Informasi
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Butuh Konsultasi Lebih Lanjut?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Tim sekretariat INKINDO Bangka Belitung siap membantu menjawab pertanyaan Anda terkait prosedur, sertifikasi, dan layanan keanggotaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/klinik-konsultasi"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] active:scale-[0.98] text-white text-xs font-bold transition-all duration-150 shadow-sm"
            >
              <HelpCircle className="w-4 h-4" />
              Klinik Konsultasi
            </Link>
            <Link
              href="/hubungi-kami"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-white text-xs font-semibold border border-slate-700 transition-all duration-150"
            >
              <PhoneCall className="w-4 h-4 text-[#D97706]" />
              Hubungi Sekretariat
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
