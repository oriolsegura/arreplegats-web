#!/usr/bin/env node

// Notifies IndexNow (Bing, Yandex, Seznam, Naver...) about every URL in the
// sitemap. Run after a deploy, once the key file is live:
//   npm run indexnow

const fs = require("fs");
const path = require("path");

const siteUrl = "https://arreplegats.cat";
const publicDir = path.join(__dirname, "..", "public");
const endpoint = "https://api.indexnow.org/indexnow";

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

function buildIndexNowPayload(sitemapXml, key) {
  return {
    host: new URL(siteUrl).host,
    key,
    keyLocation: `${siteUrl}/${key}.txt`,
    urlList: [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
  };
}

async function main() {
  const key = findIndexNowKey(publicDir);
  const sitemapXml = fs.readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
  const payload = buildIndexNowPayload(sitemapXml, key);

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
};
