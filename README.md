# Arreplegats de la Zona Universitària

## Dades del SIGAC

El resum històric, la llista de diades i les millors diades surten de l'arxiu del [SiGAC](https://sigac.cat/colles/1) (`GET /api/colles/1/historial`). Abans de cada build, `scripts/sync-sigac.js` en desa una instantània a `public/data/sigac-historial.json`, i les pàgines la llegeixen des del mateix domini: el token de l'API no arriba mai al navegador.

Per desplegar amb les dades al dia:

```bash
SIGAC_API_TOKEN=el-token-de-la-web npm run deploy
```

Sense `SIGAC_API_TOKEN`, o si el SIGAC no respon, el build continua amb la instantània que ja hi ha al repositori. També es pot actualitzar sola amb `npm run sync-sigac`. El token l'obté un administrador del SIGAC amb `php artisan api:client arreplegats-web`; no el posis mai al codi ni en un fitxer versionat.
