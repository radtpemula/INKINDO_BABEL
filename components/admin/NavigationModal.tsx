"use client";

import React, { useState, useEffect } from "react";
import { Save, AlertCircle } from "lucide-react";
import type {
  NavigationItemData,
  CreateNavigationWithPageInput,
  UpdateNavigationItemInput,
  NavigationDestinationType,
} from "@/lib/admin/navigation-types";
import type { PageTemplate } from "@/lib/admin/dynamic-page-types";
import { generateAutoSlug } from "@/lib/admin/navigation-slug-helper";
import { getExistingPagesForMenuAction } from "@/lib/admin/navigation-page-query";
import {
  NavigationDestinationFields,
  type ExistingPageOption,
} from "./NavigationDestinationFields";
import { NavigationBasicFields } from "./NavigationBasicFields";
import { NavigationSettingsFields } from "./NavigationSettingsFields";
import { NavigationModalHeader } from "./NavigationModalHeader";
import {
  validateAndBuildNavPayload,
  getAvailableParentOptions,
  findParentInTree,
} from "./navigation-modal-helper";

export type NavigationModalSubmitPayload =
  | CreateNavigationWithPageInput
  | UpdateNavigationItemInput;

export interface NavigationModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (input: NavigationModalSubmitPayload) => Promise<boolean>;
  readonly initialData?: NavigationItemData | null;
  readonly parents: readonly NavigationItemData[];
}

interface NavigationModalContentProps {
  readonly onClose: () => void;
  readonly onSubmit: (input: NavigationModalSubmitPayload) => Promise<boolean>;
  readonly initialData?: NavigationItemData | null;
  readonly parents: readonly NavigationItemData[];
}

function NavigationModalContent({
  onClose,
  onSubmit,
  initialData,
  parents,
}: NavigationModalContentProps): React.JSX.Element {
  const isEditMode = Boolean(initialData && initialData.id);
  const [title, setTitle] = useState(initialData?.title || "");
  const [parentId, setParentId] = useState<string>(initialData?.parentId || "");
  const [iconName, setIconName] = useState<string | null>(initialData?.iconName ?? null);
  const [target, setTarget] = useState<"_self" | "_blank">(
    initialData?.target === "_blank" ? "_blank" : "_self"
  );
  const [sortOrder, setSortOrder] = useState(initialData?.sortOrder ?? parents.length);
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [path, setPath] = useState(initialData?.path || "");

  const [destinationType, setDestinationType] =
    useState<NavigationDestinationType>("NEW_PAGE");
  const [pageTemplate, setPageTemplate] = useState<PageTemplate>("ABOUT");
  const [existingPageSlug, setExistingPageSlug] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [existingPages, setExistingPages] = useState<readonly ExistingPageOption[]>([]);
  const [isLoadingPages, setIsLoadingPages] = useState(!isEditMode);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (!isEditMode) {
      void getExistingPagesForMenuAction().then((res) => {
        if (isMounted) {
          setIsLoadingPages(false);
          if (res.success && res.data) {
            setExistingPages(res.data);
          }
        }
      });
    }
    return () => {
      isMounted = false;
    };
  }, [isEditMode]);

  const parentLookup = findParentInTree(parents, parentId);
  const autoSlug = generateAutoSlug(
    title,
    parentLookup ? { ...parentLookup.item, parent: parentLookup.parent } : undefined
  );
  const previewPath = autoSlug ? `/${autoSlug}` : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateAndBuildNavPayload({
      isEditMode,
      initialData,
      title,
      path,
      parentId,
      target,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      iconName,
      destinationType,
      pageTemplate,
      existingPageSlug,
      customUrl,
      previewPath,
    });

    if (!result.success) {
      setErrorMessage(result.error);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    const ok = await onSubmit(result.payload);
    setIsSubmitting(false);
    if (ok) onClose();
  };

  const parentOptions = getAvailableParentOptions(parents, initialData);
  const selectedParentOpt = parentOptions.find((p) => p.id === parentId);
  const targetLevel: 1 | 2 | 3 = !parentId ? 1 : selectedParentOpt?.level === 2 ? 3 : 2;
  const hasGrandchildren = Boolean(
    initialData?.children?.some((c) => c.children && c.children.length > 0)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-modal-backdrop">
      <div className="w-full max-w-xl bg-[#1E293B] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-panel">
        <NavigationModalHeader
          isEditMode={isEditMode}
          isSubmitting={isSubmitting}
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <NavigationBasicFields
            isEditMode={isEditMode}
            parentId={parentId}
            onChangeParentId={(nextParent) => {
              setParentId(nextParent);
              if (nextParent) {
                setIconName(null);
                const opt = parentOptions.find((p) => p.id === nextParent);
                if (opt?.level === 2 && destinationType === "DROPDOWN_ONLY") {
                  setDestinationType("NEW_PAGE");
                }
              }
            }}
            parentOptions={parentOptions}
            disabledHierarchy={hasGrandchildren}
            title={title}
            onChangeTitle={setTitle}
            path={path}
            onChangePath={setPath}
            targetLevel={targetLevel}
            disabled={isSubmitting}
          />

          {!isEditMode && (
            <NavigationDestinationFields
              destinationType={destinationType}
              onChangeDestinationType={setDestinationType}
              pageTemplate={pageTemplate}
              onChangePageTemplate={setPageTemplate}
              existingPageSlug={existingPageSlug}
              onChangeExistingPageSlug={setExistingPageSlug}
              existingPages={existingPages}
              isLoadingPages={isLoadingPages}
              customUrl={customUrl}
              onChangeCustomUrl={setCustomUrl}
              previewPath={previewPath}
              isSubmenu={Boolean(parentId)}
              targetLevel={targetLevel}
              disabled={isSubmitting}
            />
          )}

          <NavigationSettingsFields
            target={target}
            onChangeTarget={setTarget}
            sortOrder={sortOrder}
            onChangeSortOrder={setSortOrder}
            isActive={isActive}
            onChangeIsActive={setIsActive}
            showTargetAndOrder={isEditMode || destinationType !== "DROPDOWN_ONLY"}
            isRootLevel={!parentId}
            iconName={iconName}
            onChangeIconName={setIconName}
            disabled={isSubmitting}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-50 transition shadow-lg shadow-amber-600/20"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? "Menyimpan..."
                  : isEditMode
                  ? "Simpan Perubahan"
                  : destinationType === "NEW_PAGE"
                  ? "Simpan Menu & Buat Halaman"
                  : "Simpan Menu"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NavigationModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  parents,
}: NavigationModalProps): React.JSX.Element | null {
  if (!isOpen) return null;

  return (
    <NavigationModalContent
      key={initialData?.id ?? "new"}
      onClose={onClose}
      onSubmit={onSubmit}
      initialData={initialData}
      parents={parents}
    />
  );
}
