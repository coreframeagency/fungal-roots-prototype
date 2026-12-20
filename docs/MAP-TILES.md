# Map tiles

The street map is one file, `sri-lanka.pmtiles` (roughly 100 to 250 MB), stored on Cloudflare R2. The browser reads only the pieces it needs, so no tile server is running.

## Build the file

Needs the `pmtiles` command-line tool (go-pmtiles) and a Protomaps planet build.

```bash
pmtiles extract https://build.protomaps.com/YYYYMMDD.pmtiles sri-lanka.pmtiles \
  --bbox=79.4,5.8,82.1,9.95 --maxzoom=15
```

Use a recent date from build.protomaps.com. Re-run it every few months to pick up new roads and places.

## Host it

1. Cloudflare R2: create a bucket, upload `sri-lanka.pmtiles`.
2. Turn on public access for the bucket (an `r2.dev` address is fine to start; a custom domain is better later).
3. Add a CORS rule on the bucket: allow `GET` and `HEAD`, allow header `Range`, expose `ETag`, allowed origins = the site domain and `capacitor://localhost`, `https://localhost` for the apps.
4. In Render, set `PMTILES_URL` to the file's public URL. Redeploy.

Until `PMTILES_URL` is set the map shows the district shapes only. Nothing breaks.

## Satellite and terrain

- Satellite: set `GOOGLE_MAPS_KEY` (Map Tiles API, restricted to the site domain) for street-level imagery. The browser fetches Google tiles itself; our server only holds the session token, because Google's terms forbid relaying or storing tiles. Without a Google key, `MAPTILER_KEY` is used, and without either the map uses free Sentinel-2 imagery. Place names, road names and shops stay on top of satellite as a hybrid layer.
- Terrain (3D): uses free public height tiles by default. Set `TERRAIN_TILES_URL` (Terrarium encoding, `{z}/{x}/{y}` template) to point at your own copy.

## Licences

OpenStreetMap data: ODbL, credit shown on the map. Protomaps basemap styles and MapLibre: BSD-3. Noto Sans label fonts: SIL OFL (`web/map-assets/fonts/OFL.txt`). Only Latin glyph ranges are bundled, so Sinhala and Tamil place names will not render until those ranges are added.
