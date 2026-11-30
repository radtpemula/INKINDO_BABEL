"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/data/landing";

interface MobileNavItemProps {
  readonly link: NavItem;
  readonly pathname: string;
  readonly isActive: boolean;
  readonly isExpanded: boolean;
  readonly onToggleExpand: () => void;
  readonly onCloseMobile: () => void;
  readonly iconComponent: React.ComponentType<{ className?: string }> | null;
}

export function MobileNavItem({
  link,
  pathname,
  isActive,
  isExpanded,
  onToggleExpand,
  onCloseMobile,
  iconComponent: IconComponent,
}: MobileNavItemProps) {
  const [expandedSubmenus, setExpandedSubmenus] = useState<Record<string, boolean>>({});

  const toggleSubmenu = (label: string) => {
    setExpandedSubmenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const hasSubmenu = Boolean(link.subItems && link.subItems.length > 0);

  if (hasSubmenu) {
    return (
      <div className="border-b border-[#E2E8F0] last:border-b-0 pb-1">
        <button
          type="button"
          onClick={onToggleExpand}
          className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-all duration-200 select-none cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] ${
            isActive
              ? "bg-[#F8FAFC] text-[#D97706] font-semibold"
              : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
          }`}
          aria-expanded={isExpanded}
        >
          <span className="flex items-center gap-3 pointer-events-none select-none">
            {IconComponent && (
              <IconComponent
                className={`w-[19px] h-[19px] shrink-0 ${
                  isActive ? "text-[#D97706]" : "text-slate-500"
                }`}
                aria-hidden="true"
              />
            )}
            <span className="leading-none">{link.label}</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isExpanded ? "rotate-180 text-[#D97706]" : "text-slate-400"
            }`}
            aria-hidden="true"
          />
        </button>

        {isExpanded && (
          <div className="pl-6 pr-2 py-1 space-y-1 bg-[#F8FAFC] rounded-md mt-1 border border-[#E2E8F0]">
            {link.subItems?.map((sub) => {
              const hasChildren = Boolean(sub.subItems && sub.subItems.length > 0);
              const isSubExpanded = expandedSubmenus[sub.label] ?? false;
              const isSubActive =
                pathname === sub.href ||
                Boolean(sub.subItems?.some((g) => pathname === g.href));
              const isSubExternal =
                sub.target === "_blank" ||
                sub.href.startsWith("http://") ||
                sub.href.startsWith("https://");

              if (hasChildren) {
                return (
                  <div key={sub.label} className="border-b border-slate-200/60 last:border-b-0 pb-1">
                    <div className="flex items-center justify-between">
                      {sub.href === "#" ? (
                        <button
                          type="button"
                          onClick={() => toggleSubmenu(sub.label)}
                          aria-expanded={isSubExpanded}
                          className={`w-full flex items-center justify-between py-2 px-2 text-xs font-medium rounded transition-colors duration-150 cursor-pointer ${
                            isSubActive
                              ? "text-[#D97706] font-semibold bg-white"
                              : "text-slate-700 hover:text-[#D97706] hover:bg-white"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isSubExpanded ? "rotate-180 text-[#D97706]" : "text-slate-400"
                            }`}
                          />
                        </button>
                      ) : (
                        <>
                          <Link
                            href={sub.href}
                            target={sub.target ?? (isSubExternal ? "_blank" : undefined)}
                            rel={isSubExternal || sub.target === "_blank" ? "noopener noreferrer" : undefined}
                            onClick={onCloseMobile}
                            className={`flex-1 py-2 px-2 text-xs font-medium rounded transition-colors duration-150 truncate ${
                              isSubActive
                                ? "text-[#D97706] font-semibold bg-white"
                                : "text-slate-700 hover:text-[#D97706] hover:bg-white"
                            }`}
                          >
                            <span>{sub.label}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleSubmenu(sub.label)}
                            className="p-2 text-slate-400 hover:text-[#D97706] cursor-pointer"
                            aria-label={`Buka sub-submenu ${sub.label}`}
                            aria-expanded={isSubExpanded}
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isSubExpanded ? "rotate-180 text-[#D97706]" : "text-slate-400"
                              }`}
                            />
                          </button>
                        </>
                      )}
                    </div>

                    {isSubExpanded && (
                      <div className="pl-4 pr-1 py-1 space-y-1 bg-white rounded mt-0.5 border border-slate-200/80">
                        {sub.subItems?.map((g) => {
                          const isGActive = pathname === g.href;
                          const isGExternal =
                            g.target === "_blank" ||
                            g.href.startsWith("http://") ||
                            g.href.startsWith("https://");
                          return (
                            <Link
                              key={g.label}
                              href={g.href}
                              target={g.target ?? (isGExternal ? "_blank" : undefined)}
                              rel={isGExternal || g.target === "_blank" ? "noopener noreferrer" : undefined}
                              onClick={onCloseMobile}
                              className={`block py-1.5 px-2 text-xs font-normal rounded transition-colors duration-150 ${
                                isGActive
                                  ? "text-[#D97706] font-semibold bg-slate-50"
                                  : "text-slate-600 hover:text-[#D97706] hover:bg-slate-50"
                              }`}
                            >
                              <span className="truncate">{g.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={sub.label}
                  href={sub.href}
                  target={sub.target ?? (isSubExternal ? "_blank" : undefined)}
                  rel={isSubExternal || sub.target === "_blank" ? "noopener noreferrer" : undefined}
                  onClick={onCloseMobile}
                  className={`flex items-center justify-between py-2 px-2 text-xs font-medium rounded transition-colors duration-150 ${
                    isSubActive
                      ? "text-[#D97706] font-semibold bg-white"
                      : "text-slate-700 hover:text-[#D97706] hover:bg-white"
                  }`}
                >
                  <span>{sub.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const isExternal =
    link.target === "_blank" ||
    link.href.startsWith("http://") ||
    link.href.startsWith("https://");

  return (
    <Link
      href={link.href}
      target={link.target ?? (isExternal ? "_blank" : undefined)}
      rel={isExternal || link.target === "_blank" ? "noopener noreferrer" : undefined}
      onClick={onCloseMobile}
      className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors duration-200 select-none ${
        isActive
          ? "bg-[#F8FAFC] text-[#D97706] font-semibold"
          : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
      }`}
    >
      {IconComponent && (
        <IconComponent
          className={`w-[19px] h-[19px] shrink-0 ${
            isActive ? "text-[#D97706]" : "text-slate-500"
          }`}
          aria-hidden="true"
        />
      )}
      <span>{link.label}</span>
    </Link>
  );
}
