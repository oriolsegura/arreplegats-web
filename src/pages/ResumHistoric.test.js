import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResumHistoric from "./ResumHistoric";

const historial = {
	colla: { id: 1, nom: "Arreplegats de la Zona Universitària", nom_curt: "Arreplegats", url: "https://sigac.cat/colles/1" },
	sincronitzat_at: "2026-12-14T12:00:00.000Z",
	actuacions: [
		{
			edicio: 300, nom: "XXIè Aniversari", data: "2016-12-22", hora: null, temporada: "2016-2017",
			lloc: null, ciutat: "Barcelona", url: "https://sigac.cat/edicions/300",
			castells: [{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" }],
		},
		{
			edicio: 722, nom: "XXX Aniversari dels Arreplegats de la ZU", data: "2025-12-18", hora: "16:15", temporada: "2025-2026",
			lloc: "Facultat de Biologia de la UB", ciutat: "Barcelona", url: "https://sigac.cat/edicions/722",
			castells: [
				{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "3d8sf", resultat: "carregat" },
				{ ronda: 6, ronda_nom: "pilar", notacio: "pd4", resultat: "descarregat" },
			],
		},
	],
	estrenes: [],
	puntuacions: {
		"4d8": { descarregat: 3890, carregat: 2990 },
		"3d8sf": { descarregat: 4875, carregat: 3745 },
	},
};

beforeEach(() => {
	global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => historial }));
});

afterEach(() => {
	delete global.fetch;
});

function renderPage() {
	render(
		<MemoryRouter>
			<ResumHistoric />
		</MemoryRouter>
	);
}

describe("ResumHistoric", () => {
	test("reads the SIGAC snapshot from the same site", async () => {
		renderPage();

		await screen.findByText("3d8sf");
		expect(global.fetch).toHaveBeenCalledWith("/data/sigac-historial.json");
	});

	test("shows every castell with how many times, the 3d8sf among the castells de 8", async () => {
		renderPage();

		const card = (await screen.findByText("3d8sf")).closest(".resum-card");
		expect(card).toHaveTextContent("1c");
		expect(screen.getByText("4d8").closest(".resum-card")).toHaveTextContent("2");
		expect(screen.getByText("Pd4")).toBeInTheDocument();
		expect(screen.getByText("Castells de 8 i amb manilles")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "arxiu casteller del SIGAC" })).toHaveAttribute("href", "https://sigac.cat/colles/1");
	});

	test("filters by temporada", async () => {
		renderPage();
		await screen.findByText("3d8sf");

		fireEvent.change(screen.getByLabelText("Filtra per temporades:"), { target: { value: "2016-2017" } });

		expect(screen.queryByText("3d8sf")).not.toBeInTheDocument();
		expect(screen.getByText("4d8").closest(".resum-card")).toHaveTextContent("1");
	});

	test("says so when the snapshot cannot be loaded", async () => {
		global.fetch = jest.fn(async () => ({ ok: false, status: 404 }));
		renderPage();

		expect(await screen.findByText(/No s'han pogut carregar els castells/)).toBeInTheDocument();
	});
});
