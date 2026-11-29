const fs = require("fs");
const path = require("path");

const indexHtmlPath = path.join(__dirname, "..", "public", "index.html");

function getIndexHtml() {
	return fs.readFileSync(indexHtmlPath, "utf8");
}

describe("Ahrefs Web Analytics", () => {
	test("loads the configured site key asynchronously inside <head>", () => {
		const indexHtml = getIndexHtml();
		const head = indexHtml.slice(0, indexHtml.indexOf("</head>"));

		expect(head).toContain(
			'<script src="https://analytics.ahrefs.com/analytics.js" data-key="cnhsFMnMwYYRm73+FvBevw" async></script>'
		);
		expect(indexHtml.match(/cnhsFMnMwYYRm73\+FvBevw/g)).toHaveLength(1);
	});
});
