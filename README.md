# Fungal Roots Sri Lanka

Website, web platform and (final phase) Android and iOS apps for recording and mapping the fungi of Sri Lanka.

- `web/`: the app every surface runs. Vanilla HTML, CSS and JS, hash routes.
- `api/`: Node and Express API with Postgres. Serves `web/` on the same origin.
- `mobile/`: Capacitor shell for Android and iOS (final phase).
- `docs/ROUTES.md`: every screen and API route, with who can use it.
- `docs/KEYS.md`: keys and accounts to set up.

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

Phase 1 in progress. Done: accounts, roles, admin-created logins. Records, photos and the map still read sample data from `web/data/obs.json` until the observations API lands.
