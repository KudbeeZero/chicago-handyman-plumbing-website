import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl } from "@/utils/seo";
import { useEffect } from "react";
import { StructuredData } from "./StructuredData";

interface PageHeadProps {
  title: string;
  description: string;
  /** Site-relative path used for the canonical + og:url. Defaults to the current pathname. */
  path?: string;
  /** Site-relative or absolute image for og:image / twitter:image. */
  image?: string;
  /** Open Graph object type. */
  type?: "website" | "article";
  /** Emit a noindex robots directive (e.g. for 404 / thank-you pages). */
  noindex?: boolean;
  schema?: object | object[];
}

function upsertMeta(
  attr: "name" | "property",
  key: string,
  content: string,
): void {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function PageHead({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
  schema,
}: PageHeadProps) {
  useEffect(() => {
    const resolvedPath =
      path ?? (typeof window !== "undefined" ? window.location.pathname : "/");
    const canonical = absoluteUrl(resolvedPath);
    const ogImage = absoluteUrl(image ?? DEFAULT_OG_IMAGE);

    document.title = title;

    upsertMeta("name", "description", description);
    upsertMeta(
      "name",
      "robots",
      noindex ? "noindex, nofollow" : "index, follow",
    );
    upsertLink("canonical", canonical);

    // Open Graph
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:locale", "en_US");

    // Twitter
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", ogImage);
  }, [title, description, path, image, type, noindex]);

  return schema ? <StructuredData data={schema} /> : null;
}
