import seoConfig from "@/seo/pages.json";

export interface PageSeo {
  path: string;
  title: string;
  description: string;
  ogImage?: string;
  noindex?: boolean;
  type?: "website" | "article";
  datePublished?: string;
}

export const SITE_URL: string = seoConfig.siteUrl.replace(/\/$/, "");
export const SITE_NAME: string = seoConfig.siteName;
export const SITE_TAGLINE: string = seoConfig.siteTagline;
export const DEFAULT_OG_IMAGE: string = seoConfig.defaultOgImage;
export const LOGO_PATH: string = seoConfig.logo;

export const PAGES: PageSeo[] = seoConfig.pages as PageSeo[];

const PAGE_SEO_MAP: Record<string, PageSeo> = Object.fromEntries(
  PAGES.map((p) => [p.path, p]),
);

/** Build an absolute URL from a site-relative path. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Canonical URL for a route path (no query/hash). */
export function canonicalFor(path: string): string {
  return absoluteUrl(path === "" ? "/" : path);
}

/** Look up the SEO entry for a route path. */
export function seoFor(path: string): PageSeo | undefined {
  return PAGE_SEO_MAP[path];
}

/**
 * Resolve the props PageHead needs for a given route path from the central
 * config. Spread the result onto <PageHead> and add a `schema` prop.
 */
export function seoProps(path: string): {
  title: string;
  description: string;
  path: string;
  type: "website" | "article";
  noindex?: boolean;
  image?: string;
} {
  const entry = seoFor(path);
  if (!entry) {
    return {
      title: SITE_NAME,
      description: SITE_TAGLINE,
      path,
      type: "website",
    };
  }
  return {
    title: entry.title,
    description: entry.description,
    path: entry.path,
    type: entry.type ?? "website",
    noindex: entry.noindex,
    image: entry.ogImage,
  };
}
