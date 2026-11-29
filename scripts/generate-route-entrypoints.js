#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const buildDir = path.join(rootDir, "build");
const indexHtmlPath = path.join(buildDir, "index.html");
const siteUrl = "https://arreplegats.cat";
const dynamicRouteSegments = ["castells"];
const { getRouteMeta } = require("../src/data/routeMetadata");
const {
  addRouteStaticContent,
  escapeAttribute,
  escapeHtml,
  getCastellRoutes,
  publicRoutes,
} = require("./static-route-content");

// Public, stable routes that should deep-link on static hosts live in
// static-route-content.js. Utility, private, event-specific, and generated
// game-level routes stay on the existing 404.html fallback until they are
// intentionally promoted.

function getStaticRoutes() {
  const routes = [...publicRoutes];
  const castellsIndex = routes.indexOf("/millors-castells") + 1;

  routes.splice(castellsIndex, 0, ...getCastellRoutes());

  return [...new Set(routes)];
}

function assertSafeRoute(route) {
  if (!route.startsWith("/") || route.includes("..") || route.includes("?") || route.includes("#")) {
    throw new Error(`Unsafe route entrypoint: ${route}`);
  }

  if (route === "/") {
    throw new Error("Root route already uses build/index.html");
  }
}

function getOutputPath(route) {
  assertSafeRoute(route);

  const routePath = route.replace(/^\/+|\/+$/g, "");
  const outputDir = path.resolve(buildDir, routePath);

  if (!outputDir.startsWith(`${buildDir}${path.sep}`)) {
    throw new Error(`Route escapes build directory: ${route}`);
  }

  return path.join(outputDir, "index.html");
}

function getCanonicalUrl(route) {
  assertSafeRoute(route);

  return `${siteUrl}${route.replace(/\/?$/, "/")}`;
}

function setRouteUrlMeta(indexHtml, route) {
  const canonicalUrl = getCanonicalUrl(route);
  const meta = getRouteMeta(route);
  const title = escapeHtml(meta.title);
  const description = escapeAttribute(meta.description);
  const attributeTitle = escapeAttribute(meta.title);

  return indexHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="title" content="[^"]*">/, `<meta name="title" content="${attributeTitle}">`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${description}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonicalUrl}" />`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonicalUrl}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${attributeTitle}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${description}">`)
    .replace(/<meta property="twitter:url" content="[^"]*">/, `<meta property="twitter:url" content="${canonicalUrl}">`)
    .replace(/<meta property="twitter:title" content="[^"]*">/, `<meta property="twitter:title" content="${attributeTitle}">`)
    .replace(/<meta property="twitter:description" content="[^"]*">/, `<meta property="twitter:description" content="${description}">`);
}

function main() {
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error("Cannot generate route entrypoints before build/index.html exists.");
  }

  const indexHtml = fs.readFileSync(indexHtmlPath, "utf8");
  const routes = getStaticRoutes();

  if (!indexHtml.includes('<div id="root"></div>')) {
    throw new Error('build/index.html must contain an empty <div id="root"></div>.');
  }

  for (const route of routes) {
    const outputPath = getOutputPath(route);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, addRouteStaticContent(setRouteUrlMeta(indexHtml, route), route));
  }

  fs.writeFileSync(indexHtmlPath, addRouteStaticContent(indexHtml, "/"));

  console.log(`Generated ${routes.length} static route entrypoints.`);
}

if (require.main === module) {
  main();
}

module.exports = {
  dynamicRouteSegments,
  getCanonicalUrl,
  getRouteMeta,
  getStaticRoutes,
  publicRoutes,
  setRouteUrlMeta,
};
