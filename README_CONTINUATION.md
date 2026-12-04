# Fungal Roots Sri Lanka — prototype continuation

Open `index.html` through a local HTTP server (`python -m http.server 8000` in this folder), then visit `http://localhost:8000`. The pages are responsive static HTML, CSS and JavaScript. No build command is required.

## Changes in this revision

- Reworked Explore sighting detail with a two-column editorial header, contained image gallery, thumbnails, record facts and responsive mobile layout.
- Adjusted mobile home hero image positioning to keep the top mushroom visible.
- Paper remains Explore map default; fallback SVG map now uses a light palette.
- Record flow attempts live camera access where supported. Top, underside and habitat photos are all required before advancing. Gallery and demo photos remain available.
- Preserved the approved hamburger menu and the existing admin blog block editor and page transitions.
- Corrected stray placeholder and misleading delivery text. A failed local save no longer advances the flow.
- The sign-in page now uses the existing Amanita photo in a responsive editorial layout. The 3D model file remains in `models/` for optional future use, but is not loaded by the login page.

## Prototype boundaries

This is a browser-local demonstration. Sample sign-in, records, admin decisions, blog content and report exports do not use a shared backend. There is no real email, authenticated role enforcement, server photo upload, expert review, durable sync or production identification service. Live camera needs device permission and a secure origin (localhost or HTTPS). A live AI control may depend on the host environment's optional tool and does not constitute a deployed identification endpoint. Never use an AI suggestion to judge edibility.

## Verification

JavaScript syntax and index asset references were checked. The responsive layouts and device camera were not visually verified in a browser in this environment; test on a real phone and desktop before deployment. The 3D GLB is a 25 cm stylised specimen, 208,608 triangles and 6.7 MB, with grooved gills, rough bark, moss, lichen and roots. It is not yet a photoreal scan.
