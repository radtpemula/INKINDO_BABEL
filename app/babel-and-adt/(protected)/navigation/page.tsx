import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/server";
import { getNavigationItemsAction } from "@/lib/admin/navigation-actions";
import { NavigationManagementClient } from "@/components/admin/NavigationManagementClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Menu & Submenu - Panel Pengelola INKINDO BABEL",
  description: "Pengelolaan Menu Navigasi dan Submenu Header Website INKINDO BABEL",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function NavigationManagementPage(): Promise<React.JSX.Element> {
  const auth = await getCurrentAdmin();

  if (!auth.success) {
    redirect("/babel-and-adt/login");
  }

  const result = await getNavigationItemsAction();
  const initialItems = result.success && result.data ? result.data : [];

  return <NavigationManagementClient initialItems={initialItems} />;
}
