import Link from "next/link";
import {
  Target,
  Compass,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { aboutData } from "@/data/landing";
import { Reveal } from "@/components/ui";

export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative w-full bg-[#F8FAFC] py-14 sm:py-16 lg:py-20 border-b border-[#E2E8F0] overflow-hidden"
    >
      {/* Subtle architectural CSS grid accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 bg-[linear-gradient(to_right,#E2E8F0_1px,transparent_1px),linear-gradient(to_bottom,#E2E8F0_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_55%,transparent_100%)]"
      />

      <div className="relative z-10 max-w-[980px] mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-[820px] mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-[#0F172A] text-xs font-bold tracking-[0.14em] uppercase mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              <span>{aboutData.subtitle}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-[36px] xl:text-[38px] font-black text-[#0F172A] tracking-tight leading-[1.2]">
              {aboutData.title}
            </h2>

            <div className="w-14 h-1 bg-[#D97706] mx-auto mt-4 rounded-full" />

            <div className="mt-5 max-w-[740px] mx-auto space-y-3">
              <p className="text-base sm:text-[17px] text-[#1E293B] leading-relaxed font-medium">
                {aboutData.description1}
              </p>
              <p className="text-sm sm:text-[15px] text-[#64748B] leading-relaxed">
                {aboutData.description2}
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <Reveal delayMs={80} className="h-full">
            <div className="bg-white p-6 sm:p-7 rounded-xl border border-[#E2E8F0] border-t-[3px] border-t-[#0F172A] shadow-xs hover:border-slate-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 text-left h-full flex flex-col">
              <div className="flex items-center gap-3.5 text-[#0F172A] font-bold text-base mb-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#0F172A] flex items-center justify-center text-[#F59E0B] shrink-0 shadow-xs">
                  <Target className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A] leading-tight">
                  Visi Organisasi
                </h3>
              </div>
              <p className="text-xs sm:text-[13.5px] text-[#64748B] leading-relaxed flex-1">
                {aboutData.vision}
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={160} className="h-full">
            <div className="bg-white p-6 sm:p-7 rounded-xl border border-[#E2E8F0] border-t-[3px] border-t-[#D97706] shadow-xs hover:border-slate-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 text-left h-full flex flex-col">
              <div className="flex items-center gap-3.5 text-[#0F172A] font-bold text-base mb-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#D97706] shrink-0">
                  <Compass className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A] leading-tight">
                  Misi Strategis
                </h3>
              </div>
              <ul className="text-xs sm:text-[13.5px] text-[#64748B] space-y-2.5 leading-relaxed flex-1">
                {aboutData.missions.slice(0, 2).map((m, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] shrink-0 mt-1.5" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal delayMs={220}>
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
          <Link
            href="/tentang-kami/profil"
            className="group inline-flex items-center justify-center gap-2.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs sm:text-sm font-bold uppercase tracking-wider px-7 py-3.5 rounded-lg shadow-xs hover:shadow-sm transition-colors duration-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D97706]"
          >
            <span>Kenali INKINDO BABEL</span>
            <ArrowRight className="w-4 h-4 text-white transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </Link>

          <Link
            href="/hubungi-kami"
            className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-bold uppercase tracking-wider px-7 py-3.5 rounded-lg border border-[#E2E8F0] transition-colors duration-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706]"
          >
            <span>Hubungi Sekretariat</span>
          </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
