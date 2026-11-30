"use client";

import React from "react";
import { NavigationIconPicker } from "./NavigationIconPicker";

export interface NavigationSettingsFieldsProps {
  readonly target: "_self" | "_blank";
  readonly onChangeTarget: (target: "_self" | "_blank") => void;
  readonly sortOrder: number;
  readonly onChangeSortOrder: (order: number) => void;
  readonly isActive: boolean;
  readonly onChangeIsActive: (active: boolean) => void;
  readonly showTargetAndOrder: boolean;
  readonly isRootLevel?: boolean;
  readonly iconName?: string | null;
  readonly onChangeIconName?: (iconName: string | null) => void;
  readonly disabled?: boolean;
}

export function NavigationSettingsFields({
  target,
  onChangeTarget,
  sortOrder,
  onChangeSortOrder,
  isActive,
  onChangeIsActive,
  showTargetAndOrder,
  isRootLevel,
  iconName,
  onChangeIconName,
  disabled,
}: NavigationSettingsFieldsProps): React.JSX.Element {
  return (
    <>
      {isRootLevel && onChangeIconName && (
        <NavigationIconPicker
          value={iconName ?? null}
          onChange={onChangeIconName}
          disabled={disabled}
        />
      )}

      {showTargetAndOrder && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Target Tautan
            </label>
            <select
              value={target}
              onChange={(e) => onChangeTarget(e.target.value as "_self" | "_blank")}
              disabled={disabled}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500"
            >
              <option value="_self">Tab Saat Ini (_self)</option>
              <option value="_blank">Tab Baru (_blank)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Urutan Tampil
            </label>
            <input
              type="number"
              value={sortOrder}
              disabled={disabled}
              onChange={(e) => onChangeSortOrder(parseInt(e.target.value, 10) || 0)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:outline-hidden focus:border-amber-500"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-900/60 border border-slate-700/60">
        <div>
          <div className="text-sm font-medium text-white">Status Tampil</div>
          <div className="text-xs text-slate-400">
            {isActive ? "Tampil di navigasi publik website" : "Disembunyikan dari navigasi"}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          disabled={disabled}
          onClick={() => onChangeIsActive(!isActive)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
            isActive ? "bg-amber-600" : "bg-slate-700"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
              isActive ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </>
  );
}
