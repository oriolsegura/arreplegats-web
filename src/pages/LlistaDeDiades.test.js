import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import LlistaDeDiades from "./LlistaDeDiades";

const historial = {
	colla: { id: 1, nom: "Arreplegats de la Zona Universitària", nom_curt: "Arreplegats", url: "https://sigac.cat/colles/1" },
	actuacions: [
		{
			edicio: 300, nom: "XXIè Aniversari", data: "2016-12-22", hora: null, temporada: "2016-2017",
			lloc: null, ciutat: "Lleida", url: "https://sigac.cat/edicions/300",
			castells: [{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" }],
		},
		{
			edicio: 722, nom: "XXX Aniversari dels Arreplegats de la ZU", data: "2025-12-18", hora: "16:15", temporada: "2025-2026",
			lloc: "Facultat de Biologia de la UB", ciutat: "Barcelona", url: "https://sigac.cat/edicions/722",
			castells: [
				{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "3d8sf", resultat: "carregat" },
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

async function renderLoaded() {
	render(<LlistaDeDiades />);
	await screen.findByRole("button", { name: "Filtrar" });
}

describe("LlistaDeDiades", () => {
	test("finds the diades with a castell, linked to the SIGAC", async () => {
		await renderLoaded();

		fireEvent.change(screen.getByLabelText("Des de:"), { target: { value: "1995-09-01" } });
		fireEvent.change(screen.getByLabelText("Castell:"), { target: { value: "3d8sf" } });
		fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));

		const rows = within(screen.getByRole("table")).getAllByRole("row");
		expect(rows).toHaveLength(2);
		expect(rows[1]).toHaveTextContent("18/12/2025");
		expect(rows[1]).toHaveTextContent("4d8, 3d8sfC");
		expect(within(rows[1]).getByRole("link", { name: "XXX Aniversari dels Arreplegats de la ZU" })).toHaveAttribute("href", "https://sigac.cat/edicions/722");
	});

	test("filters by població and dates", async () => {
		await renderLoaded();

		fireEvent.change(screen.getByLabelText("Des de:"), { target: { value: "2016-09-01" } });
		fireEvent.change(screen.getByLabelText("Fins a:"), { target: { value: "2017-08-31" } });
		fireEvent.change(screen.getByLabelText("Població:"), { target: { value: "Lleida" } });
		fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));

		const rows = within(screen.getByRole("table")).getAllByRole("row");
		expect(rows).toHaveLength(2);
		expect(rows[1]).toHaveTextContent("XXIè Aniversari");
	});

	test("says when nothing matches", async () => {
		await renderLoaded();

		fireEvent.change(screen.getByLabelText("Des de:"), { target: { value: "2000-09-01" } });
		fireEvent.change(screen.getByLabelText("Fins a:"), { target: { value: "2001-08-31" } });
		fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));

		expect(screen.getByText("No s'han trobat resultats per a aquesta búsqueda.")).toBeInTheDocument();
		expect(screen.queryByRole("table")).not.toBeInTheDocument();
	});
});
