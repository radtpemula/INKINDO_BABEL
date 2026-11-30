import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/server";
import { getDynamicPagesAction } from "@/lib/admin/dynamic-page-actions";
import { DynamicPagesClient } from "@/components/admin/DynamicPagesClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Halaman Dinamis - Panel Pengelola INKINDO BABEL",
  description: "Pengelolaan Halaman Web Dinamis dan Template Konten INKINDO BABEL",
  robots: {
    index: false,
    follow: false,
  },
};

interface DynamicPagesManagementPageProps {
  readonly searchParams: Promise<{ readonly [key: string]: string | string[] | undefined }>;
}

export default async function DynamicPagesManagementPage({
  searchParams,
}: DynamicPagesManagementPageProps): Promise<React.JSX.Element> {
  const auth = await getCurrentAdmin();

  if (!auth.success) {
    redirect("/babel-and-adt/login");
  }

  const resolvedParams = await searchParams;
  const initialEditId = typeof resolvedParams.edit === "string" ? resolvedParams.edit : undefined;
  const fromNavigation = resolvedParams.from === "navigation";

  const result = await getDynamicPagesAction();
  const initialPages = result.success && result.data ? result.data : [];

  return (
    <DynamicPagesClient
      initialPages={initialPages}
      initialEditId={initialEditId}
      fromNavigation={fromNavigation}
    />
  );
}
