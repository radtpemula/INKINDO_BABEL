"use client";

import React from "react";
import { Plus, Trash2, Wrench, CheckCircle2, ListOrdered } from "lucide-react";

export interface ServiceStep {
  readonly stepNumber?: number | string;
  readonly title: string;
  readonly description: string;
}

export interface ServicesCustomData {
  readonly steps?: readonly ServiceStep[];
  readonly requirements?: readonly string[];
}

interface ServicesFieldsProps {
  readonly data: ServicesCustomData;
  readonly onChange: (updated: ServicesCustomData) => void;
}

export const ServicesFields: React.FC<ServicesFieldsProps> = ({ data, onChange }) => {
  const steps = data.steps ?? [];
  const requirements = data.requirements ?? [];

  const handleAddStep = () => {
    const nextNum = steps.length + 1;
    const newStep: ServiceStep = {
      stepNumber: nextNum < 10 ? `0${nextNum}` : `${nextNum}`,
      title: "",
      description: "",
    };
    onChange({ ...data, steps: [...steps, newStep] });
  };

  const handleStepChange = (index: number, field: keyof ServiceStep, val: string) => {
    const next = [...steps];
    next[index] = { ...next[index], [field]: val };
    onChange({ ...data, steps: next });
  };

  const handleRemoveStep = (index: number) => {
    onChange({ ...data, steps: steps.filter((_, i) => i !== index) });
  };

  const handleAddRequirement = () => {
    onChange({ ...data, requirements: [...requirements, ""] });
  };

  const handleRequirementChange = (index: number, val: string) => {
    const next = [...requirements];
    next[index] = val;
    onChange({ ...data, requirements: next });
  };

  const handleRemoveRequirement = (index: number) => {
    onChange({ ...data, requirements: requirements.filter((_, i) => i !== index) });
  };

  return (
    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-5">
      <div className="border-b border-slate-800 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <Wrench className="w-4 h-4 text-amber-400" />
          Data Khusus Template Layanan / Tahapan
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Kolom di bawah ini akan dirender secara visual pada kartu langkah proses dan daftar persyaratan layanan.
        </p>
      </div>

      {/* Tahapan / Steps */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <ListOrdered className="w-3.5 h-3.5 text-amber-400" />
            Langkah-Langkah / Prosedur Layanan ({steps.length})
          </label>
          <button
            type="button"
            onClick={handleAddStep}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 rounded-md border border-amber-500/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Langkah
          </button>
        </div>

        {steps.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-3 bg-slate-950/50 rounded-lg border border-dashed border-slate-800 text-center">
            Belum ada langkah alur ditambahkan. Klik &ldquo;Tambah Langkah&rdquo; untuk membuat kartu proses.
          </p>
        ) : (
          <div className="space-y-3">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-950/90 border border-slate-800 space-y-2 relative"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="text-xs font-bold text-amber-400/90">
                    Langkah #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStep(idx)}
                    className="p-1 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                    title="Hapus langkah ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] text-slate-400 mb-0.5">Nomor Urut</label>
                    <input
                      type="text"
                      value={step.stepNumber ?? ""}
                      onChange={(e) => handleStepChange(idx, "stepNumber", e.target.value)}
                      placeholder="01"
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500 font-mono text-center"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-slate-400 mb-0.5">Judul Langkah *</label>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => handleStepChange(idx, "title", e.target.value)}
                      placeholder="Contoh: Pengajuan Berkas Registrasi"
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-0.5">Deskripsi / Penjelasan Langkah *</label>
                  <textarea
                    rows={2}
                    value={step.description}
                    onChange={(e) => handleStepChange(idx, "description", e.target.value)}
                    placeholder="Jelaskan apa yang harus dilakukan pemohon pada langkah ini..."
                    className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Persyaratan Layanan */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
            Daftar Persyaratan Berkas ({requirements.length})
          </label>
          <button
            type="button"
            onClick={handleAddRequirement}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 rounded-md border border-amber-500/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Syarat
          </button>
        </div>

        {requirements.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-3 bg-slate-950/50 rounded-lg border border-dashed border-slate-800 text-center">
            Belum ada persyaratan ditambahkan.
          </p>
        ) : (
          <div className="space-y-2">
            {requirements.map((req, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 w-5 shrink-0 text-right">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={req}
                  onChange={(e) => handleRequirementChange(idx, e.target.value)}
                  placeholder="Contoh: Salinan Akta Pendirian Perusahaan..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveRequirement(idx)}
                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                  title="Hapus persyaratan"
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
