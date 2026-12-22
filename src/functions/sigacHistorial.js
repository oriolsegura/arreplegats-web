// Història de la colla segons el SiGAC (sigac.cat): la instantània que scripts/sync-sigac.js
// desa a public/data/ en fer el build, perquè el token de l'API no arribi mai al navegador.

export const SIGAC_HISTORIAL_PATH = "/data/sigac-historial.json";

// Castells que el SiGAC no puntua tal com els fem nosaltres (castells simultanis)
const PUNTS_PROPIS = {
	"3d7+4d7": 2301,
};

const SIMULTANIS = [
	{ castells: ["3d7", "4d7"], nom: "3d7+4d7" },
];

export function toWebNotation(notacio) {
	if (/^2d/.test(notacio)) return "T" + notacio.slice(1);
	if (/^[pv]d/.test(notacio)) return notacio[0].toUpperCase() + notacio.slice(1);
	return notacio;
}

export function withResult(notation, resultat) {
	switch (resultat) {
		case "carregat":
			return notation + "C";
		case "intent":
			return "i" + notation;
		case "intent desmuntat":
			return "id" + notation;
		default:
			return notation;
	}
}

function isAssolit(resultat) {
	return resultat === "descarregat" || resultat === "carregat";
}

// Els castells de l'actuació ronda a ronda, amb els simultanis ajuntats en un de sol
function castellsPerRonda(actuacio) {
	const rondes = new Map();
	actuacio.castells.forEach(castell => {
		if (!rondes.has(castell.ronda)) rondes.set(castell.ronda, []);
		rondes.get(castell.ronda).push({
			notacio: castell.notacio,
			castell: toWebNotation(castell.notacio),
			resultat: castell.resultat,
		});
	});

	return [...rondes.keys()].sort((a, b) => a - b).map(ronda => {
		const castells = rondes.get(ronda);
		const simultani = SIMULTANIS.find(s =>
			castells.length === s.castells.length &&
			s.castells.every(n => castells.some(c => c.notacio === n)) &&
			castells.every(c => c.resultat === castells[0].resultat)
		);

		return simultani
			? [{ notacio: simultani.nom, castell: simultani.nom, resultat: castells[0].resultat }]
			: castells;
	});
}

function puntsDescarregat(historial, castell) {
	if (castell.notacio in PUNTS_PROPIS) return PUNTS_PROPIS[castell.notacio];
	const punts = historial.puntuacions?.[castell.notacio];
	return punts ? punts.descarregat : undefined;
}

// Ordre dels castells sense punts: estructura i pisos
function pesEstructura(castell) {
	const [estructura, resta = ""] = castell.split("d");
	const base = parseInt(estructura.replace("T", "2").replace("P", "1").replace("V", "1"), 10) || 0;
	const pisos = parseInt(resta, 10) || 0;
	return 10 * base + pisos;
}

export function resumCastells(historial, temporada = null) {
	const resum = new Map();

	historial.actuacions
		.filter(actuacio => !temporada || actuacio.temporada === temporada)
		.forEach(actuacio => {
			castellsPerRonda(actuacio).flat().forEach(castell => {
				if (!isAssolit(castell.resultat)) return;

				if (!resum.has(castell.castell)) {
					const punts = puntsDescarregat(historial, castell);
					resum.set(castell.castell, {
						castell: castell.castell,
						descarregats: 0,
						carregats: 0,
						punts,
						puntuat: punts !== undefined,
					});
				}

				const entrada = resum.get(castell.castell);
				if (castell.resultat === "descarregat") entrada.descarregats += 1;
				else entrada.carregats += 1;
			});
		});

	const castells = [...resum.values()];
	const puntuats = castells.filter(c => c.puntuat).sort((a, b) => b.punts - a.punts);
	const sensePunts = castells.filter(c => !c.puntuat).sort((a, b) => pesEstructura(b.castell) - pesEstructura(a.castell));

	return puntuats.concat(sensePunts);
}

function dataEuropea(iso) {
	const [any, mes, dia] = iso.split("-");
	return `${dia}/${mes}/${any}`;
}

export function diadesLlista(historial) {
	return historial.actuacions.map(actuacio => {
		const rondes = castellsPerRonda(actuacio);

		return {
			edicio: actuacio.edicio,
			data: dataEuropea(actuacio.data),
			motiu: actuacio.nom,
			ciutat: actuacio.ciutat || "",
			url: actuacio.url,
			temporada: actuacio.temporada,
			castells: rondes.map(ronda => {
				const castells = ronda.map(c => withResult(c.castell, c.resultat));
				const iguals = castells.length > 1 && castells.every(c => c === castells[0]);
				return iguals ? castells.length + castells[0] : castells.join("+");
			}),
			castellsNets: [...new Set(rondes.flat().map(c => c.castell))],
		};
	});
}

// «3d8sfC», «id2d8fm»… del SiGAC, escrits com a la web
export function toWebNotationWithResult(notacio) {
	const [, prefix = "", castell, carregat = ""] = notacio.match(/^(id|i)?(.+?)(C)?$/);
	return prefix + toWebNotation(castell) + carregat;
}

export function millorsDiades(historial, limit = 100) {
	return historial.actuacions
		.filter(actuacio => actuacio.punts)
		.sort((a, b) => b.punts - a.punts)
		.slice(0, limit)
		.map(actuacio => {
			const pendents = (actuacio.punts_castells || []).map(toWebNotationWithResult);
			const castells = castellsPerRonda(actuacio)
				.flat()
				.filter(c => !/^Pd4/.test(c.castell))
				.map(c => {
					const text = withResult(c.castell, c.resultat);
					const index = pendents.indexOf(text);
					if (index !== -1) pendents.splice(index, 1);
					return { text, compta: index !== -1 };
				});

			return {
				edicio: actuacio.edicio,
				data: dataEuropea(actuacio.data),
				motiu: actuacio.nom,
				ciutat: actuacio.ciutat || "",
				url: actuacio.url,
				temporada: actuacio.temporada,
				punts: actuacio.punts,
				castells,
			};
		});
}

export function temporadesAmbActuacions(historial) {
	return [...new Set(historial.actuacions.map(actuacio => actuacio.temporada))].sort();
}

export async function fetchHistorial(fetchImpl = fetch) {
	const response = await fetchImpl(SIGAC_HISTORIAL_PATH);
	if (!response.ok) throw new Error(`No s'ha pogut carregar l'historial (${response.status})`);
	return response.json();
}
