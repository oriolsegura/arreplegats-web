#!/usr/bin/env node

// Desa la història de la colla segons el SiGAC (sigac.cat) a public/data/sigac-historial.json,
// d'on la llegeixen el resum històric i la llista de diades. S'executa abans de cada build
// (prebuild) amb el token de l'API de la web, que només viu a l'entorn de qui fa el build:
//   SIGAC_API_TOKEN=... npm run deploy
// Sense token, o si el SiGAC no respon, es manté la instantània que ja hi ha al repositori.
// Amb --obligatori (la publicació automàtica, .github/workflows/publica.yml) això és un error.

const fs = require("fs");
const path = require("path");

const DEFAULT_API_URL = "https://sigac.cat/api";
const COLLA_ID = 1; // Arreplegats de la Zona Universitària al SiGAC
const DEFAULT_OUTPUT = path.join(__dirname, "..", "public", "data", "sigac-historial.json");

function buildHistorialUrl(apiUrl, collaId) {
  return new URL(`${apiUrl.replace(/\/$/, "")}/colles/${collaId}/historial`).toString();
}

// El token va a la capçalera: a la URL acabaria als logs d'accés
function buildHeaders(token) {
  return { Accept: "application/json", Authorization: `Bearer ${token}` };
}

function validateHistorial(historial) {
  if (!historial || typeof historial !== "object" || !Array.isArray(historial.actuacions) || !historial.colla) {
    throw new Error("La resposta del SiGAC no té la forma esperada (colla i actuacions).");
  }
  if (historial.actuacions.length === 0) {
    throw new Error("La resposta del SiGAC no té cap actuació.");
  }
  return historial;
}

async function syncSigac({
  token = process.env.SIGAC_API_TOKEN,
  apiUrl = process.env.SIGAC_API_URL || DEFAULT_API_URL,
  output = DEFAULT_OUTPUT,
  fetchImpl = fetch,
  now = () => new Date(),
  log = console,
} = {}) {
  if (!token) {
    log.warn("SiGAC: sense SIGAC_API_TOKEN, es manté la instantània actual.");
    return "skipped";
  }

  try {
    const response = await fetchImpl(buildHistorialUrl(apiUrl, COLLA_ID), {
      headers: buildHeaders(token),
    });
    if (!response.ok) {
      throw new Error(`el SiGAC ha respost ${response.status}`);
    }

    const historial = validateHistorial(await response.json());
    const snapshot = { ...historial, sincronitzat_at: now().toISOString() };

    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(snapshot) + "\n");
    log.log(`SiGAC: ${historial.actuacions.length} actuacions desades a ${path.relative(process.cwd(), output)}.`);
    return "updated";
  } catch (error) {
    const message = String(error.message).split(token).join("***");
    log.warn(`SiGAC: no s'ha pogut actualitzar (${message}); es manté la instantània actual.`);
    return "failed";
  }
}

// El codi de sortida: només falla si la sincronització era obligatòria i no s'ha fet
function exitCode(result, args) {
  return args.includes("--obligatori") && result !== "updated" ? 1 : 0;
}

if (require.main === module) {
  syncSigac().then((result) => {
    process.exitCode = exitCode(result, process.argv.slice(2));
    if (process.exitCode) {
      console.error("::error::No s'han pogut sincronitzar les dades del SiGAC: la web no es publica.");
    }
  });
}

module.exports = {
  buildHeaders,
  buildHistorialUrl,
  exitCode,
  validateHistorial,
  syncSigac,
};
