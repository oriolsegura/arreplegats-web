import {
	toWebNotation,
	withResult,
	resumCastells,
	diadesLlista,
	temporadesAmbActuacions,
	millorsDiades,
} from "./sigacHistorial";

const historial = {
	colla: { id: 1, nom: "Arreplegats de la Zona Universitària", nom_curt: "Arreplegats", url: "https://sigac.cat/colles/1" },
	actuacions: [
		{
			edicio: 300,
			nom: "XXIè Aniversari",
			data: "2016-12-22",
			hora: null,
			temporada: "2016-2017",
			lloc: null,
			ciutat: "Barcelona",
			url: "https://sigac.cat/edicions/300",
			castells: [
				{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "3d7", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "4d7", resultat: "descarregat" },
				{ ronda: 3, ronda_nom: "tercera", notacio: "2d8fm", resultat: "intent" },
				{ ronda: 5, ronda_nom: "pilar", notacio: "pd7fm", resultat: "carregat" },
			],
		},
		{
			edicio: 722,
			nom: "XXX Aniversari dels Arreplegats de la ZU",
			data: "2025-12-18",
			hora: "16:15",
			temporada: "2025-2026",
			lloc: "Facultat de Biologia de la UB",
			ciutat: "Barcelona",
			url: "https://sigac.cat/edicions/722",
			castells: [
				{ ronda: 1, ronda_nom: "primera", notacio: "4d8", resultat: "descarregat" },
				{ ronda: 2, ronda_nom: "segona", notacio: "3d8sf", resultat: "carregat" },
				{ ronda: 3, ronda_nom: "tercera", notacio: "3d8f", resultat: "descarregat" },
				{ ronda: 5, ronda_nom: "pilar", notacio: "vd5", resultat: "descarregat" },
				{ ronda: 6, ronda_nom: "pilar", notacio: "pd4", resultat: "descarregat" },
			],
		},
		{
			edicio: 900,
			nom: "Sense castells",
			data: "2026-10-01",
			hora: null,
			temporada: "2026-2027",
			lloc: null,
			ciutat: null,
			url: "https://sigac.cat/edicions/900",
			castells: [],
		},
	],
	estrenes: [],
	puntuacions: {
		"4d8": { descarregat: 3890, carregat: 2990 },
		"3d8sf": { descarregat: 4875, carregat: 3745 },
		"3d8f": { descarregat: 2645, carregat: 2035 },
		"pd7fm": { descarregat: 3360, carregat: 2585 },
		"vd5": { descarregat: 751, carregat: 751 },
		"3d7": { descarregat: 1000, carregat: 770 },
		"4d7": { descarregat: 900, carregat: 690 },
	},
};

describe("toWebNotation", () => {
	test("writes torres, pilars and vanos as the website does", () => {
		expect(toWebNotation("2d8fm")).toBe("Td8fm");
		expect(toWebNotation("pd7fm")).toBe("Pd7fm");
		expect(toWebNotation("vd6f")).toBe("Vd6f");
		expect(toWebNotation("3d8sf")).toBe("3d8sf");
		expect(toWebNotation("10d7")).toBe("10d7");
	});
});

describe("withResult", () => {
	test("marks carregats with C and intents in front", () => {
		expect(withResult("3d8sf", "carregat")).toBe("3d8sfC");
		expect(withResult("4d8", "descarregat")).toBe("4d8");
		expect(withResult("Td8fm", "intent")).toBe("iTd8fm");
		expect(withResult("4d8", "intent desmuntat")).toBe("id4d8");
	});
});

describe("resumCastells", () => {
	test("counts descarregats and carregats per castell, hardest first, without intents", () => {
		const resum = resumCastells(historial);

		expect(resum.map(c => c.castell)).toEqual(["3d8sf", "4d8", "Pd7fm", "3d8f", "3d7+4d7", "Vd5", "Pd4"]);
		expect(resum.find(c => c.castell === "4d8")).toMatchObject({ descarregats: 2, carregats: 0, puntuat: true });
		expect(resum.find(c => c.castell === "3d8sf")).toMatchObject({ descarregats: 0, carregats: 1 });
		expect(resum.find(c => c.castell === "Td8fm")).toBeUndefined();
	});

	test("joins a 3d7 and a 4d7 of the same ronda as the simultaneous 3d7+4d7", () => {
		const resum = resumCastells(historial);

		expect(resum.find(c => c.castell === "3d7+4d7")).toMatchObject({ descarregats: 1, puntuat: true });
		expect(resum.find(c => c.castell === "3d7")).toBeUndefined();
	});

	test("puts castells without points last", () => {
		const resum = resumCastells(historial);

		expect(resum[resum.length - 1]).toMatchObject({ castell: "Pd4", puntuat: false });
	});

	test("filters by temporada", () => {
		const resum = resumCastells(historial, "2016-2017");

		expect(resum.map(c => c.castell)).toEqual(["4d8", "Pd7fm", "3d7+4d7"]);
	});
});

describe("diadesLlista", () => {
	test("lists every actuació, oldest first, with its castells per ronda", () => {
		const diades = diadesLlista(historial);

		expect(diades).toHaveLength(3);
		expect(diades[1]).toMatchObject({
			data: "18/12/2025",
			motiu: "XXX Aniversari dels Arreplegats de la ZU",
			ciutat: "Barcelona",
			url: "https://sigac.cat/edicions/722",
			castells: ["4d8", "3d8sfC", "3d8f", "Vd5", "Pd4"],
			castellsNets: ["4d8", "3d8sf", "3d8f", "Vd5", "Pd4"],
		});
		expect(diades[0].castells).toEqual(["4d8", "3d7+4d7", "iTd8fm", "Pd7fmC"]);
		expect(diades[2]).toMatchObject({ ciutat: "", castells: [] });
	});

	test("writes identical castells of a ronda as how many, as 2Pd4", () => {
		const [diada] = diadesLlista({
			...historial,
			actuacions: [{
				...historial.actuacions[1],
				castells: [
					{ ronda: 1, ronda_nom: "primera", notacio: "Pd4", resultat: "descarregat" },
					{ ronda: 1, ronda_nom: "primera", notacio: "Pd4", resultat: "descarregat" },
					{ ronda: 7, ronda_nom: "pilar", notacio: "Pd4", resultat: "descarregat" },
					{ ronda: 7, ronda_nom: "pilar", notacio: "Pd4", resultat: "carregat" },
				],
			}],
		});

		expect(diada.castells).toEqual(["2Pd4", "Pd4+Pd4C"]);
	});
});

describe("temporadesAmbActuacions", () => {
	test("lists the temporades with actuacions, oldest first", () => {
		expect(temporadesAmbActuacions(historial)).toEqual(["2016-2017", "2025-2026", "2026-2027"]);
	});
});

describe("millorsDiades", () => {
	const ambPunts = {
		...historial,
		actuacions: historial.actuacions.map(actuacio => ({
			...actuacio,
			punts: { 300: 9000, 722: 12000, 900: null }[actuacio.edicio],
			punts_castells: { 300: ["4d8", "3d7", "pd7fmC"], 722: ["4d8", "3d8sfC", "3d8f", "vd5"], 900: [] }[actuacio.edicio],
		})),
	};

	test("ranks the actuacions with points by SIGAC's score, best first", () => {
		const diades = millorsDiades(ambPunts);

		expect(diades.map(d => d.edicio)).toEqual([722, 300]);
		expect(diades[0]).toMatchObject({ punts: 12000, data: "18/12/2025", url: "https://sigac.cat/edicions/722" });
	});

	test("marks the castells that score and leaves the pilars de 4 out", () => {
		const [diada] = millorsDiades(ambPunts);

		expect(diada.castells).toEqual([
			{ text: "4d8", compta: true },
			{ text: "3d8sfC", compta: true },
			{ text: "3d8f", compta: true },
			{ text: "Vd5", compta: true },
		]);
	});

	test("keeps at most the limit", () => {
		expect(millorsDiades(ambPunts, 1)).toHaveLength(1);
	});
});
