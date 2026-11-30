"use client";

import React from "react";
import { Plus, Trash2, Users, Shield, FileText } from "lucide-react";
import { isValidMemberPhotoUrl } from "@/lib/security/image-path";

export interface OrganizationMember {
  readonly name: string;
  readonly role: string;
  readonly department?: string;
  readonly photoUrl?: string;
}

export interface OrganizationCustomData {
  readonly period?: string;
  readonly decreeNumber?: string;
  readonly members?: readonly OrganizationMember[];
}

interface OrganizationFieldsProps {
  readonly data: OrganizationCustomData;
  readonly onChange: (updated: OrganizationCustomData) => void;
}

export const OrganizationFields: React.FC<OrganizationFieldsProps> = ({ data, onChange }) => {
  const period = data.period ?? "";
  const decreeNumber = data.decreeNumber ?? "";
  const members = data.members ?? [];

  const handlePeriodChange = (val: string) => {
    onChange({ ...data, period: val });
  };

  const handleDecreeChange = (val: string) => {
    onChange({ ...data, decreeNumber: val });
  };

  const handleAddMember = () => {
    const newMember: OrganizationMember = {
      name: "",
      role: "",
      department: "",
      photoUrl: "",
    };
    onChange({ ...data, members: [...members, newMember] });
  };

  const handleMemberChange = (index: number, field: keyof OrganizationMember, val: string) => {
    const next = [...members];
    next[index] = { ...next[index], [field]: val };
    onChange({ ...data, members: next });
  };

  const handleRemoveMember = (index: number) => {
    onChange({ ...data, members: members.filter((_, i) => i !== index) });
  };

  return (
    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-5">
      <div className="border-b border-slate-800 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-amber-400" />
          Data Khusus Template Organisasi / Struktur
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Kolom di bawah ini akan dirender pada badge periode, nomor SK, dan kartu daftar dewan pengurus.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
            <Shield className="w-3 h-3 text-amber-400" />
            Periode Kepengurusan
          </label>
          <input
            type="text"
            value={period}
            onChange={(e) => handlePeriodChange(e.target.value)}
            placeholder="Contoh: 2023 - 2026"
            className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
            <FileText className="w-3 h-3 text-amber-400" />
            Nomor Surat Keputusan (SK)
          </label>
          <input
            type="text"
            value={decreeNumber}
            onChange={(e) => handleDecreeChange(e.target.value)}
            placeholder="Contoh: SK-DPP/012/INKINDO/2023"
            className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-amber-400" />
            Daftar Susunan Pengurus ({members.length})
          </label>
          <button
            type="button"
            onClick={handleAddMember}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 rounded-md border border-amber-500/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Pengurus
          </button>
        </div>

        {members.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-3 bg-slate-950/50 rounded-lg border border-dashed border-slate-800 text-center">
            Belum ada anggota pengurus. Klik &ldquo;Tambah Pengurus&rdquo; untuk menambahkan kartu kepengurusan.
          </p>
        ) : (
          <div className="space-y-3">
            {members.map((member, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-950/90 border border-slate-800 space-y-2 relative"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="text-xs font-bold text-amber-400/90">
                    Pengurus #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(idx)}
                    className="p-1 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors"
                    title="Hapus pengurus ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-0.5">Nama Lengkap & Gelar *</label>
                    <input
                      type="text"
                      value={member.name}
                      onChange={(e) => handleMemberChange(idx, "name", e.target.value)}
                      placeholder="Ir. Budi Santoso, MT"
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-0.5">Jabatan / Posisi *</label>
                    <input
                      type="text"
                      value={member.role}
                      onChange={(e) => handleMemberChange(idx, "role", e.target.value)}
                      placeholder="Ketua / Sekretaris / Bendahara"
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-0.5">Departemen / Bidang (Opsional)</label>
                    <input
                      type="text"
                      value={member.department ?? ""}
                      onChange={(e) => handleMemberChange(idx, "department", e.target.value)}
                      placeholder="Bidang Sertifikasi & Hukum"
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-0.5">Foto URL / Path (Opsional)</label>
                    <input
                      type="text"
                      value={member.photoUrl ?? ""}
                      onChange={(e) => handleMemberChange(idx, "photoUrl", e.target.value)}
                      placeholder="/uploads/... atau /images/pengurus/budi.jpg"
                      className={`w-full px-2.5 py-1 rounded bg-slate-900 border text-xs text-white placeholder-slate-500 focus:outline-hidden ${
                        isValidMemberPhotoUrl(member.photoUrl)
                          ? "border-slate-700 focus:border-amber-500"
                          : "border-red-500 focus:border-red-400"
                      }`}
                    />
                    {!isValidMemberPhotoUrl(member.photoUrl) ? (
                      <p className="text-[11px] text-red-400 mt-1">
                        URL foto tidak valid. Gunakan path internal /uploads/... atau /images/... berformat .jpg, .jpeg, .png, atau .webp (atau kosongkan).
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Kosongkan jika tidak ada foto, atau gunakan path internal seperti /uploads/... atau /images/...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
