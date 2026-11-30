// lib/admin/navigation-page-query.ts
// Query actions for Dynamic Page navigation integration

"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "./navigation-types";
import type { PageTemplate } from "./dynamic-page-types";
import { verifyActiveAdmin } from "./dynamic-page-helpers";

export async function getExistingPagesForMenuAction(): Promise<
  ActionResult<readonly { id: string; title: string; slug: string; template: PageTemplate }[]>
> {
  try {
    await verifyActiveAdmin();
    const pages = await prisma.dynamicPage.findMany({
      select: { id: true, title: true, slug: true, template: true },
      orderBy: { title: "asc" },
    });
    const mapped = pages.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      template: p.template as PageTemplate,
    }));
    return { success: true, data: mapped };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2021") {
      return { success: true, data: [] };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengambil daftar halaman.",
      data: [],
    };
  }
}
