# Arreplegats de la Zona Universitària

## Dades del SiGAC

El resum històric, la llista de diades i les millors diades surten de l'arxiu del [SiGAC](https://sigac.cat/colles/1) (`GET /api/colles/1/historial`). Abans de cada build, `scripts/sync-sigac.js` en desa una instantània a `public/data/sigac-historial.json`, i les pàgines la llegeixen des del mateix domini: el token de l'API no arriba mai al navegador.

## Publicació

La web es publica sola cada matinada amb les dades del SiGAC (`.github/workflows/publica.yml`): sincronitza, passa els tests, fa el build de `main` i el puja a la branca `gh-pages`. Tot el que es fusiona a `main`, doncs, surt publicat l'endemà com a molt tard. Per publicar-la al moment: Actions > «Publica la web» > Run workflow.

Si el SiGAC no respon o el token no val, l'execució falla (GitHub n'avisa per correu) i la web es queda com estava. El token és el secret `SIGAC_API_TOKEN` del repositori. L'obté un administrador del SiGAC amb `php artisan api:client arreplegats-web`; no el posis mai al codi ni en un fitxer versionat.

També es pot desplegar a mà:

```bash
SIGAC_API_TOKEN=el-token-de-la-web npm run deploy
```

Sense `SIGAC_API_TOKEN`, o si el SiGAC no respon, aquest build continua amb la instantània que hi ha al repositori, que pot ser més antiga que la publicada. Es pot actualitzar amb `npm run sync-sigac`.

## Cercadors

La publicació automàtica avisa [IndexNow](https://www.indexnow.org) (Bing, Yandex...) només de les pàgines que han canviat. Després de publicar a mà, es pot fer amb `npm run indexnow -- --canvis`, o amb `npm run indexnow` per enviar tot el sitemap.

Les dates de publicació i de modificació dels articles (`datePublished` i `dateModified`) surten de l'historial de git dels fitxers que en tenen el contingut (`scripts/article-dates.js`). Cal, doncs, un clon amb tot l'historial.
