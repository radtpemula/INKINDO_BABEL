"use client";

import React from "react";
import { Plus, Trash2, Target, CheckCircle2, Sparkles } from "lucide-react";

export interface AboutCustomData {
  readonly vision?: string;
  readonly mission?: readonly string[];
  readonly highlights?: readonly string[];
}

interface AboutFieldsProps {
  readonly data: AboutCustomData;
  readonly onChange: (updated: AboutCustomData) => void;
}

export const AboutFields: React.FC<AboutFieldsProps> = ({ data, onChange }) => {
  const vision = data.vision ?? "";
  const mission = data.mission ?? [];
  const highlights = data.highlights ?? [];

  const handleVisionChange = (val: string) => {
    onChange({ ...data, vision: val });
  };

  const handleAddMission = () => {
    onChange({ ...data, mission: [...mission, ""] });
  };

  const handleMissionChange = (index: number, val: string) => {
    const next = [...mission];
    next[index] = val;
    onChange({ ...data, mission: next });
  };

  const handleRemoveMission = (index: number) => {
    onChange({ ...data, mission: mission.filter((_, i) => i !== index) });
  };

  const handleAddHighlight = () => {
    onChange({ ...data, highlights: [...highlights, ""] });
  };

  const handleHighlightChange = (index: number, val: string) => {
    const next = [...highlights];
    next[index] = val;
    onChange({ ...data, highlights: next });
  };

  const handleRemoveHighlight = (index: number) => {
    onChange({ ...data, highlights: highlights.filter((_, i) => i !== index) });
  };

  return (
    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-5">
      <div className="border-b border-slate-800 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <Target className="w-4 h-4 text-amber-400" />
          Data Khusus Template Profil / About
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Kolom di bawah ini akan dirender secara visual pada kartu Visi, Misi, dan Highlights.
        </p>
      </div>

      {/* Visi */}
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">
          Visi Organisasi
        </label>
        <textarea
          rows={2}
          value={vision}
          onChange={(e) => handleVisionChange(e.target.value)}
          placeholder="Contoh: Menjadi asosiasi perusahaan konsultan yang profesional, berintegritas, dan terpercaya..."
          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
        />
      </div>

      {/* Misi */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
            Daftar Misi Organisasi ({mission.length})
          </label>
          <button
            type="button"
            onClick={handleAddMission}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 rounded-md border border-amber-500/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Misi
          </button>
        </div>

        {mission.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-2 bg-slate-950/50 rounded-lg border border-dashed border-slate-800">
            Belum ada butir misi ditambahkan.
          </p>
        ) : (
          <div className="space-y-2">
            {mission.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 w-5 shrink-0 text-right">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={item}
                  onChange={(e) => handleMissionChange(idx, e.target.value)}
                  placeholder={`Butir misi ke-${idx + 1}...`}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveMission(idx)}
                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                  title="Hapus butir misi"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Highlights */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Highlights / Keunggulan Organisasi ({highlights.length})
          </label>
          <button
            type="button"
            onClick={handleAddHighlight}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 rounded-md border border-amber-500/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Highlight
          </button>
        </div>

        {highlights.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-2 bg-slate-950/50 rounded-lg border border-dashed border-slate-800">
            Belum ada highlight ditambahkan.
          </p>
        ) : (
          <div className="space-y-2">
            {highlights.map((h, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 w-5 shrink-0 text-right">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={h}
                  onChange={(e) => handleHighlightChange(idx, e.target.value)}
                  placeholder="Contoh: 100+ Anggota Perusahaan Terdaftar..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveHighlight(idx)}
                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                  title="Hapus highlight"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
