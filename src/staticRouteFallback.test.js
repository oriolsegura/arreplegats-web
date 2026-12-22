const {
	addRouteStaticContent,
	getArticleSchema,
	getRouteHeading,
	renderRouteFallback,
} = require("../scripts/static-route-content");
const { getStaticRoutes } = require("../scripts/generate-route-entrypoints");

const shellHtml =
	'<html><head><title>x</title></head><body><noscript>no js</noscript><div id="root"></div></body></html>';

function getLinks(html) {
	return [...html.matchAll(/<a href="([^"]+)"/g)].map((match) => match[1]);
}

function countWords(html) {
	return html
		.replace(/<[^>]+>/g, " ")
		.split(/\s+/)
		.filter(Boolean).length;
}

describe("static route fallback (crawlers without JavaScript)", () => {
	test("derives a route heading from the route title", () => {
		expect(getRouteHeading("/")).toBe("Arreplegats de la Zona Universitària");
		expect(getRouteHeading("/assajos")).toBe("Assajos castellers universitaris a Barcelona");
		expect(getRouteHeading("/castells/Td8fm")).toBe("Torre de 8 amb folre i manilles (Td8fm)");
	});

	test("renders exactly one route-specific h1 with the route description", () => {
		const html = renderRouteFallback("/qui-som");

		expect(html.match(/<h1[ >]/g)).toHaveLength(1);
		expect(html).toContain("<h1>Qui són els Arreplegats de la Zona Universitària</h1>");
		expect(html).toContain("Coneix la colla castellera universitària de Barcelona");
	});

	test("links every static route from every page so none is orphaned", () => {
		const links = getLinks(renderRouteFallback("/videos"));

		expect(links).toContain("/");

		for (const route of getStaticRoutes()) {
			expect(links).toContain(`${route}/`);
		}
	});

	test("credits the SiGAC and Aleta on every page", () => {
		for (const route of ["/", ...getStaticRoutes()]) {
			const html = renderRouteFallback(route);

			expect(getLinks(html)).toEqual(expect.arrayContaining(["https://sigac.cat/colles/1", "https://aletacastellera.cat"]));
			expect(html.replace(/<[^>]+>/g, "")).toContain("Dades del SiGAC, un projecte mantingut per l'Aleta");
		}
	});

	test("has enough words to not be a thin page", () => {
		expect(countWords(renderRouteFallback("/penjat"))).toBeGreaterThanOrEqual(100);
	});

	test("escapes HTML in headings and links", () => {
		const html = renderRouteFallback("/agenda");

		expect(html).toContain("Agenda d'assajos i actuacions");
		expect(html).not.toMatch(/<a href="[^"]*[<>][^"]*"/);
	});

	test("injects the fallback inside the React root, which React replaces on mount", () => {
		const html = addRouteStaticContent(shellHtml, "/assajos");

		expect(html).toMatch(/<div id="root"><main class="azu-static-fallback">[\s\S]*<\/main><\/div>/);
		expect(html.match(/<h1[ >]/g)).toHaveLength(1);
	});

	test("adds Article structured data to article-like pages only", () => {
		expect(getArticleSchema("/historia-de-la-colla")).toMatchObject({
			"@type": "Article",
			headline: "Història dels Arreplegats de la Zona Universitària",
			url: "https://arreplegats.cat/historia-de-la-colla/",
			inLanguage: "ca",
		});
		expect(getArticleSchema("/castells/Pd7fm")).toMatchObject({ "@type": "Article" });
		expect(getArticleSchema("/contactar")).toBeNull();
		expect(getArticleSchema("/")).toBeNull();

		const articleHtml = addRouteStaticContent(shellHtml, "/gralles-i-tabals");
		const contactHtml = addRouteStaticContent(shellHtml, "/contactar");

		expect(articleHtml).toMatch(/<script type="application\/ld\+json">\{"@context":"https:\/\/schema.org","@type":"Article"[^<]*<\/script><\/head>/);
		expect(contactHtml).not.toContain('"@type":"Article"');
	});
});
