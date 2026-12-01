// components/admin/types.ts
// Strict TypeScript types for INKINDO BABEL Admin Dashboard components
// URL-agnostic design: does not bind to any specific route or prefix.

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export interface AdminProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  role: AdminRole;
  avatarUrl?: string;
}

export type AdminIconName =
  | "LayoutDashboard"
  | "FileText"
  | "Menu"
  | "Newspaper"
  | "FileCheck"
  | "Gavel"
  | "Handshake"
  | "Settings"
  | "Users"
  | "Shield"
  | "LogOut"
  | "ChevronRight"
  | "ChevronDown"
  | "Bell"
  | "Search"
  | "SlidersHorizontal"
  | "Briefcase";

export interface AdminNavItem {
  id: string;
  label: string;
  iconName: AdminIconName;
  href?: string;
  badge?: string;
  hidden?: boolean;
  children?: Omit<AdminNavItem, "children">[];
}

export interface AdminNavSection {
  title: string;
  items: AdminNavItem[];
}

export interface DashboardOverviewData {
  hero: {
    total: number;
    active: number;
    inactive: number;
  };
  navigation: {
    total: number;
    active: number;
    inactive: number;
    mainMenus: number;
    submenus: number;
  };
  news: {
    total: number;
    published: number;
    draft: number;
  };
  memberWorks: {
    total: number;
    active: number;
    inactive: number;
    featured: number;
  };
  partners: {
    total: number;
    active: number;
    inactive: number;
  };
  settings: {
    totalGroups: number;
    groups: string[];
  };
  admins?: {
    total: number;
    active: number;
    inactive: number;
    roles: {
      superAdmin: number;
      admin: number;
      editor: number;
    };
  } | null;
}

/**
 * Rancangan navigasi pengelolaan website INKINDO BABEL
 * Terstruktur secara fungsional dalam bahasa Indonesia.
 */
export const defaultAdminNavSections: AdminNavSection[] = [
  {
    title: "UTAMA",
    items: [
      {
        id: "overview",
        label: "Ringkasan Dashboard",
        iconName: "LayoutDashboard",
        href: "/babel-and-adt",
      },
    ],
  },
  {
    title: "PENGELOLAAN KONTEN",
    items: [
      {
        id: "hero",
        label: "Hero",
        iconName: "SlidersHorizontal",
        href: "/babel-and-adt/hero",
      },
      {
        id: "pages",
        label: "Halaman Website",
        iconName: "FileText",
        href: "/babel-and-adt/pages",
      },
      {
        id: "navigation",
        label: "Menu & Submenu",
        iconName: "Menu",
        href: "/babel-and-adt/navigation",
      },
      {
        id: "news",
        label: "Berita & Publikasi",
        iconName: "Newspaper",
        href: "/babel-and-adt/news",
      },
      {
        id: "member-works",
        label: "Karya Anggota",
        iconName: "Briefcase",
        href: "/babel-and-adt/member-works",
      },
      {
        id: "partners",
        label: "Mitra Kerja",
        iconName: "Handshake",
        href: "/babel-and-adt/partners",
      },
      {
        id: "regulations",
        label: "Dokumen & Peraturan",
        iconName: "FileCheck",
        hidden: true,
      },
      {
        id: "tenders",
        label: "Informasi Lelang / Tender",
        iconName: "Gavel",
        hidden: true,
      },
    ],
  },
  {
    title: "SISTEM",
    items: [
      {
        id: "settings",
        label: "Pengaturan Website",
        iconName: "Settings",
        href: "/babel-and-adt/settings",
      },
      {
        id: "admins",
        label: "Manajemen Admin",
        iconName: "Shield",
        href: "/babel-and-adt/admin",
      },
    ],
  },
];
