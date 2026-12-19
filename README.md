# Fungal Roots Sri Lanka

Website, web platform and (final phase) Android and iOS apps for recording and mapping the fungi of Sri Lanka.

- `web/`: the app every surface runs. Vanilla HTML, CSS and JS, hash routes.
- `api/`: Node and Express API with Postgres. Serves `web/` on the same origin.
- `mobile/`: Capacitor shell for Android and iOS. Built in GitHub Actions (`.github/workflows/android.yml`).
- `docs/ROUTES.md`: every screen and API route, with who can use it.
- `docs/KEYS.md`: keys and accounts to set up.
- `docs/DEPLOY.md`: Neon, Render, domain, first sign-in.
- `docs/PLAY-STORE.md`: Play Console listing, Data safety answers, signing and release.

## Run locally

```bash
cd api
npm install
DATABASE_URL=postgres://... ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=Temp-pass-123 npm run dev
```

Open http://localhost:8080. Migrations run on start. The first admin is created only when the database has no users.

## Tests

```bash
cd api && DATABASE_URL=postgres://.../empty_test_db npm test
```

The tests drop and recreate the schema, so point them at a throwaway database.

## Status

Phase 1 build complete and tested: accounts and roles, recording with photos and location privacy, offline queue, review with questions and evidence requests, AI suggestions (when a key is set), species manager, stories and site pages editor, reports with CSV, Darwin Core and GeoJSON, invites and CSV import, account deletion and data download. Android and iOS app shell ready; the release build needs the store accounts and signing key (see docs/PLAY-STORE.md).
