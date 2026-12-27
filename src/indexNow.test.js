const fs = require("fs");
const path = require("path");
const { buildIndexNowPayload, findIndexNowKey, getChangedUrls, historialHaCanviat } = require("../scripts/submit-indexnow");

const publicDir = path.join(__dirname, "..", "public");

describe("IndexNow", () => {
	test("publishes exactly one key file whose content matches its name", () => {
		const key = findIndexNowKey(publicDir);

		expect(key).toMatch(/^[a-f0-9]{32}$/);
		expect(fs.readFileSync(path.join(publicDir, `${key}.txt`), "utf8")).toBe(key);
	});

	test("submits every sitemap URL with the hosted key location", () => {
		const sitemap = `<urlset>
			<url><loc>https://arreplegats.cat/</loc></url>
			<url><loc>https://arreplegats.cat/qui-som/</loc></url>
		</urlset>`;

		expect(buildIndexNowPayload(sitemap, "abc123")).toEqual({
			host: "arreplegats.cat",
			key: "abc123",
			keyLocation: "https://arreplegats.cat/abc123.txt",
			urlList: ["https://arreplegats.cat/", "https://arreplegats.cat/qui-som/"],
		});
	});

	describe("només les pàgines que han canviat", () => {
		const sitemap = [
			"/", "/qui-som/", "/castells/3d7+4d7/", "/resum-historic/", "/llista-de-diades/", "/millors-diades/",
		].map((ruta) => `<url><loc>https://arreplegats.cat${ruta}</loc></url>`).join("");

		test("tradueix els fitxers publicats a les URL del sitemap", () => {
			expect(getChangedUrls(sitemap, [
				"index.html",
				"castells/3d7+4d7/index.html",
				"404.html",
				"static/js/main.abc.js",
				"barra-lliure/index.html",
			], false)).toEqual(["https://arreplegats.cat/", "https://arreplegats.cat/castells/3d7+4d7/"]);
		});

		test("les dades noves del SiGAC canvien les pàgines que les mostren", () => {
			expect(getChangedUrls(sitemap, ["data/sigac-historial.json"], true)).toEqual([
				"https://arreplegats.cat/resum-historic/",
				"https://arreplegats.cat/llista-de-diades/",
				"https://arreplegats.cat/millors-diades/",
			]);
		});

		test("si no hi ha res de nou, no envia res", () => {
			expect(getChangedUrls(sitemap, ["data/sigac-historial.json"], false)).toEqual([]);
		});

		test("l'hora de sincronització no compta com a canvi", () => {
			const historial = (hora, punts) => JSON.stringify({ actuacions: [{ punts }], sincronitzat_at: hora });

			expect(historialHaCanviat(historial("dilluns", 1), historial("dimarts", 1))).toBe(false);
			expect(historialHaCanviat(historial("dilluns", 1), historial("dimarts", 2))).toBe(true);
		});
	});
});
