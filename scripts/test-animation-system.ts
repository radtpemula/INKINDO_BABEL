import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { Reveal, StaggerGroup } from "../components/ui";
import AboutSection from "../components/AboutSection";
import ProcessStepsSection from "../components/ProcessStepsSection";
import MemberWorks from "../components/MemberWorks";
import Partners from "../components/Partners";
import Footer from "../components/Footer";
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

test("1. Reveal renders SSR HTML with reveal-base and direction classes", () => {
  const upHtml = renderToString(
    React.createElement(Reveal, { delayMs: 80 }, React.createElement("span", null, "Konten Uji"))
  );
  assert(upHtml.includes("Konten Uji"), "Children content must render in SSR");
  assert(upHtml.includes("reveal-base"), "Must include reveal-base class");
  assert(upHtml.includes("reveal-hidden-up"), "Default SSR state must be reveal-hidden-up");
  assert(upHtml.includes("transition-delay:80ms"), "Must apply transition-delay style");

  const noneHtml = renderToString(
    React.createElement(Reveal, { direction: "none" }, React.createElement("p", null, "Fade"))
  );
  assert(noneHtml.includes("reveal-hidden-none"), "Direction 'none' must apply reveal-hidden-none");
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
    ".animate-fade-in-up",
    ".animate-dropdown-enter",
    ".animate-flyout-enter",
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
  assert(stepsHtml.includes("reveal-base"), "ProcessStepsSection must render Reveal wrapper");
  assert(worksHtml.includes("reveal-base"), "MemberWorks must render Reveal wrapper");
  assert(partnersHtml.includes("reveal-base"), "Partners must render Reveal wrapper");
  assert(footerHtml.includes("reveal-base"), "Footer must render Reveal wrapper");
});

console.log(`\nTotal: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
