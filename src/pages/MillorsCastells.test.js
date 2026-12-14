import "@testing-library/jest-dom";
import fs from "fs";
import path from "path";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MillorsCastells from "./MillorsCastells";
import castellsTop from "../data/castells-top.json";

function getPublicAssetPath(assetPath) {
	return path.join(__dirname, "..", "..", "public", assetPath.replace(/^\//, ""));
}

function renderPage() {
	render(
		<MemoryRouter>
			<MillorsCastells />
		</MemoryRouter>
	);
}

describe("MillorsCastells", () => {
	test("puts the 3d8sf first, as the featured castell", () => {
		const [firstSlug, first] = Object.entries(castellsTop)[0];

		expect(firstSlug).toBe("3d8sf");
		expect(first.notation).toBe("3d8sf");
		expect(first.destacat).toBe(true);
	});

	test("ships the official 3d8sf photo as JPEG and lighter WebP", () => {
		const { link, webp } = castellsTop["3d8sf"];

		expect(fs.existsSync(getPublicAssetPath(link))).toBe(true);
		expect(fs.existsSync(getPublicAssetPath(webp))).toBe(true);
		expect(fs.statSync(getPublicAssetPath(webp)).size).toBeLessThan(fs.statSync(getPublicAssetPath(link)).size);
	});

	test("shows the featured castell above the gallery, and only once", () => {
		renderPage();

		const featured = screen.getByRole("article", { name: /3 de 8 sense folre/i });
		expect(within(featured).getByRole("img")).toHaveAttribute("src", castellsTop["3d8sf"].link);
		expect(within(featured).getByRole("link", { name: "Saber-ne més" })).toHaveAttribute("href", "/castells/3d8sf/");

		expect(screen.getAllByText("3 de 8 sense folre")).toHaveLength(1);
		expect(screen.getByText("Torre de 8 amb folre i manilles")).toBeInTheDocument();
	});
});
