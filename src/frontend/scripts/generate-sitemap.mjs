// Generates dist/sitemap.xml from the central SEO config (src/seo/pages.json).
// Run after `vite build` so the file lands in the deployable output directory.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(
  readFileSync(resolve(here, "../src/seo/pages.json"), "utf8"),
);

const base = cfg.siteUrl.replace(/\/$/, "");
const indexable = cfg.pages.filter((p) => !p.noindex);

const urls = indexable
  .map((p) => {
    const loc = `${base}${p.path}`;
    const lastmod = p.datePublished
      ? `\n    <lastmod>${p.datePublished}</lastmod>`
      : "";
    const depth = p.path === "/" ? 0 : p.path.split("/").length - 1;
    const priority = depth === 0 ? "1.0" : depth === 1 ? "0.8" : "0.6";
    const changefreq = p.type === "article" ? "monthly" : "weekly";
    return `  <url>\n    <loc>${loc}</loc>${lastmod}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  })
  .join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

const outPath = resolve(here, "../dist/sitemap.xml");
writeFileSync(outPath, xml);
console.log(`[sitemap] wrote ${indexable.length} URLs to dist/sitemap.xml`);
