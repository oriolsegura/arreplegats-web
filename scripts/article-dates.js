// Dates de publicació i de modificació dels articles, tretes de l'historial de git dels fitxers
// que en tenen el contingut. Així no s'han de mantenir a mà ni canvien amb cada publicació diària.

const { execFileSync } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const routeMetaFile = "src/data/routeMeta.json";

// Fitxers amb el contingut de cada article. El primer marca la data de publicació.
const articleSources = {
  "/historia-de-la-colla": ["src/pages/HistoriaDeLaColla.js"],
  "/vida-universitaria": ["src/pages/VidaUniversitaria.js"],
  "/llista-de-caps-de-colla": ["src/pages/CapsDeColla.js", "src/data/caps-de-colla.json"],
  "/llista-de-presidents": ["src/pages/Presidents.js", "src/data/presidents.json"],
  "/els-castells-universitaris": ["src/pages/ElsCastellsUniversitaris.js", "src/data/events-universitaris.json"],
  "/gralles-i-tabals": ["src/pages/GrallesTabals.js"],
};

function git(args, cwd) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "ignore"],
  });
}

// Un clon parcial (fetch-depth: 1) atribuiria tot el contingut a l'últim commit
function hasFullHistory(cwd) {
  try {
    return git(["rev-parse", "--is-shallow-repository"], cwd).trim() === "false";
  } catch {
    return false;
  }
}

const jsonCache = new Map(); // Totes les fitxes de castells surten del mateix fitxer

function readJson(file, commit, cwd) {
  const id = `${commit}:${file}`;

  if (!jsonCache.has(id)) {
    try {
      jsonCache.set(id, JSON.parse(git(["show", id], cwd)));
    } catch {
      jsonCache.set(id, null); // El fitxer s'havia esborrat o el JSON d'aquell commit no era vàlid
    }
  }

  return jsonCache.get(id);
}

function getEntry(file, commit, key, cwd) {
  const entry = key.reduce((value, name) => value?.[name], readJson(file, commit, cwd));

  return entry === undefined || entry === null ? null : JSON.stringify(entry);
}

// Dates, de la més antiga a la més nova, en què ha canviat un fitxer o una entrada d'un JSON
function getChangeDates({ file, key }, cwd) {
  const commits = git(["log", "--reverse", "--format=%H %cI", "--", file], cwd)
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" "));

  if (!key) {
    return commits.map(([, date]) => date);
  }

  let previous = null;

  return commits
    .filter(([commit]) => {
      const entry = getEntry(file, commit, key, cwd);
      const changed = entry !== null && entry !== previous;
      previous = entry ?? previous;
      return changed;
    })
    .map(([, date]) => date);
}

function getContentDates(sources, cwd = rootDir) {
  if (!hasFullHistory(cwd)) {
    return null;
  }

  const [published, ...others] = sources.map((source) => getChangeDates(source, cwd));

  if (published.length === 0) {
    return null;
  }

  const [dateModified] = [...published, ...others.flat()].sort((a, b) => Date.parse(b) - Date.parse(a));

  return { datePublished: published[0], dateModified };
}

function getRouteSources(route) {
  const [, segment, slug] = route.split("/");

  if (segment === "castells") {
    return [{ file: "src/data/castells-top.json", key: [slug] }];
  }

  return [
    ...articleSources[route].map((file) => ({ file })),
    { file: routeMetaFile, key: ["routes", segment] },
  ];
}

function getRouteDates(route) {
  return getContentDates(getRouteSources(route));
}

module.exports = {
  articleSources,
  getContentDates,
  getRouteDates,
};
