// Static, route-specific HTML for crawlers that do not execute JavaScript
// (Ahrefs Site Audit, some AI crawlers). The fallback lives inside #root, so
// React's createRoot().render() replaces it as soon as the app mounts.

const fs = require("fs");
const path = require("path");
const { getRouteMeta } = require("../src/data/routeMetadata");

const siteUrl = "https://arreplegats.cat";
const organizationName = "Arreplegats de la Zona Universitària";
const castellsTopPath = path.join(__dirname, "..", "src", "data", "castells-top.json");

// El mateix crèdit que el peu de la web (src/components/Footer.js)
const dataCredit =
  '<p>Dades del <a href="https://sigac.cat/colles/1">SiGAC</a>, un projecte mantingut per l\'<a href="https://aletacastellera.cat">Aleta</a>.</p>';

// Public, stable routes that get their own static entrypoint (see generate-route-entrypoints.js).
const publicRoutes = [
  "/qui-som",
  "/agenda",
  "/assajos",
  "/gralles-i-tabals",
  "/vida-universitaria",
  "/historia-de-la-colla",
  "/llista-de-caps-de-colla",
  "/llista-de-presidents",
  "/els-castells-universitaris",
  "/millors-castells",
  "/millors-diades",
  "/resum-historic",
  "/llista-de-diades",
  "/junta-directiva",
  "/junta-tecnica",
  "/comissio-genere-grup-treball",
  "/patrocinadors",
  "/fotografies",
  "/videos",
  "/musica",
  "/estatuts",
  "/reglament-regim-intern",
  "/protocol-agressions",
  "/jocs",
  "/joc-castells",
  "/sopa-de-lletres",
  "/mots-encreuats",
  "/memory",
  "/penjat",
  "/contactar",
  "/parts-castell",
];

// Pages that Ahrefs classifies as articles: long-form, editorial content.
const articleRoutes = new Set([
  "/historia-de-la-colla",
  "/vida-universitaria",
  "/llista-de-caps-de-colla",
  "/llista-de-presidents",
  "/els-castells-universitaris",
  "/gralles-i-tabals",
]);

function getCastellRoutes() {
  const castellsTop = JSON.parse(fs.readFileSync(castellsTopPath, "utf8"));

  return Object.keys(castellsTop).map((slug) => `/castells/${slug}`);
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

function getPageUrl(route) {
  return route === "/" ? `${siteUrl}/` : `${siteUrl}${route.replace(/\/?$/, "/")}`;
}

function getHref(route) {
  return route === "/" ? "/" : route.replace(/\/?$/, "/");
}

function getRouteHeading(route) {
  if (route === "/") {
    return organizationName;
  }

  return getRouteMeta(route).title.split(" | ")[0];
}

function renderLinkList(routes, currentRoute) {
  const items = routes.map((route) => {
    const label = route === "/" ? "Inici" : getRouteHeading(route);
    const current = route === currentRoute ? ' aria-current="page"' : "";

    return `<li><a href="${escapeAttribute(getHref(route))}"${current}>${escapeHtml(label)}</a></li>`;
  });

  return `<ul>${items.join("")}</ul>`;
}

function renderRouteFallback(route) {
  const { description } = getRouteMeta(route);

  return [
    '<main class="azu-static-fallback">',
    `<h1>${escapeHtml(getRouteHeading(route))}</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    "<p>Els Arreplegats de la Zona Universitària som una colla castellera universitària de Barcelona, fundada el 1995. ",
    "Assagem a la Zona Universitària i obrim les portes a tothom qui estudiï o treballi a la universitat, sense experiència prèvia.</p>",
    '<nav aria-label="Pàgines de la web">',
    "<h2>Pàgines dels Arreplegats</h2>",
    renderLinkList(["/", ...publicRoutes], route),
    "<h2>Fitxes de castells</h2>",
    renderLinkList(getCastellRoutes(), route),
    "</nav>",
    dataCredit,
    "</main>",
  ].join("");
}

function isArticleRoute(route) {
  return articleRoutes.has(route) || /^\/castells\/[^/]+$/.test(route);
}

function getArticleSchema(route) {
  if (!isArticleRoute(route)) {
    return null;
  }

  const url = getPageUrl(route);
  const organization = {
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: organizationName,
    url: `${siteUrl}/`,
  };

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: getRouteHeading(route),
    description: getRouteMeta(route).description,
    url,
    mainEntityOfPage: url,
    inLanguage: "ca",
    image: `${siteUrl}/og-image.jpg`,
    author: organization,
    publisher: organization,
    isPartOf: { "@id": `${siteUrl}/#website` },
  };
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function addRouteStaticContent(html, route) {
  const fallbackHtml = html.replace(
    /<div id="root"><\/div>/,
    () => `<div id="root">${renderRouteFallback(route)}</div>`
  );
  const articleSchema = getArticleSchema(route);

  if (!articleSchema) {
    return fallbackHtml;
  }

  return fallbackHtml.replace(
    /<\/head>/,
    () => `<script type="application/ld+json">${serializeJsonLd(articleSchema)}</script></head>`
  );
}

module.exports = {
  addRouteStaticContent,
  escapeAttribute,
  escapeHtml,
  getArticleSchema,
  getCastellRoutes,
  getRouteHeading,
  publicRoutes,
  renderRouteFallback,
};
