const fs = require("fs");
const path = require("path");
const { buildIndexNowPayload, findIndexNowKey } = require("../scripts/submit-indexnow");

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
});
