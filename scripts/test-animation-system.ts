import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { Reveal, StaggerGroup } from "../components/ui";
import AboutSection from "../components/AboutSection";
import StatisticsSection from "../components/StatisticsSection";
import ProcessStepsSection from "../components/ProcessStepsSection";
import MemberWorks from "../components/MemberWorks";
import Partners from "../components/Partners";
import Footer from "../components/Footer";
import {
  AboutTemplate,
  OrganizationTemplate,
  ServicesTemplate,
  ArticleTemplate,
  GeneralTemplate,
} from "../components/dynamic-pages";
import type { PublicDynamicPage } from "../lib/public/dynamic-pages";
import { membershipSteps, mainPartners, memberWorks } from "../data/landing";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(err);
    failed++;
  }
}

console.log("=== INKINDO BABEL: ANIMATION SYSTEM TEST SUITE ===\n");

test("1. Reveal renders SSR HTML visibly by default (progressive enhancement, No-JS safe)", () => {
  const upHtml = renderToString(
    React.createElement(Reveal, { delayMs: 80 }, React.createElement("span", null, "Konten Uji"))
  );
  assert(upHtml.includes("Konten Uji"), "Children content must render in SSR");
  assert(upHtml.includes("reveal-base"), "Must include reveal-base class");
  assert(upHtml.includes("reveal-visible"), "Default SSR state must be reveal-visible");
  assert(!upHtml.includes("reveal-hidden-"), "SSR HTML must not hide content with reveal-hidden-*");
  assert(upHtml.includes("transition-delay:80ms"), "Must apply transition-delay style");

  const noneHtml = renderToString(
    React.createElement(Reveal, { direction: "none" }, React.createElement("p", null, "Fade"))
  );
  assert(noneHtml.includes("reveal-visible"), "Direction 'none' SSR state must also be reveal-visible");
});

test("2. StaggerGroup renders children with incremental transition delays", () => {
  const html = renderToString(
    React.createElement(
      StaggerGroup,
      { stepMs: 75, maxDelayMs: 300 },
      React.createElement("div", { key: "a" }, "Item A"),
      React.createElement("div", { key: "b" }, "Item B"),
      React.createElement("div", { key: "c" }, "Item C")
    )
  );
  assert(html.includes("reveal-base"), "First item should render reveal-base");
  assert(html.includes("transition-delay:75ms"), "Second item should have 75ms delay");
  assert(html.includes("transition-delay:150ms"), "Third item should have 150ms delay");
});

test("3. globals.css defines required keyframes and prefers-reduced-motion overrides", () => {
  const cssPath = path.join(process.cwd(), "app", "globals.css");
  const css = fs.readFileSync(cssPath, "utf8");
  for (const token of [
    "@keyframes fadeInUp",
    "@keyframes fadeIn",
    "@keyframes dropdownEnter",
    "@keyframes flyoutEnter",
    "@keyframes heroBadgePulse",
    "@keyframes modalBackdropEnter",
    "@keyframes modalPanelEnter",
    ".animate-fade-in-up",
    ".animate-dropdown-enter",
    ".animate-flyout-enter",
    ".animate-modal-backdrop",
    ".animate-modal-panel",
    ".reveal-base",
    ".reveal-visible",
    "@media (prefers-reduced-motion: reduce)",
    "scroll-behavior: auto",
  ]) {
    assert(css.includes(token), `globals.css missing: ${token}`);
  }
});

test("4. Header components use real animations and smooth mobile drawer grid transition", () => {
  const desktopItem = fs.readFileSync(
    path.join(process.cwd(), "components", "header", "DesktopNavItem.tsx"),
    "utf8"
  );
  const desktopFlyout = fs.readFileSync(
    path.join(process.cwd(), "components", "header", "DesktopSubFlyout.tsx"),
    "utf8"
  );
  const header = fs.readFileSync(path.join(process.cwd(), "components", "Header.tsx"), "utf8");

  assert(desktopItem.includes("animate-dropdown-enter"), "DesktopNavItem must use animate-dropdown-enter");
  assert(!desktopItem.includes("animate-in "), "DesktopNavItem must not contain dead animate-in class");
  assert(desktopFlyout.includes("animate-flyout-enter"), "DesktopSubFlyout must use animate-flyout-enter");
  assert(!desktopFlyout.includes("animate-in "), "DesktopSubFlyout must not contain dead animate-in class");
  assert(header.includes("grid-rows-[1fr]") && header.includes("grid-rows-[0fr]"), "Header mobile drawer must use grid-rows transition");
});

test("5. Homepage sections and Footer render cleanly via SSR", () => {
  const aboutHtml = renderToStaticMarkup(React.createElement(AboutSection));
  const statsHtml = renderToStaticMarkup(React.createElement(StatisticsSection));
  const stepsHtml = renderToStaticMarkup(
    React.createElement(ProcessStepsSection, {
      id: "uji-proses",
      badge: "Uji",
      title: "Alur Uji",
      description: "Deskripsi alur uji.",
      steps: membershipSteps,
    })
  );
  const worksHtml = renderToStaticMarkup(React.createElement(MemberWorks, { initialWorks: memberWorks }));
  const partnersHtml = renderToStaticMarkup(React.createElement(Partners, { partners: mainPartners }));
  const footerHtml = renderToStaticMarkup(React.createElement(Footer));

  assert(aboutHtml.includes("reveal-base"), "AboutSection must render Reveal wrapper");
  assert(statsHtml.includes("reveal-visible") && !statsHtml.includes("reveal-hidden-"), "StatisticsSection SSR must be visible without JS");
  assert(stepsHtml.includes("reveal-base"), "ProcessStepsSection must render Reveal wrapper");
  assert(worksHtml.includes("reveal-base"), "MemberWorks must render Reveal wrapper");
  assert(partnersHtml.includes("reveal-base"), "Partners must render Reveal wrapper");
  assert(footerHtml.includes("reveal-base"), "Footer must render Reveal wrapper");
  assert(!aboutHtml.includes("reveal-hidden-") && !footerHtml.includes("reveal-hidden-"), "Homepage SSR must not hide sections");
});

function createMockDynamicPage(template: PublicDynamicPage["template"]): PublicDynamicPage {
  return {
    id: `uji-${template.toLowerCase()}`,
    title: `Judul Uji ${template}`,
    slug: `uji/${template.toLowerCase()}`,
    template,
    category: "Kategori Uji",
    excerpt: "Ringkasan uji halaman dinamis.",
    rawContent: "<!--inkindo-content:v1:html-->\n<p>Konten utama Tiptap tetap tampil.</p>",
    sanitizedHtml: "<p>Konten utama Tiptap tetap tampil.</p>",
    isRichText: true,
    isSupported: true,
    customDataJson: {
      members: [{ name: "Ketua Uji", role: "Ketua" }],
      steps: [{ stepNumber: 1, title: "Langkah 1", description: "Deskripsi 1" }],
      requirements: ["Syarat 1"],
    },
    coverImagePath: null,
    coverImageAlt: null,
    metaTitle: null,
    metaDescription: null,
    publishedAt: "2026-12-01",
    views: 10,
  };
}

test("6. DynamicPage templates render PageHero/Breadcrumb animations without hiding article content", () => {
  const templates: readonly PublicDynamicPage["template"][] = [
    "ABOUT",
    "ORGANIZATION",
    "SERVICES",
    "ARTICLE",
    "GENERAL",
  ];
  for (const tpl of templates) {
    const page = createMockDynamicPage(tpl);
    const el =
      tpl === "ABOUT"
        ? React.createElement(AboutTemplate, { page })
        : tpl === "ORGANIZATION"
          ? React.createElement(OrganizationTemplate, { page })
          : tpl === "SERVICES"
            ? React.createElement(ServicesTemplate, { page })
            : tpl === "ARTICLE"
              ? React.createElement(ArticleTemplate, { page })
              : React.createElement(GeneralTemplate, { page });

    const html = renderToStaticMarkup(el);
    assert(html.includes("animate-fade-in-up"), `${tpl}: PageHero title must use animate-fade-in-up`);
    assert(html.includes("animate-fade-in"), `${tpl}: Breadcrumb must use animate-fade-in`);
    assert(html.includes("animate-content-fade-up"), `${tpl}: ContentRenderer must use animate-content-fade-up`);
    assert(html.includes("Konten utama Tiptap tetap tampil."), `${tpl}: Main content must render visibly`);
    assert(!html.includes("<article class=\"reveal-hidden"), `${tpl}: Main article must not be hidden`);
  }
});

test("7. Admin modals use animate-modal-backdrop/panel without dead animate-in classes", () => {
  const modalFiles = [
    "components/admin/editor/LinkModal.tsx",
    "components/admin/NavigationModal.tsx",
    "components/admin/DynamicPageModal.tsx",
    "components/admin/NavigationDeleteDialog.tsx",
    "components/admin/DynamicPageDeleteModal.tsx",
    "components/admin/NewsManagementClient.tsx",
    "components/admin/AdminManagementClient.tsx",
    "components/admin/HeroManagementClient.tsx",
    "components/admin/MemberWorkManagementClient.tsx",
    "components/admin/PartnerManagementClient.tsx",
    "components/admin/SiteSettingsClient.tsx",
  ];

  for (const relPath of modalFiles) {
    const src = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
    assert(src.includes("animate-modal-backdrop"), `${relPath} missing animate-modal-backdrop`);
    assert(src.includes("animate-modal-panel"), `${relPath} missing animate-modal-panel`);
    assert(!src.includes("animate-in "), `${relPath} must not contain dead animate-in`);
    assert(!src.includes("zoom-in-95"), `${relPath} must not contain dead zoom-in-95`);
  }
});

test("8. AdminDashboardClient and AdminSidebar do not use scroll-reveal", () => {
  const dash = fs.readFileSync(
    path.join(process.cwd(), "app/babel-and-adt/(protected)/AdminDashboardClient.tsx"),
    "utf8"
  );
  const sidebar = fs.readFileSync(
    path.join(process.cwd(), "components/admin/AdminSidebar.tsx"),
    "utf8"
  );
  assert(!dash.includes("useInViewOnce") && !dash.includes("<Reveal"), "Dashboard must not use scroll-reveal");
  assert(!sidebar.includes("useInViewOnce") && !sidebar.includes("<Reveal"), "Sidebar must not use scroll-reveal");
});

test("9. ContentRenderer uses CSS-only contentFadeUp keyed by slug with reduced-motion support", () => {
  const css = fs.readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf8");
  const renderer = fs.readFileSync(
    path.join(process.cwd(), "components", "dynamic-pages", "ContentRenderer.tsx"),
    "utf8"
  );
  assert(css.includes("@keyframes contentFadeUp"), "globals.css must define contentFadeUp");
  assert(css.includes("translate3d(0, 8px, 0)"), "contentFadeUp must translate max 8px vertically");
  assert(css.includes(".animate-content-fade-up"), "globals.css must define .animate-content-fade-up");
  assert(css.includes("380ms ease-out 50ms both"), "animation must be 380ms ease-out 50ms both");
  const reducedSection = css.split("@media (prefers-reduced-motion: reduce)")[1] ?? "";
  assert(reducedSection.includes(".animate-content-fade-up"), "reduced-motion must disable .animate-content-fade-up");
  assert(renderer.includes("key={page.slug}"), "ContentRenderer must key wrapper by page.slug");
  assert(renderer.includes("animate-content-fade-up"), "ContentRenderer must apply animate-content-fade-up");
  assert(!renderer.includes("useInViewOnce") && !renderer.includes("useEffect"), "ContentRenderer must stay CSS-only");
});

test("10. useInViewOnce implements progressive enhancement, reduced-motion, IO fallback, and cleanup", () => {
  const hookSrc = fs.readFileSync(path.join(process.cwd(), "hooks", "useInViewOnce.ts"), "utf8");
  assert(hookSrc.includes("useState(true)"), "useInViewOnce must default to visible (true) for SSR/No-JS");
  assert(hookSrc.includes("prefers-reduced-motion: reduce"), "Must check prefers-reduced-motion");
  assert(hookSrc.includes('typeof IntersectionObserver === "undefined"'), "Must guard missing IntersectionObserver");
  assert(hookSrc.includes("entry.boundingClientRect.top > 0"), "Must only arm hidden state when off-screen below viewport");
  assert(hookSrc.includes("observer.disconnect()"), "Must disconnect observer cleanly");
});

console.log(`\nTotal: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
