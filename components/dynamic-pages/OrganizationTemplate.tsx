// components/dynamic-pages/OrganizationTemplate.tsx
import Image from "next/image";
import { Users, Shield, FileText } from "lucide-react";
import { getSafeMemberPhotoUrl } from "@/lib/security/image-path";
import { Reveal } from "@/components/ui";
import { PageHero } from "./PageHero";
import { ContentRenderer } from "./ContentRenderer";
import type { DynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";

interface OrganizationTemplateProps {
  page: PublicDynamicPage;
  navContext?: DynamicPageNavContext;
}

interface MemberItem {
  readonly name: string;
  readonly role: string;
  readonly department?: string;
  readonly photoUrl?: string;
}

export function OrganizationTemplate({ page, navContext }: OrganizationTemplateProps) {
  const members = Array.isArray(page.customDataJson.members)
    ? (page.customDataJson.members as readonly MemberItem[])
    : null;

  const decreeNumber = typeof page.customDataJson.decreeNumber === "string"
    ? page.customDataJson.decreeNumber
    : null;

  const period = typeof page.customDataJson.period === "string"
    ? page.customDataJson.period
    : null;

  return (
    <div>
      <PageHero
        title={page.title}
        fallbackLabel={page.category || "Struktur Kepengurusan"}
        navContext={navContext}
        description={page.excerpt}
        metaBadges={
          period ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-slate-800/60 text-slate-300 text-xs border border-slate-700">
              <Shield className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              Periode: {period}
            </span>
          ) : undefined
        }
        footerSlot={
          decreeNumber ? (
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800/80 text-xs text-slate-300 border border-slate-700">
              <FileText className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              <span>Surat Keputusan: {decreeNumber}</span>
            </div>
          ) : undefined
        }
      />

      {/* Main Container */}
      <div className="max-w-[1280px] 2xl:max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {/* Bagan / Kartu Kepengurusan Terstruktur (jika customData memiliki data anggota) */}
        {members && members.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Users className="w-5 h-5 text-[#D97706]" />
              <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                Susunan Pengurus & Pejabat Organisasi
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {members.map((member, index) => {
                const safePhotoUrl = getSafeMemberPhotoUrl(member.photoUrl);
                return (
                  <Reveal
                    key={index}
                    delayMs={Math.min(index, 7) * 60}
                    className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex flex-col items-center text-center hover:-translate-y-0.5 hover:shadow-md hover:border-amber-300 transition-all duration-200"
                  >
                    <div className="relative w-24 h-24 rounded-full overflow-hidden bg-slate-100 border-2 border-[#D97706]/40 mb-3 flex items-center justify-center">
                      {safePhotoUrl ? (
                        <Image
                          src={safePhotoUrl}
                          alt={member.name}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      ) : (
                        <Users className="w-10 h-10 text-slate-400" />
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
                      {member.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#D97706] mt-1">
                      {member.role}
                    </p>
                    {member.department && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {member.department}
                      </p>
                    )}
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}

        {/* Konten Rich Text Halaman */}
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
      </div>
    </div>
  );
}
