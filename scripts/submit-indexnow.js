#!/usr/bin/env node

// Notifies IndexNow (Bing, Yandex, Seznam, Naver...) about every URL in the
// sitemap. Run after a deploy, once the key file is live:
//   npm run indexnow
// With --canvis, only about the pages changed by the last commit on gh-pages, as the daily
// publication does (.github/workflows/publica.yml):
//   npm run indexnow -- --canvis

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const siteUrl = "https://arreplegats.cat";
const publicDir = path.join(__dirname, "..", "public");
const endpoint = "https://api.indexnow.org/indexnow";
const historialFile = "data/sigac-historial.json";

// Pages that render the SiGAC data in the browser: their HTML stays the same when it changes.
const historialRoutes = ["/resum-historic/", "/llista-de-diades/", "/millors-diades/"];

function findIndexNowKey(dir) {
  const keys = fs
    .readdirSync(dir)
    .map((file) => file.match(/^([a-f0-9]{32})\.txt$/))
    .filter(Boolean)
    .map((match) => match[1]);

  if (keys.length !== 1) {
    throw new Error(`Expected exactly one IndexNow key file in ${dir}, found ${keys.length}.`);
  }

  return keys[0];
}

function getSitemapUrls(sitemapXml) {
  return [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

function buildIndexNowPayload(sitemapXml, key, urlList = getSitemapUrls(sitemapXml)) {
  return {
    host: new URL(siteUrl).host,
    key,
    keyLocation: `${siteUrl}/${key}.txt`,
    urlList,
  };
}

// The sync timestamp changes every day, even when the data does not.
function historialHaCanviat(previous, current) {
  const [before, after] = [previous, current].map((json) =>
    JSON.stringify({ ...JSON.parse(json), sincronitzat_at: null })
  );

  return before !== after;
}

function getChangedUrls(sitemapXml, changedFiles, historialChanged) {
  const changed = new Set(
    changedFiles
      .filter((file) => /(^|\/)index\.html$/.test(file))
      .map((file) => `${siteUrl}/${file.replace(/index\.html$/, "")}`)
  );

  if (historialChanged) {
    historialRoutes.forEach((route) => changed.add(`${siteUrl}${route}`));
  }

  return getSitemapUrls(sitemapXml).filter((url) => changed.has(url));
}

function getLastPublicationUrls(sitemapXml) {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

  git("fetch", "--quiet", "origin", "gh-pages");
  const current = git("rev-parse", "FETCH_HEAD").trim();
  const previous = `${current}~1`;
  const changedFiles = git("diff", "--name-only", "-z", previous, current).split("\0").filter(Boolean);
  const historialChanged =
    changedFiles.includes(historialFile) &&
    historialHaCanviat(git("show", `${previous}:${historialFile}`), git("show", `${current}:${historialFile}`));

  return getChangedUrls(sitemapXml, changedFiles, historialChanged);
}

async function main() {
  const key = findIndexNowKey(publicDir);
  const sitemapXml = fs.readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
  const urlList = process.argv.includes("--canvis") ? getLastPublicationUrls(sitemapXml) : undefined;
  const payload = buildIndexNowPayload(sitemapXml, key, urlList);

  if (payload.urlList.length === 0) {
    console.log("IndexNow: no page has changed, nothing to submit.");
    return;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  console.log(`IndexNow: ${response.status} ${response.statusText} (${payload.urlList.length} URLs)`);

  if (!response.ok) {
    console.error(await response.text());
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildIndexNowPayload,
  findIndexNowKey,
  getChangedUrls,
  getLastPublicationUrls,
  historialHaCanviat,
};
