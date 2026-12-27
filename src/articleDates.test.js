/**
 * @jest-environment node
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { getContentDates, getRouteDates } = require("../scripts/article-dates");
const { addRouteStaticContent, articleRoutes, getArticleSchema, getCastellRoutes } = require("../scripts/static-route-content");

describe("dates dels articles", () => {
	let repo;

	function commit(file, content, date) {
		fs.writeFileSync(path.join(repo, file), content);
		const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
		const git = (...args) => execFileSync("git", args, { cwd: repo, env, stdio: "pipe" });
		git("add", ".");
		git("-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "canvi");
	}

	beforeAll(() => {
		repo = fs.mkdtempSync(path.join(os.tmpdir(), "article-dates-"));
		execFileSync("git", ["init", "-q"], { cwd: repo, stdio: "pipe" });
		commit("pagina.js", "a", "2023-03-12T10:00:00+01:00");
		commit("fitxes.json", JSON.stringify({ a: { text: "1" } }), "2023-04-01T10:00:00+02:00");
		commit("pagina.js", "b", "2024-05-01T10:00:00+02:00");
		commit("fitxes.json", JSON.stringify({ a: { text: "1" }, b: { text: "1" } }), "2025-01-01T10:00:00+01:00");
		commit("fitxes.json", "{ trencat", "2025-02-01T10:00:00+01:00");
		commit("fitxes.json", JSON.stringify({ a: { text: "1" }, b: { text: "2" } }), "2026-01-01T10:00:00+01:00");
	});

	afterAll(() => fs.rmSync(repo, { recursive: true, force: true }));

	test("un fitxer es publica amb el primer commit i es modifica amb l'últim", () => {
		expect(getContentDates([{ file: "pagina.js" }], repo)).toEqual({
			datePublished: "2023-03-12T10:00:00+01:00",
			dateModified: "2024-05-01T10:00:00+02:00",
		});
	});

	test("una entrada d'un JSON només canvia quan canvia el seu contingut", () => {
		expect(getContentDates([{ file: "fitxes.json", key: ["a"] }], repo)).toEqual({
			datePublished: "2023-04-01T10:00:00+02:00",
			dateModified: "2023-04-01T10:00:00+02:00",
		});
		expect(getContentDates([{ file: "fitxes.json", key: ["b"] }], repo)).toEqual({
			datePublished: "2025-01-01T10:00:00+01:00",
			dateModified: "2026-01-01T10:00:00+01:00",
		});
	});

	test("amb més d'una font, la primera marca la publicació i qualsevol la modificació", () => {
		expect(getContentDates([{ file: "pagina.js" }, { file: "fitxes.json", key: ["b"] }], repo)).toEqual({
			datePublished: "2023-03-12T10:00:00+01:00",
			dateModified: "2026-01-01T10:00:00+01:00",
		});
	});

	test("sense historial no s'inventa cap data", () => {
		expect(getContentDates([{ file: "no-existeix.js" }], repo)).toBeNull();
	});

	test("amb un clon parcial no s'inventa cap data", () => {
		const clon = path.join(repo, "clon");
		execFileSync("git", ["clone", "-q", "--depth=1", `file://${repo}`, clon], { stdio: "pipe" });
		expect(getContentDates([{ file: "pagina.js" }], clon)).toBeNull();
	});
});

describe("dates a l'esquema Article", () => {
	// Si falla a GitHub Actions, el checkout no ha baixat tot l'historial (fetch-depth: 0)
	test("cada article del web té dates vàlides i coherents", () => {
		for (const route of [...articleRoutes, ...getCastellRoutes()]) {
			const dates = getRouteDates(route);
			expect({ route, dates }).toEqual({
				route,
				dates: { datePublished: expect.any(String), dateModified: expect.any(String) },
			});
			expect(Date.parse(dates.datePublished)).toBeLessThanOrEqual(Date.parse(dates.dateModified));
			expect(getArticleSchema(route)).toMatchObject(dates);
		}
	});

	test("les pàgines que no són articles no porten dates", () => {
		expect(getArticleSchema("/contactar")).toBeNull();
		expect(addRouteStaticContent('<head></head><div id="root"></div>', "/contactar")).not.toContain("dateModified");
	});
});
