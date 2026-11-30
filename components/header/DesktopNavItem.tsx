"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { NavItem } from "@/data/landing";
import { DesktopSubFlyout } from "./DesktopSubFlyout";

interface DesktopNavItemProps {
  readonly link: NavItem;
  readonly pathname: string;
  readonly isActive: boolean;
  readonly isOpen: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  readonly onToggle: () => void;
  readonly iconComponent: React.ComponentType<{ className?: string }> | null;
}

function ActiveIndicator({ isActive }: { readonly isActive: boolean }) {
  return (
    <span
      className={`absolute -bottom-1 left-1.5 right-1.5 h-0.5 bg-[#D97706] rounded-full transition-all duration-300 pointer-events-none ${
        isActive ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0 group-hover:opacity-60 group-hover:scale-x-100"
      }`}
      aria-hidden="true"
    />
  );
}

export function DesktopNavItem({
  link,
  pathname,
  isActive,
  isOpen,
  onOpen,
  onClose,
  onToggle,
  iconComponent: IconComponent,
}: DesktopNavItemProps) {
  const [activeSubDropdown, setActiveSubDropdown] = useState<string | null>(null);
  const [flyoutSide, setFlyoutSide] = useState<"left" | "right">("right");
  const subTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setActiveSubDropdown(null);
    }
  }

  const handleSubMouseEnter = (label: string, e: React.MouseEvent<HTMLElement>) => {
    if (subTimeoutRef.current) {
      clearTimeout(subTimeoutRef.current);
      subTimeoutRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceOnRight = window.innerWidth - rect.right;
    setFlyoutSide(spaceOnRight < 240 ? "left" : "right");
    setActiveSubDropdown(label);
  };

  const handleSubMouseLeave = () => {
    if (subTimeoutRef.current) {
      clearTimeout(subTimeoutRef.current);
    }
    subTimeoutRef.current = setTimeout(() => {
      setActiveSubDropdown(null);
    }, 150);
  };

  const hasSubmenu = Boolean(link.subItems && link.subItems.length > 0);

  if (hasSubmenu) {
    return (
      <div
        className="relative"
        onMouseEnter={onOpen}
        onMouseLeave={onClose}
      >
        <button
          type="button"
          onClick={onToggle}
          className={`group relative flex flex-col items-center justify-center text-center px-1.5 xl:px-2 2xl:px-2.5 py-1 transition-colors duration-200 rounded-md select-none caret-transparent cursor-pointer whitespace-nowrap shrink-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 ${
            isActive || isOpen
              ? "text-[#D97706]"
              : "text-[#1E293B] hover:text-[#D97706]"
          }`}
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          {IconComponent && (
            <IconComponent
              className={`w-[19px] h-[19px] 2xl:w-[20.5px] 2xl:h-[20.5px] mb-1 shrink-0 pointer-events-none transition-transform duration-200 group-hover:scale-105 ${
                isActive || isOpen
                  ? "text-[#D97706]"
                  : "text-slate-500 group-hover:text-[#D97706]"
              }`}
              aria-hidden="true"
            />
          )}
          <span className="text-[13.5px] 2xl:text-[14px] font-medium leading-tight select-none pointer-events-none whitespace-nowrap">
            <span className={isActive || isOpen ? "font-semibold" : ""}>
              {link.label}
            </span>
          </span>

          <ActiveIndicator isActive={isActive} />
        </button>

        {isOpen && (
          <div
            className="absolute left-1/2 -translate-x-1/2 top-full pt-1.5 z-50 w-56 sm:w-60 animate-in fade-in slide-in-from-top-1 duration-150"
            role="menu"
            aria-orientation="vertical"
            aria-labelledby={link.label}
          >
            <div className="bg-white rounded-lg shadow-md border border-[#E2E8F0] py-1">
              {link.subItems?.map((sub) => {
                const hasChildren = Boolean(sub.subItems && sub.subItems.length > 0);
                const isSubActive =
                  pathname === sub.href ||
                  Boolean(sub.subItems?.some((g) => pathname === g.href));
                const isSubOpen = activeSubDropdown === sub.label;
                const isSubExternal =
                  sub.target === "_blank" ||
                  sub.href.startsWith("http://") ||
                  sub.href.startsWith("https://");

                if (hasChildren) {
                  return (
                    <div
                      key={sub.label}
                      className="relative"
                      onMouseEnter={(e) => handleSubMouseEnter(sub.label, e)}
                      onMouseLeave={handleSubMouseLeave}
                    >
                      {sub.href === "#" ? (
                        <button
                          type="button"
                          onClick={() => setActiveSubDropdown(isSubOpen ? null : sub.label)}
                          className={`w-full flex items-center justify-between px-3.5 py-1.5 text-xs xl:text-[13px] font-medium transition-colors duration-150 select-none cursor-pointer ${
                            isSubActive || isSubOpen
                              ? "bg-[#F8FAFC] text-[#D97706] font-semibold"
                              : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
                          }`}
                          aria-expanded={isSubOpen}
                          aria-haspopup="true"
                        >
                          <span className="truncate pr-2">{sub.label}</span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-[#D97706]" />
                        </button>
                      ) : (
                        <div
                          className={`flex items-center justify-between transition-colors duration-150 select-none ${
                            isSubActive || isSubOpen
                              ? "bg-[#F8FAFC] text-[#D97706] font-semibold"
                              : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
                          }`}
                        >
                          <Link
                            href={sub.href}
                            target={sub.target ?? (isSubExternal ? "_blank" : undefined)}
                            rel={isSubExternal || sub.target === "_blank" ? "noopener noreferrer" : undefined}
                            onClick={onClose}
                            role="menuitem"
                            className="flex-1 min-w-0 px-3.5 py-1.5 text-xs xl:text-[13px] font-medium truncate cursor-pointer"
                          >
                            <span className="truncate block">{sub.label}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveSubDropdown(isSubOpen ? null : sub.label);
                            }}
                            className="p-1.5 pr-2.5 text-slate-400 hover:text-[#D97706] cursor-pointer"
                            aria-expanded={isSubOpen}
                            aria-haspopup="true"
                            aria-label={`Buka sub-submenu ${sub.label}`}
                          >
                            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        </div>
                      )}

                      {isSubOpen && (
                        <DesktopSubFlyout
                          subLabel={sub.label}
                          subItems={sub.subItems}
                          flyoutSide={flyoutSide}
                          pathname={pathname}
                        />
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
                    role="menuitem"
                    className={`block px-3.5 py-1.5 text-xs xl:text-[13px] font-medium transition-colors duration-150 select-none cursor-pointer ${
                      isSubActive ? "bg-[#F8FAFC] text-[#D97706] font-semibold" : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
                    }`}
                  >
                    <span className="truncate block">{sub.label}</span>
                  </Link>
                );
              })}
            </div>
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
      className={`group relative flex flex-col items-center justify-center text-center px-1.5 xl:px-2 2xl:px-2.5 py-1 transition-colors duration-200 rounded-md select-none caret-transparent cursor-pointer whitespace-nowrap shrink-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 ${
        isActive ? "text-[#D97706]" : "text-[#1E293B] hover:text-[#D97706]"
      }`}
    >
      {IconComponent && (
        <IconComponent
          className={`w-[19px] h-[19px] 2xl:w-[20.5px] 2xl:h-[20.5px] mb-1 shrink-0 pointer-events-none transition-transform duration-200 group-hover:scale-105 ${
            isActive ? "text-[#D97706]" : "text-slate-500 group-hover:text-[#D97706]"
          }`}
          aria-hidden="true"
        />
      )}
      <span className="text-[13.5px] 2xl:text-[14px] font-medium leading-tight select-none pointer-events-none whitespace-nowrap">
        <span className={isActive ? "font-semibold" : ""}>{link.label}</span>
      </span>

      <ActiveIndicator isActive={isActive} />
    </Link>
  );
}
