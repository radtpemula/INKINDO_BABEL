// components/dynamic-pages/TemplateRenderer.tsx
import { AboutTemplate } from "./AboutTemplate";
import { OrganizationTemplate } from "./OrganizationTemplate";
import { ArticleTemplate } from "./ArticleTemplate";
import { ServicesTemplate } from "./ServicesTemplate";
import { GeneralTemplate } from "./GeneralTemplate";
import { resolveDynamicPageNavContext } from "./navigation-context";
import type { PublicDynamicPage } from "@/lib/public/dynamic-pages";
import type { NavItem } from "@/data/landing";

interface TemplateRendererProps {
  page: PublicDynamicPage;
  navItems?: readonly NavItem[];
}

export function TemplateRenderer({ page, navItems }: TemplateRendererProps) {
  const navContext = resolveDynamicPageNavContext(navItems, page.slug, page.title);

  switch (page.template) {
    case "ABOUT":
      return <AboutTemplate page={page} navItems={navItems} navContext={navContext} />;
    case "ORGANIZATION":
      return <OrganizationTemplate page={page} navContext={navContext} />;
    case "ARTICLE":
      return <ArticleTemplate page={page} navContext={navContext} />;
    case "SERVICES":
      return <ServicesTemplate page={page} navContext={navContext} />;
    case "GENERAL":
    default:
      return <GeneralTemplate page={page} navContext={navContext} />;
  }
}
