const fs = require("fs");
const os = require("os");
const path = require("path");
const { buildHeaders, buildHistorialUrl, exitCode, validateHistorial, syncSigac } = require("../scripts/sync-sigac");

const historial = {
	colla: { id: 1, nom: "Arreplegats de la Zona Universitària", nom_curt: "Arreplegats", url: "https://sigac.cat/colles/1" },
	actuacions: [
		{
			edicio: 722,
			nom: "XXX Aniversari dels Arreplegats de la ZU",
			data: "2025-12-18",
			hora: "16:15",
			temporada: "2025-2026",
			lloc: "Facultat de Biologia de la UB",
			ciutat: "Barcelona",
			url: "https://sigac.cat/edicions/722",
			castells: [{ ronda: 2, ronda_nom: "segona", notacio: "3d8sf", resultat: "carregat" }],
		},
	],
	estrenes: [],
	puntuacions: { "3d8sf": { descarregat: 4875, carregat: 3745 } },
};

function tempOutput() {
	return path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sigac-")), "sigac-historial.json");
}

const quiet = { warn: () => {}, log: () => {} };

function fakeFetch(body, status = 200) {
	return jest.fn(async () => ({
		ok: status >= 200 && status < 300,
		status,
		json: async () => body,
	}));
}

describe("sync-sigac", () => {
	test("asks the SIGAC for the colla's historial with the token in the header, never in the URL", async () => {
		expect(buildHistorialUrl("https://sigac.cat/api/", 1)).toBe("https://sigac.cat/api/colles/1/historial");
		expect(buildHeaders("secret")).toMatchObject({ Authorization: "Bearer secret" });

		const fetchImpl = fakeFetch(historial);
		await syncSigac({ token: "secret", output: tempOutput(), fetchImpl, log: quiet });

		const [url, options] = fetchImpl.mock.calls[0];
		expect(url).toBe("https://sigac.cat/api/colles/1/historial");
		expect(options.headers.Authorization).toBe("Bearer secret");
	});

	test("rejects answers without actuacions", () => {
		expect(() => validateHistorial({ colla: {} })).toThrow();
		expect(() => validateHistorial({ ...historial, actuacions: [] })).toThrow();
		expect(validateHistorial(historial)).toBe(historial);
	});

	test("writes the snapshot, with when it was taken and without the token", async () => {
		const output = tempOutput();
		const fetchImpl = fakeFetch(historial);

		const result = await syncSigac({ token: "secret", output, fetchImpl, now: () => new Date("2026-12-14T12:00:00Z"), log: quiet });

		expect(result).toBe("updated");
		const written = fs.readFileSync(output, "utf8");
		expect(written).not.toContain("secret");
		expect(JSON.parse(written)).toMatchObject({ ...historial, sincronitzat_at: "2026-12-14T12:00:00.000Z" });
	});

	test("keeps the current snapshot without a token, and does not call the SIGAC", async () => {
		const output = tempOutput();
		fs.writeFileSync(output, "{\"vell\":true}");
		const fetchImpl = fakeFetch(historial);

		const result = await syncSigac({ token: "", output, fetchImpl, log: quiet });

		expect(result).toBe("skipped");
		expect(fetchImpl).not.toHaveBeenCalled();
		expect(fs.readFileSync(output, "utf8")).toBe("{\"vell\":true}");
	});

	test("keeps the current snapshot when the SIGAC fails", async () => {
		const output = tempOutput();
		fs.writeFileSync(output, "{\"vell\":true}");

		const result = await syncSigac({ token: "secret", output, fetchImpl: fakeFetch({ message: "Unauthenticated." }, 401), log: quiet });

		expect(result).toBe("failed");
		expect(fs.readFileSync(output, "utf8")).toBe("{\"vell\":true}");
	});

	test("only fails the build when the sync is mandatory", () => {
		expect(exitCode("failed", [])).toBe(0);
		expect(exitCode("skipped", [])).toBe(0);
		expect(exitCode("updated", ["--obligatori"])).toBe(0);
		expect(exitCode("failed", ["--obligatori"])).toBe(1);
		expect(exitCode("skipped", ["--obligatori"])).toBe(1);
	});

	test("never prints the token when the request fails", async () => {
		const warn = jest.fn();
		const fetchImpl = jest.fn(async () => { throw new Error("connect ECONNREFUSED https://sigac.cat/api?token=secret"); });

		await syncSigac({ token: "secret", output: tempOutput(), fetchImpl, log: { warn, log: jest.fn() } });

		expect(warn.mock.calls.join(" ")).not.toContain("secret");
	});

	test("ships a snapshot in public/data", () => {
		const snapshot = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "public", "data", "sigac-historial.json"), "utf8"));

		expect(validateHistorial(snapshot)).toBe(snapshot);
	});
});
