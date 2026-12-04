// components/dynamic-pages/Breadcrumb.tsx
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BreadcrumbSegment } from "./navigation-context";

interface BreadcrumbProps {
  readonly title: string;
  readonly items?: readonly BreadcrumbSegment[];
}

function isExternalUrl(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://") || href.startsWith("//");
}

export function Breadcrumb({ title, items }: BreadcrumbProps) {
  const segments: readonly BreadcrumbSegment[] =
    items && items.length > 0
      ? items
      : [
          { label: "Beranda", href: "/" },
          { label: title, href: null, isCurrent: true },
        ];

  return (
    <nav aria-label="Breadcrumb" className="mb-3 animate-fade-in">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
        {segments.map((segment, idx) => (
          <li
            key={`${idx}-${segment.label}`}
            className={
              segment.isCurrent
                ? "flex items-center gap-1.5 truncate max-w-[220px] sm:max-w-md"
                : "flex items-center gap-1.5"
            }
          >
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
            )}
            {segment.isCurrent ? (
              <span
                className="text-white font-medium truncate"
                aria-current="page"
                title={segment.label}
              >
                {segment.label}
              </span>
            ) : segment.href && segment.href !== "#" ? (
              isExternalUrl(segment.href) || segment.target === "_blank" ? (
                <a
                  href={segment.href}
                  target={segment.target ?? "_self"}
                  rel={segment.target === "_blank" ? "noopener noreferrer" : undefined}
                  className="hover:text-white transition-colors focus:outline-hidden focus-visible:underline"
                >
                  {segment.label}
                </a>
              ) : (
                <Link
                  href={segment.href}
                  className="hover:text-white transition-colors focus:outline-hidden focus-visible:underline"
                >
                  {segment.label}
                </Link>
              )
            ) : (
              <span className="text-slate-400">{segment.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
