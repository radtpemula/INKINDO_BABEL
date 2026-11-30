import React from "react";
import Link from "next/link";
import type { SubNavItem } from "@/data/landing";

interface DesktopSubFlyoutProps {
  readonly subLabel: string;
  readonly subItems: readonly SubNavItem[] | undefined;
  readonly flyoutSide: "left" | "right";
  readonly pathname: string;
}

export function DesktopSubFlyout({
  subLabel,
  subItems,
  flyoutSide,
  pathname,
}: DesktopSubFlyoutProps) {
  return (
    <div
      className={`absolute top-0 z-50 w-52 sm:w-56 animate-in fade-in duration-150 ${
        flyoutSide === "left" ? "right-full mr-1.5" : "left-full ml-1.5"
      }`}
      role="menu"
      aria-label={`Sub-submenu ${subLabel}`}
    >
      <div className="bg-white rounded-lg shadow-md border border-[#E2E8F0] py-1">
        {subItems?.map((grandchild: SubNavItem) => {
          const isGrandActive = pathname === grandchild.href;
          const isGrandExternal =
            grandchild.target === "_blank" ||
            grandchild.href.startsWith("http://") ||
            grandchild.href.startsWith("https://");
          return (
            <Link
              key={grandchild.label}
              href={grandchild.href}
              target={grandchild.target ?? (isGrandExternal ? "_blank" : undefined)}
              rel={isGrandExternal || grandchild.target === "_blank" ? "noopener noreferrer" : undefined}
              role="menuitem"
              className={`block px-3.5 py-1.5 text-xs xl:text-[12.5px] font-normal transition-colors duration-150 select-none cursor-pointer ${
                isGrandActive
                  ? "bg-[#F8FAFC] text-[#D97706] font-semibold"
                  : "text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706]"
              }`}
            >
              <span className="truncate block">{grandchild.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
