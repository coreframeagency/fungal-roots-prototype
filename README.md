# Fungal Roots Sri Lanka — web app prototype

A static, dependency-free prototype (HTML, CSS, vanilla JS). Open `index.html` through any static server, for example `npx serve .`. Pages route on the URL hash, for example `#explore`, `#record`, `#review` and `#dashboard`.

## Structure
- `index.html`: the app shell, glass pill nav and mobile tab bar
- `css/app.css`: the brand system and every screen's styles. `css/map.css` holds the minimal MapLibre styles
- `js/core.js`: icons, species, stories, state, the router and the role switcher (Visitor, Contributor, Staff)
- `js/maps.js`: the real district map (MapLibre GL 5, loaded from a CDN), with clustering, density, 3D extrusion and an SVG fallback
- `js/public.js`: Home, Explore, Observation, Species library and detail, Stories, Article, About, Brand
- `js/contrib.js`: Sign in, Record a find (3 steps), AI result, My finds, Profile. The demo AI service is `FR.AI`
- `js/staff.js`: Review queue, Review detail, Research dashboard, Report builder with CSV, GeoJSON and HTML exports
- `data/districts.json`: Sri Lanka's 25 district boundaries, from geoBoundaries (CC BY 4.0), simplified
- `data/obs.json`: 60 SAMPLE observations. People, dates, IDs and counts are invented

## Demo-only parts and their production replacements
| Demo | Production |
|---|---|
| Sample observations in `obs.json` and localStorage | A database with an API, e.g. Postgres with PostGIS |
| Role switcher with no real login | Real authentication, e.g. magic link or Google, with a staff role |
| `FR.AI.identify()` returns simulated results | A server endpoint `/api/identify` that holds the model key and calls the image-analysis service. No keys in the browser |
| "Live AI check (beta)" uses the Claude artifact runtime | Remove it, or route it through the same server endpoint |
| Map: district shapes only, with no satellite or terrain imagery | A tile service (MapTiler, Mapbox or Esri) with a domain-restricted key, which adds the Satellite and Terrain styles |
| GPS falls back to a demo fix when blocked | Browser geolocation over HTTPS |
| Photos stored as data URLs in the browser | Uploads to object storage (S3 or R2) with resizing |
| HTML report export | A server-side PDF render of the same template |
| GeoJSON export of the sample data | A PostGIS query, with exact points for staff and rounded points for the public |

Never present a photo identification as proof that a mushroom is safe to eat.

## Deploy (Render static site)
1. Push this folder to a GitHub repo (e.g. `coreframeagency/fungal-roots-prototype`).
2. In Render: New → Blueprint → pick the repo. `render.yaml` sets it up as a static site with no build step.
3. Every push to `main` redeploys.
4. After the first deploy, change the `og:image` and `twitter:image` tags in `index.html` to the full URL (e.g. `https://fungal-roots-prototype.onrender.com/img/og.jpg`), because some social apps ignore relative image URLs.

Outside Claude, downloads use the browser directly and the "Live AI check (beta)" button stays hidden. Everything else works the same, and the map loads MapLibre from jsDelivr.
