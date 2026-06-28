// Static pre-rendering for the SPA so crawlers and social scrapers receive real
// HTML (title, meta, canonical, OG/Twitter, JSON-LD) for every route.
//
// Primary path: serve the built dist/ locally, drive a headless Chromium over
// each route, and snapshot the fully-rendered HTML to dist/<route>/index.html.
// Fallback path (no browser available): inject per-route <head> metadata from
// the central SEO config so the build still ships useful static HTML.
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(here, "../dist");
const cfg = JSON.parse(
  await readFile(resolve(here, "../src/seo/pages.json"), "utf8"),
);
const routes = cfg.pages.filter((p) => !p.noindex).map((p) => p.path);
const base = cfg.siteUrl.replace(/\/$/, "");

const indexHtml = await readFile(join(distDir, "index.html"), "utf8");

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
  ".xml": "application/xml",
};

// Minimal static server with SPA fallback (unknown route -> index.html).
const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const filePath = join(distDir, urlPath);
    if (urlPath === "/" || !extname(filePath) || !existsSync(filePath)) {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(indexHtml);
      return;
    }
    const data = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[extname(filePath)] || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(indexHtml);
  }
});

await new Promise((r) => server.listen(0, r));
const origin = `http://localhost:${server.address().port}`;

async function writeRoute(route, html) {
  const outDir = route === "/" ? distDir : join(distDir, route);
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "index.html"), html);
}

// Locate a pre-installed Chromium binary (e.g. in CI images where the browser
// is provisioned at PLAYWRIGHT_BROWSERS_PATH but may not match Playwright's
// expected build number).
function findChromiumBinary() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!root || !existsSync(root)) return undefined;
  let dirs;
  try {
    dirs = readdirSync(root).filter((d) => d.startsWith("chromium"));
  } catch {
    return undefined;
  }
  // Prefer the full chrome binary over the headless shell.
  const candidates = [
    ...dirs.map((d) => join(root, d, "chrome-linux", "chrome")),
    ...dirs.map((d) => join(root, d, "chrome-linux", "headless_shell")),
  ];
  return candidates.find((p) => existsSync(p));
}

async function launchBrowser() {
  const { chromium } = await import("playwright");
  try {
    return await chromium.launch({ args: ["--no-sandbox"] });
  } catch (firstErr) {
    const executablePath = findChromiumBinary();
    if (executablePath) {
      return chromium.launch({ executablePath, args: ["--no-sandbox"] });
    }
    throw firstErr;
  }
}

let browser;
try {
  browser = await launchBrowser();
} catch (err) {
  console.warn(
    `[prerender] Chromium unavailable (${err.message}); using head-only fallback.`,
  );
}

if (browser) {
  const page = await browser.newPage();
  for (const route of routes) {
    await page.goto(`${origin}${route}`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    await page
      .waitForFunction(
        () => {
          const root = document.getElementById("root");
          return (
            root && root.children.length > 0 && (document.title || "").length > 0
          );
        },
        { timeout: 15000 },
      )
      .catch(() => {});
    const html = await page.content();
    await writeRoute(route, html);
    console.log(`[prerender] ${route}`);
  }
  await browser.close();
  console.log(`[prerender] snapshotted ${routes.length} routes with Chromium`);
} else {
  for (const route of routes) {
    const entry = cfg.pages.find((p) => p.path === route);
    await writeRoute(route, injectHead(indexHtml, entry));
  }
  console.log(`[prerender] head-only metadata for ${routes.length} routes`);
}

server.close();

function injectHead(template, entry) {
  const canonical = `${base}${entry.path}`;
  const img = `${base}${entry.ogImage || cfg.defaultOgImage}`;
  const tags = [
    `<title>${escapeHtml(entry.title)}</title>`,
    `<meta name="description" content="${escapeAttr(entry.description)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:title" content="${escapeAttr(entry.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(entry.description)}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:type" content="${entry.type || "website"}" />`,
    `<meta property="og:site_name" content="${escapeAttr(cfg.siteName)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(entry.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(entry.description)}" />`,
    `<meta name="twitter:image" content="${img}" />`,
  ].join("\n    ");
  return template
    .replace(/<title>.*?<\/title>/s, "")
    .replace("</head>", `    ${tags}\n  </head>`);
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}
