"use client";

import React, { useState, useRef, useCallback } from "react";
import { X, Loader2, AlertCircle, FileText } from "lucide-react";
import { DynamicPageFields } from "./DynamicPageFields";
import type { DynamicPageFormState } from "./DynamicPageFields";
import { rollbackDraftInlineUploadsAction } from "@/lib/admin/news-inline-action";
import type { DynamicPageItem, CreateDynamicPageInput, UpdateDynamicPageInput } from "@/lib/admin/dynamic-page-types";

interface DynamicPageModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: CreateDynamicPageInput | UpdateDynamicPageInput) => Promise<{ success: boolean; error?: string }>;
  readonly initialData: DynamicPageItem | null;
}

const DEFAULT_STATE: DynamicPageFormState = {
  title: "",
  slug: "",
  template: "ABOUT",
  category: "",
  excerpt: "",
  content: "",
  customData: "",
  metaTitle: "",
  metaDescription: "",
  isPublished: true,
};

const getInitialState = (initialData: DynamicPageItem | null): DynamicPageFormState => {
  if (!initialData) return DEFAULT_STATE;
  return {
    title: initialData.title,
    slug: initialData.slug,
    template: initialData.template,
    category: initialData.category || "",
    excerpt: initialData.excerpt || "",
    content: initialData.content,
    customData: initialData.customData || "",
    metaTitle: initialData.metaTitle || "",
    metaDescription: initialData.metaDescription || "",
    isPublished: initialData.isPublished,
  };
};

interface DynamicPageModalContentProps {
  readonly onClose: () => void;
  readonly onSubmit: (data: CreateDynamicPageInput | UpdateDynamicPageInput) => Promise<{ success: boolean; error?: string }>;
  readonly initialData: DynamicPageItem | null;
}

const DynamicPageModalContent: React.FC<DynamicPageModalContentProps> = ({
  onClose,
  onSubmit,
  initialData,
}) => {
  const [formState, setFormState] = useState<DynamicPageFormState>(() => getInitialState(initialData));
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof DynamicPageFormState, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCleaningUpInline, setIsCleaningUpInline] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const sessionInlineUploadsRef = useRef<Map<string, string>>(new Map());
  const hasUnknownSaveOutcomeRef = useRef(false);

  const isModalBusy = isSubmitting || isCleaningUpInline;

  const handleInlineImageUploaded = useCallback(
    ({ publicPath, uploadToken }: { publicPath: string; uploadToken: string }) => {
      sessionInlineUploadsRef.current.set(publicPath, uploadToken);
    },
    []
  );

  const handleCancelModal = useCallback(async () => {
    if (isModalBusy || submitLockRef.current) return;
    const uploads = Array.from(sessionInlineUploadsRef.current.entries()).map(([publicPath, uploadToken]) => ({
      publicPath,
      uploadToken,
    }));
    if (uploads.length > 0) {
      setIsCleaningUpInline(true);
      try {
        await rollbackDraftInlineUploadsAction({
          uploads,
          saveOutcome: hasUnknownSaveOutcomeRef.current ? "unknown" : "definite_failure",
        });
      } catch (err) {
        console.warn("[orphan-candidate] Gagal rollback gambar inline draft:", err);
      } finally {
        setIsCleaningUpInline(false);
      }
    }
    sessionInlineUploadsRef.current.clear();
    hasUnknownSaveOutcomeRef.current = false;
    onClose();
  }, [isModalBusy, onClose]);

  const handleChange = <K extends keyof DynamicPageFormState>(key: K, value: DynamicPageFormState[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = (): boolean => {
    const errors: Partial<Record<keyof DynamicPageFormState, string>> = {};
    if (!formState.title.trim()) {
      errors.title = "Judul halaman wajib diisi.";
    }
    if (!formState.slug.trim()) {
      errors.slug = "Slug URL wajib diisi.";
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(formState.slug.trim())) {
      errors.slug = "Format slug tidak valid (gunakan huruf kecil, angka, tanda strip, atau garis miring).";
    }
    if (!formState.content.trim()) {
      errors.content = "Konten halaman wajib diisi.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isModalBusy) return;
    if (!validate()) return;

    submitLockRef.current = true;
    setIsSubmitting(true);
    setServerError(null);
    hasUnknownSaveOutcomeRef.current = false;

    const inlineUploads = Array.from(sessionInlineUploadsRef.current.entries()).map(([publicPath, uploadToken]) => ({
      publicPath,
      uploadToken,
    }));

    const payload = initialData
      ? ({
          id: initialData.id,
          title: formState.title.trim(),
          slug: formState.slug.trim(),
          template: formState.template,
          category: formState.category.trim() || undefined,
          excerpt: formState.excerpt.trim() || undefined,
          content: formState.content,
          metaTitle: formState.metaTitle.trim() || undefined,
          metaDescription: formState.metaDescription.trim() || undefined,
          isPublished: formState.isPublished,
          inlineUploads,
        } as UpdateDynamicPageInput)
      : ({
          title: formState.title.trim(),
          slug: formState.slug.trim(),
          template: "ABOUT",
          category: formState.category.trim() || undefined,
          excerpt: formState.excerpt.trim() || undefined,
          content: formState.content,
          customData: undefined,
          metaTitle: formState.metaTitle.trim() || undefined,
          metaDescription: formState.metaDescription.trim() || undefined,
          isPublished: formState.isPublished,
          inlineUploads,
        } as CreateDynamicPageInput);

    try {
      const res = await onSubmit(payload);
      if (!res.success) {
        setServerError(res.error || "Gagal menyimpan halaman.");
      } else {
        sessionInlineUploadsRef.current.clear();
        hasUnknownSaveOutcomeRef.current = false;
        onClose();
      }
    } catch {
      hasUnknownSaveOutcomeRef.current = true;
      setServerError("Terjadi gangguan koneksi saat menyimpan halaman. Gambar tetap dipertahankan secara aman.");
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-modal-backdrop">
      <div className="w-full max-w-4xl max-h-[90vh] my-auto flex flex-col rounded-2xl bg-[#1E293B] border border-slate-700 shadow-2xl overflow-hidden animate-modal-panel">
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {initialData ? "Ubah Halaman Dinamis" : "Buat Halaman Dinamis Baru"}
            </h2>
          </div>
          <button
            type="button"
            disabled={isModalBusy}
            onClick={handleCancelModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {serverError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <DynamicPageFields
            formState={formState}
            formErrors={formErrors}
            onChange={handleChange}
            onInlineImageUploaded={handleInlineImageUploaded}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              disabled={isModalBusy}
              onClick={handleCancelModal}
              className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isModalBusy}
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-amber-500 hover:bg-amber-400 transition flex items-center gap-2 disabled:opacity-50 shadow-md shadow-amber-500/20"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{initialData ? "Simpan Perubahan" : "Terbitkan Halaman"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const DynamicPageModal: React.FC<DynamicPageModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  if (!isOpen) return null;

  return (
    <DynamicPageModalContent
      key={initialData?.id ?? "new"}
      onClose={onClose}
      onSubmit={onSubmit}
      initialData={initialData}
    />
  );
};
