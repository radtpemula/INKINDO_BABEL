"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  House,
  Building2,
  Users,
  BriefcaseBusiness,
  Newspaper,
  Phone,
  Scale,
  Gavel,
  Handshake,
  CircleHelp,
  FileText,
  Award,
  BookOpen,
  Calendar,
  Globe,
  ShieldCheck,
  LogIn,
  UserPlus,
  Menu,
  X,
  Mail,
  MapPin,
} from "lucide-react";
import { topBarData, type NavItem } from "@/data/landing";
import type { PublicSiteSettings } from "@/lib/public/settings";
import { DesktopNavItem, MobileNavItem } from "./header";

const navIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  House,
  Home: House,
  Building2,
  Users,
  BriefcaseBusiness,
  Newspaper,
  Phone,
  Scale,
  Gavel,
  Handshake,
  CircleHelp,
  HelpCircle: CircleHelp,
  FileText,
  Award,
  BookOpen,
  Calendar,
  Globe,
  ShieldCheck,
};

interface HeaderProps {
  settings?: PublicSiteSettings;
  navItems?: readonly NavItem[];
}

export default function Header({ settings, navItems }: HeaderProps = {}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [expandedMobileMenus, setExpandedMobileMenus] = useState<Record<string, boolean>>({});
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const navLinks = navItems ?? [];

  const topbarPhone = settings?.topbar.phone ?? topBarData.phone;
  const topbarEmail = settings?.topbar.email ?? topBarData.email;
  const topbarLocation = settings?.topbar.location ?? "Pangkalpinang";
  const topbarWorkingHours = settings?.topbar.workingHours ?? topBarData.workingHours;
  const orgName = settings?.identity.orgName ?? "INKINDO BABEL";

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setActiveDropdown(null);
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleMouseEnter = (label: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setActiveDropdown(label);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 150);
  };

  const toggleMobileSubmenu = (label: string) => {
    setExpandedMobileMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const isItemActive = useCallback(
    (item: NavItem) => {
      if (item.href === "/" && pathname === "/") return true;
      if (item.href !== "/" && item.href !== "#" && pathname === item.href) return true;
      if (item.subItems) {
        return item.subItems.some((sub) => {
          if (pathname === sub.href) return true;
          if (sub.subItems) {
            return sub.subItems.some((g) => pathname === g.href);
          }
          return false;
        });
      }
      return false;
    },
    [pathname]
  );

  return (
    <header
      className={`w-full sticky top-0 z-50 bg-white transition-all duration-300 ${
        isScrolled
          ? "shadow-xs border-b border-[#E2E8F0] py-0"
          : "border-b border-[#E2E8F0]/80"
      }`}
    >
      {/* Top bar info */}
      <div
        className={`bg-[#0F172A] text-white text-xs px-4 sm:px-6 xl:px-8 hidden md:block overflow-hidden transition-all duration-300 ${
          isScrolled ? "max-h-0 py-0 opacity-0 pointer-events-none" : "max-h-12 min-h-[32px] py-1.5 sm:py-2 opacity-100"
        }`}
      >
        <div className="max-w-[1420px] 2xl:max-w-[1460px] mx-auto flex justify-between items-center text-xs font-medium text-slate-300">
          <div className="flex items-center space-x-6 sm:space-x-8">
            <span className="flex items-center gap-2 text-slate-300">
              <Phone className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>{topbarPhone}</span>
            </span>
            <span className="flex items-center gap-2 text-slate-300">
              <Mail className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>{topbarEmail}</span>
            </span>
            <span className="flex items-center gap-2 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>{topbarLocation}</span>
            </span>
          </div>
          <div className="text-slate-400">
            <span>{topbarWorkingHours}</span>
          </div>
        </div>
      </div>

      {/* Main navigation container */}
      <div
        className={`max-w-[1440px] 2xl:max-w-[1480px] mx-auto px-4 sm:px-5 xl:px-5 2xl:px-6 flex items-center justify-between gap-2 xl:gap-2.5 2xl:gap-4 transition-all duration-300 ${
          isScrolled ? "py-2 sm:py-2.5 min-h-[68px]" : "py-3 sm:py-3.5 xl:py-4 min-h-[84px] xl:min-h-[90px]"
        }`}
      >
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 shrink-0 rounded-md py-1 transition-transform duration-200 hover:opacity-95 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
          aria-label={`Beranda DPP ${orgName}`}
        >
          {!logoError ? (
            <Image
              src="/images/logo-inkindo.png"
              alt={`Logo DPP ${orgName}`}
              width={260}
              height={56}
              priority
              onError={() => setLogoError(true)}
              className="w-auto h-10 sm:h-11 lg:h-[46px] 2xl:h-[48px] object-contain transition-all duration-300"
            />
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-lg bg-[#0F172A] flex items-center justify-center text-white font-extrabold text-lg border border-[#334155] shadow-xs">
                <span className="font-serif italic font-black text-xl">I</span>
              </div>
              <div className="flex flex-col">
                <span className="text-base sm:text-lg lg:text-xl font-extrabold tracking-tight text-[#0F172A] leading-none">
                  {orgName.split(" ")[0] || "INKINDO"}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-[#D97706] uppercase mt-0.5 leading-tight">
                  {orgName.split(" ").slice(1).join(" ") || "BABEL"}
                </span>
              </div>
            </div>
          )}
        </Link>

        {/* Desktop Navigation Links with 3-Level Dropdowns & Flyouts */}
        <nav
          className="hidden xl:flex items-center gap-0.5 xl:gap-1 2xl:gap-1.5 select-none shrink-0"
          aria-label="Navigasi Utama"
        >
          {navLinks.map((link) => {
            const IconComponent = link.iconName ? navIconMap[link.iconName] : null;
            const isActive = isItemActive(link);
            const isOpen = activeDropdown === link.label;

            return (
              <DesktopNavItem
                key={link.label}
                link={link}
                pathname={pathname}
                isActive={isActive}
                isOpen={isOpen}
                onOpen={() => handleMouseEnter(link.label)}
                onClose={handleMouseLeave}
                onToggle={() => setActiveDropdown(isOpen ? null : link.label)}
                iconComponent={IconComponent}
              />
            );
          })}
        </nav>

        {/* Right CTA Actions: Login & Registrasi */}
        <div className="hidden sm:flex items-center gap-2 xl:gap-2 2xl:gap-2.5 shrink-0 select-none">
          <Link
            href="/login"
            className="group relative inline-flex items-center justify-center gap-1.5 text-[#1E293B] hover:text-[#D97706] hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#D97706] text-xs xl:text-[13px] 2xl:text-sm font-bold px-3 xl:px-3.5 2xl:px-4 h-9.5 xl:h-[40px] 2xl:h-[42px] rounded-lg transition-all duration-200 select-none caret-transparent cursor-pointer whitespace-nowrap shrink-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D97706]"
          >
            <LogIn
              className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 pointer-events-none"
              aria-hidden="true"
            />
            <span className="leading-none pointer-events-none whitespace-nowrap">Login</span>
          </Link>

          <Link
            href="/anggota/pendaftaran"
            className="group relative inline-flex items-center justify-center gap-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs xl:text-[13px] 2xl:text-sm font-bold px-3.5 xl:px-4 2xl:px-4.5 h-9.5 xl:h-[40px] 2xl:h-[42px] rounded-lg transition-all duration-200 shadow-xs active:translate-y-0 select-none caret-transparent cursor-pointer whitespace-nowrap shrink-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D97706]"
          >
            <UserPlus
              className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 pointer-events-none"
              aria-hidden="true"
            />
            <span className="leading-none pointer-events-none whitespace-nowrap">Registrasi</span>
          </Link>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="xl:hidden p-2 rounded-md text-[#1E293B] hover:bg-[#F8FAFC] hover:text-[#D97706] transition-colors duration-200 shrink-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] cursor-pointer"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        >
          {mobileMenuOpen ? (
            <X className="w-6 h-6 transition-transform duration-200" aria-hidden="true" />
          ) : (
            <Menu className="w-6 h-6 transition-transform duration-200" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Menu Accordion Drawer */}
      <div
        aria-hidden={!mobileMenuOpen}
        className={`xl:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-in-out bg-white ${
          mobileMenuOpen
            ? "grid-rows-[1fr] opacity-100 shadow-lg border-t border-[#E2E8F0]"
            : "grid-rows-[0fr] opacity-0 pointer-events-none invisible"
        }`}
      >
        <div className="overflow-hidden">
          <div className="max-h-[80vh] overflow-y-auto px-4 pt-3 pb-6 space-y-3">
          <nav className="flex flex-col space-y-1 select-none" aria-label="Navigasi Seluler">
            {navLinks.map((link) => {
              const IconComponent = link.iconName ? navIconMap[link.iconName] : null;
              const isActive = isItemActive(link);
              const isExpanded = expandedMobileMenus[link.label] ?? false;

              return (
                <MobileNavItem
                  key={link.label}
                  link={link}
                  pathname={pathname}
                  isActive={isActive}
                  isExpanded={isExpanded}
                  onToggleExpand={() => toggleMobileSubmenu(link.label)}
                  onCloseMobile={() => setMobileMenuOpen(false)}
                  iconComponent={IconComponent}
                />
              );
            })}
          </nav>

          {/* Mobile CTA Actions */}
          <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2 select-none">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 text-[#1E293B] hover:text-[#D97706] hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#D97706] text-sm font-semibold py-2.5 rounded-md transition-all duration-200 select-none caret-transparent cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D97706]"
            >
              <LogIn className="w-4 h-4 shrink-0 pointer-events-none" aria-hidden="true" />
              <span className="leading-none pointer-events-none">Login</span>
            </Link>

            <Link
              href="/anggota/pendaftaran"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold py-2.5 rounded-md transition-all duration-200 shadow-xs active:translate-y-0.5 select-none caret-transparent cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D97706]"
            >
              <UserPlus className="w-4 h-4 shrink-0 pointer-events-none" aria-hidden="true" />
              <span className="leading-none pointer-events-none">Registrasi</span>
            </Link>
          </div>
          </div>
        </div>
      </div>
    </header>
  );
}
