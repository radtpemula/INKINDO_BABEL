import React from "react";
import {
  EDITOR_FONT_FAMILIES,
  EDITOR_FONT_SIZES,
  EDITOR_HEADING_OPTIONS,
} from "./editor-constants";

interface FontTypographyGroupProps {
  readonly activeHeadingLevel: 0 | 1 | 2 | 3 | 4;
  readonly activeFontFamily?: string;
  readonly activeFontSize?: string;
  readonly disabled?: boolean;
  readonly onSetHeading: (level: 0 | 1 | 2 | 3 | 4) => void;
  readonly onSetFontFamily: (fontFamily: string) => void;
  readonly onUnsetFontFamily: () => void;
  readonly onSetFontSize: (fontSize: string) => void;
  readonly onUnsetFontSize: () => void;
}

export const FontTypographyGroup: React.FC<FontTypographyGroupProps> = ({
  activeHeadingLevel,
  activeFontFamily = "",
  activeFontSize = "",
  disabled = false,
  onSetHeading,
  onSetFontFamily,
  onUnsetFontFamily,
  onSetFontSize,
  onUnsetFontSize,
}) => {
  return (
    <div className="flex items-center gap-1">
      {/* Dropdown Heading / Paragraf */}
      <select
        aria-label="Pilih Gaya Paragraf atau Judul"
        disabled={disabled}
        value={activeHeadingLevel}
        onChange={(e) => onSetHeading(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
        className="px-2 py-1 text-xs bg-slate-900 border border-slate-700/80 rounded-md text-slate-200 focus:outline-hidden focus:border-amber-500 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-800 transition cursor-pointer max-w-[130px]"
      >
        {EDITOR_HEADING_OPTIONS.map((h) => (
          <option key={h.level} value={h.level}>
            {h.label}
          </option>
        ))}
      </select>

      {/* Dropdown Font Family */}
      <select
        aria-label="Pilih Jenis Huruf (Font Family)"
        disabled={disabled}
        value={activeFontFamily}
        onChange={(e) => {
          if (!e.target.value) {
            onUnsetFontFamily();
          } else {
            onSetFontFamily(e.target.value);
          }
        }}
        className="px-2 py-1 text-xs bg-slate-900 border border-slate-700/80 rounded-md text-slate-200 focus:outline-hidden focus:border-amber-500 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-800 transition cursor-pointer max-w-[120px] hidden sm:block"
      >
        <option value="">Font: Default</option>
        {EDITOR_FONT_FAMILIES.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>

      {/* Dropdown Font Size */}
      <select
        aria-label="Pilih Ukuran Huruf (Font Size)"
        disabled={disabled}
        value={activeFontSize}
        onChange={(e) => {
          if (!e.target.value) {
            onUnsetFontSize();
          } else {
            onSetFontSize(e.target.value);
          }
        }}
        className="px-2 py-1 text-xs bg-slate-900 border border-slate-700/80 rounded-md text-slate-200 focus:outline-hidden focus:border-amber-500 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-800 transition cursor-pointer max-w-[95px]"
      >
        <option value="">Ukuran</option>
        {EDITOR_FONT_SIZES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.value}
          </option>
        ))}
      </select>
    </div>
  );
};
