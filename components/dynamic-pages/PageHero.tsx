// components/dynamic-pages/PageHero.tsx
import type { ReactNode } from "react";
import { Breadcrumb } from "./Breadcrumb";
import type { DynamicPageNavContext } from "./navigation-context";

interface PageHeroProps {
  readonly title: string;
  readonly fallbackLabel: string;
  readonly navContext?: DynamicPageNavContext;
  readonly badgeIcon?: ReactNode;
  readonly description?: string | null;
  readonly metaBadges?: ReactNode;
  readonly footerSlot?: ReactNode;
  readonly maxWidthClass?: string;
}

export function PageHero({
  title,
  fallbackLabel,
  navContext,
  badgeIcon,
  description,
  metaBadges,
  footerSlot,
  maxWidthClass = "max-w-[1280px] 2xl:max-w-[1300px]",
}: PageHeroProps) {
  const heroLabel = navContext?.rootLabel || fallbackLabel;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#1E293B] text-white py-6 lg:py-8 border-b border-slate-800">
      {/* Dekorasi pita diagonal sudut kanan atas */}
      <svg
        className="pointer-events-none select-none absolute top-0 right-0 w-24 h-16 sm:w-52 sm:h-32"
        viewBox="0 0 220 132"
        fill="none"
        aria-hidden="true"
      >
        <line
          className="hidden sm:block"
          x1="68"
          y1="-10"
          x2="232"
          y2="104"
          stroke="#334155"
          strokeWidth="12"
          strokeOpacity="0.72"
        />
        <line
          className="hidden sm:block"
          x1="92"
          y1="-10"
          x2="232"
          y2="87"
          stroke="#0F172A"
          strokeWidth="6"
          strokeOpacity="0.9"
        />
        <line
          x1="112"
          y1="-10"
          x2="232"
          y2="73"
          stroke="#D97706"
          strokeWidth="9"
          strokeOpacity="0.8"
        />
        <line
          className="hidden sm:block"
          x1="136"
          y1="-10"
          x2="232"
          y2="56"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Dekorasi pita diagonal sudut kiri bawah */}
      <svg
        className="pointer-events-none select-none absolute bottom-0 left-0 w-20 h-14 sm:w-44 sm:h-28"
        viewBox="0 0 192 116"
        fill="none"
        aria-hidden="true"
      >
        <line
          className="hidden sm:block"
          x1="-12"
          y1="22"
          x2="128"
          y2="122"
          stroke="#334155"
          strokeWidth="12"
          strokeOpacity="0.65"
        />
        <line
          className="hidden sm:block"
          x1="-12"
          y1="42"
          x2="100"
          y2="122"
          stroke="#0F172A"
          strokeWidth="6"
          strokeOpacity="0.9"
        />
        <line
          x1="-12"
          y1="58"
          x2="78"
          y2="122"
          stroke="#D97706"
          strokeWidth="8"
          strokeOpacity="0.75"
        />
        <line
          className="hidden sm:block"
          x1="-12"
          y1="78"
          x2="50"
          y2="122"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeOpacity="0.5"
        />
      </svg>

      <div className={`relative z-10 ${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-8`}>
        <Breadcrumb title={title} items={navContext?.breadcrumbs} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-2">
          <span className="inline-flex items-center gap-1.5 border-l-2 border-[#D97706] pl-2.5 text-[#F59E0B] text-xs font-semibold tracking-wider uppercase">
            {badgeIcon}
            <span>{heroLabel}</span>
          </span>
          {metaBadges}
        </div>

        <h1 className="animate-fade-in-up text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight leading-snug max-w-4xl">
          {title}
        </h1>

        {description && (
          <p
            style={{ animationDelay: "60ms" }}
            className="animate-fade-in-up text-xs sm:text-sm text-slate-300 mt-2.5 max-w-3xl leading-relaxed"
          >
            {description}
          </p>
        )}

        {footerSlot}
      </div>
    </section>
  );
}
