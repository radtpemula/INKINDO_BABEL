// components/dynamic-pages/AboutSidebarNav.tsx
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";
import type { NavItem, SubNavItem } from "@/data/landing";

export function normalizeNavigationPath(rawPath: string | null | undefined): string {
  if (!rawPath) return "";
  const trimmed = rawPath.trim();
  if (trimmed === "#") return "#";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("//")) {
    return trimmed;
  }
  const clean = trimmed.split("?")[0].split("#")[0].replace(/^\/+|\/+$/g, "").toLowerCase();
  return clean ? `/${clean}` : "/";
}

export function findMatchingNavGroup(
  navItems: readonly NavItem[] | undefined,
  pageSlug: string
): NavItem | null {
  if (!navItems || navItems.length === 0) return null;
  const currentPath = normalizeNavigationPath(pageSlug);
  if (!currentPath || currentPath === "#") return null;

  for (const root of navItems) {
    if (normalizeNavigationPath(root.href) === currentPath) {
      return root;
    }
    if (root.subItems && root.subItems.length > 0) {
      for (const sub of root.subItems) {
        if (normalizeNavigationPath(sub.href) === currentPath) {
          return root;
        }
        if (sub.subItems && sub.subItems.length > 0) {
          for (const grandchild of sub.subItems) {
            if (normalizeNavigationPath(grandchild.href) === currentPath) {
              return root;
            }
          }
        }
      }
    }
  }

  return null;
}

interface AboutSidebarNavProps {
  currentSlug: string;
  navItems?: readonly NavItem[];
}

export function AboutSidebarNav({ currentSlug, navItems }: AboutSidebarNavProps) {
  const currentPath = normalizeNavigationPath(currentSlug);
  const matchedGroup = findMatchingNavGroup(navItems, currentSlug);

  if (!matchedGroup || !matchedGroup.subItems || matchedGroup.subItems.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="bg-[#0F172A] text-white px-5 py-3.5 border-b border-slate-800">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            INFORMASI HALAMAN
          </span>
        </div>
        <div className="p-5 text-xs sm:text-sm text-slate-600 space-y-3">
          <p className="leading-relaxed">
            Halaman profil resmi Ikatan Nasional Konsultan Indonesia (INKINDO) Dewan Pengurus Provinsi Kepulauan Bangka Belitung.
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-[#D97706] font-semibold">
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Profil Organisasi</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <nav
      aria-label={`Navigasi ${matchedGroup.label}`}
      className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden"
    >
      <div className="bg-[#0F172A] text-white px-5 py-3.5 border-b border-slate-800">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
          {matchedGroup.label}
        </span>
      </div>

      <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
        {matchedGroup.subItems.map((subItem, idx) => (
          <SubmenuTreeItem
            key={`${subItem.label}-${idx}`}
            item={subItem}
            currentPath={currentPath}
          />
        ))}
      </ul>
    </nav>
  );
}

interface SubmenuTreeItemProps {
  item: SubNavItem;
  currentPath: string;
}

function SubmenuTreeItem({ item, currentPath }: SubmenuTreeItemProps) {
  const isDropdownOnly = item.href === "#";
  const itemPath = normalizeNavigationPath(item.href);
  const isActive = !isDropdownOnly && itemPath === currentPath;
  const isExternal = item.target === "_blank";
  const hasGrandchildren = Boolean(item.subItems && item.subItems.length > 0);

  return (
    <li className="bg-white">
      {isDropdownOnly ? (
        <div className="px-5 py-2.5 font-bold text-xs uppercase tracking-wider text-slate-500 bg-slate-50/70 border-l-4 border-l-transparent">
          <span>{item.label}</span>
        </div>
      ) : (
        <Link
          href={item.href}
          target={item.target || "_self"}
          rel={isExternal ? "noopener noreferrer" : undefined}
          aria-current={isActive ? "page" : undefined}
          className={`group flex items-center justify-between px-5 py-3.5 transition-colors duration-150 focus:outline-hidden focus-visible:underline ${
            isActive
              ? "font-bold text-[#0F172A] bg-slate-50 border-l-4 border-l-[#D97706]"
              : "font-medium text-slate-600 hover:text-[#0F172A] hover:bg-slate-50 border-l-4 border-l-transparent"
          }`}
        >
          <span className="truncate">{item.label}</span>
          <ChevronRight
            className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${isActive ? "text-[#D97706]" : "text-slate-300 group-hover:text-slate-400"}`}
            aria-hidden="true"
          />
        </Link>
      )}

      {hasGrandchildren && item.subItems && (
        <ul className="divide-y divide-slate-100/70 bg-slate-50/40">
          {item.subItems.map((grandchild, gIdx) => {
            const isGrandchildDropdown = grandchild.href === "#";
            const grandchildPath = normalizeNavigationPath(grandchild.href);
            const isGrandchildActive = !isGrandchildDropdown && grandchildPath === currentPath;
            const isGrandchildExternal = grandchild.target === "_blank";

            return (
              <li key={`${grandchild.label}-${gIdx}`}>
                {isGrandchildDropdown ? (
                  <div className="pl-9 pr-5 py-2 font-semibold text-xs text-slate-400">
                    <span>{grandchild.label}</span>
                  </div>
                ) : (
                  <Link
                    href={grandchild.href}
                    target={grandchild.target || "_self"}
                    rel={isGrandchildExternal ? "noopener noreferrer" : undefined}
                    aria-current={isGrandchildActive ? "page" : undefined}
                    className={`group flex items-center justify-between pl-9 pr-5 py-2.5 text-xs transition-colors duration-150 focus:outline-hidden focus-visible:underline ${
                      isGrandchildActive
                        ? "font-bold text-[#0F172A] bg-slate-100/80 border-l-4 border-l-[#D97706]"
                        : "font-medium text-slate-600 hover:text-[#0F172A] hover:bg-slate-50 border-l-4 border-l-transparent"
                    }`}
                  >
                    <span className="truncate">{grandchild.label}</span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                        isGrandchildActive ? "text-[#D97706]" : "text-slate-300 group-hover:text-slate-400"
                      }`}
                      aria-hidden="true"
                    />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
