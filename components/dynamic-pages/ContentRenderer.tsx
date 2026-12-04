// components/dynamic-pages/ContentRenderer.tsx
import { AlertTriangle } from "lucide-react";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";

interface ContentRendererProps {
  page: PublicDynamicPage;
}

export function ContentRenderer({ page }: ContentRendererProps) {
  if (!page.isSupported) {
    return (
      <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 text-sm flex items-start gap-3 my-6">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold text-[#0F172A]">Format Naskah Memerlukan Pembaruan</p>
          <p className="text-xs text-[#334155] leading-relaxed">
            Naskah halaman ini disimpan dalam format dokumen yang memerlukan pembaruan oleh tim redaksi sebelum dapat ditampilkan seutuhnya.
          </p>
        </div>
      </div>
    );
  }

  if (page.isRichText) {
    return (
      <div
        key={page.slug}
        className="article-rich-content pt-2 animate-content-fade-up"
        dangerouslySetInnerHTML={{ __html: page.sanitizedHtml }}
      />
    );
  }

  const plainParagraphs = page.rawContent
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      key={page.slug}
      className="article-plain-content text-[#1E293B] leading-relaxed pt-2 space-y-4 animate-content-fade-up"
    >
      {plainParagraphs.map((para, index) => (
        <p key={index} className="text-base text-[#1E293B] leading-relaxed whitespace-pre-line">
          {para}
        </p>
      ))}
    </div>
  );
}
