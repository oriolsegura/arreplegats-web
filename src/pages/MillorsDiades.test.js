import "@testing-library/jest-dom";
import { render, screen, within } from "@testing-library/react";
import MillorsDiades from "./MillorsDiades";

const historial = {
	colla: { id: 1, nom: "Arreplegats de la Zona Universitària", nom_curt: "Arreplegats", url: "https://sigac.cat/colles/1" },
	actuacions: [
		{
			edicio: 300, nom: "XXIè Aniversari", data: "2016-12-22", hora: null, temporada: "2016-2017",
			lloc: null, ciutat: "Barcelona", url: "https://sigac.cat/edicions/300", punts: 9000, punts_castells: ["4d8"],
			castells: [{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" }],
		},
		{
			edicio: 722, nom: "XXX Aniversari dels Arreplegats de la ZU", data: "2025-12-18", hora: "16:15", temporada: "2025-2026",
			lloc: "Facultat de Biologia de la UB", ciutat: "Barcelona", url: "https://sigac.cat/edicions/722",
			punts: 12000, punts_castells: ["4d8", "3d8sfC"],
			castells: [
				{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "3d8sf", resultat: "carregat" },
				{ ronda: 6, ronda_nom: "pilar", notacio: "pd4", resultat: "descarregat" },
			],
		},
	],
	estrenes: [],
	puntuacions: {},
};

beforeEach(() => {
	global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => historial }));
});

afterEach(() => {
	delete global.fetch;
});

describe("MillorsDiades", () => {
	test("ranks the diades by SIGAC's points, the XXX Aniversari first", async () => {
		render(<MillorsDiades />);

		const link = await screen.findByRole("link", { name: "XXX Aniversari dels Arreplegats de la ZU" });
		const rows = within(screen.getByRole("table")).getAllByRole("row");

		expect(rows[1]).toContainElement(link);
		expect(link).toHaveAttribute("href", "https://sigac.cat/edicions/722");
		expect(rows[1]).toHaveTextContent("4d8, 3d8sfC");
		expect(rows[1]).not.toHaveTextContent("Pd4");
		expect(within(rows[1]).getByText("3d8sfC")).toHaveClass("castell-count");
		expect(rows[2]).toHaveTextContent("XXIè Aniversari");
	});
});
