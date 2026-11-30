// components/dynamic-pages/index.ts
export { TemplateRenderer } from "./TemplateRenderer";
export { AboutTemplate } from "./AboutTemplate";
export { OrganizationTemplate } from "./OrganizationTemplate";
export { ArticleTemplate } from "./ArticleTemplate";
export { ServicesTemplate } from "./ServicesTemplate";
export { GeneralTemplate } from "./GeneralTemplate";
export { ContentRenderer } from "./ContentRenderer";
export { Breadcrumb } from "./Breadcrumb";
export { PageHero } from "./PageHero";
export { AboutSidebarNav, normalizeNavigationPath, findMatchingNavGroup } from "./AboutSidebarNav";
export {
  resolveDynamicPageNavContext,
  type BreadcrumbSegment,
  type DynamicPageNavContext,
} from "./navigation-context";
