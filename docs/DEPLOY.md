# Deploy: Fungal Roots

One Render web service runs the API and serves the website. One Neon Postgres database holds everything, including photos (until Cloudflare R2 is added). The Android and iOS apps are the same website packaged by Capacitor; they call the live server.

## 1. Database (Neon)

1. Create a Neon project `fungal-roots`, region Singapore (`aws-ap-southeast-1`), the closest to Sri Lanka.
2. Copy the **pooled** connection string. It goes into `DATABASE_URL`.
3. Nothing else: migrations run on every start, and the first start seeds the starter stories and site pages.

## 2. Web service (Render)

1. New › Blueprint › this repository, branch `main` (after `feature/phase-1-backend` is merged). Render reads `render.yaml`.
2. Fill the secret values (see `docs/KEYS.md`):

| Variable | Needed for launch | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Neon pooled string |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Yes | Used once, on an empty database. The password must be changed at first sign-in |
| `CORS_ORIGINS` | Yes (set by the blueprint) | `capacitor://localhost,https://localhost` lets the apps call the API |
| `AI_API_KEY` | No | Without it, records go straight to reviewers and AI buttons stay hidden |
| `GOOGLE_MAPS_KEY` | No | Google satellite at street level (Map Tiles API). Without it the site uses MapTiler if `MAPTILER_KEY` is set, otherwise free Sentinel-2 imagery that softens past zoom 13 |
| `MAPTILER_KEY` | No | Alternative satellite source, used only when there is no Google key |
| `PMTILES_URL` | No | Without it, the map shows district outlines and labels only |

3. Plan: Starter or higher (the free plan sleeps after 15 minutes, so the app would wait about a minute on first open).
4. Health check: `/api/health` (set by the blueprint).

## 3. Domain

Render › service › Settings › Custom Domains: add `fungalroots.com` and `www.fungalroots.com`, then add the DNS records Render shows at the registrar. Render issues HTTPS on its own. Redirect `www` to the root.

## 4. After the first deploy

1. Sign in with `ADMIN_EMAIL` and the temporary password; set a new one.
2. Users and logins › Settings: set the **contact email** (used in the privacy policy, terms and the store listing). Decide on sign-up.
3. Blog editor › Site pages: read the About, Privacy, Terms and Account deletion pages and adjust the wording. They are drafts written from how the system works; the client should confirm them (photo licence, age limit, contact).
4. Blog editor › Stories: keep, edit or delete the six starter stories.
5. Create the reviewer logins (Users and logins › New login, or Invites, or CSV import).
6. Open `https://fungalroots.com/privacy` and `/delete-account`: these are the URLs for the Play Console.

## Staging (live now)

- URL: `https://fungal-roots-staging.onrender.com` (Render, Singapore, Starter plan), branch `feature/phase-1-backend`
- Database: Neon project `fungal-roots-staging` (Singapore)
- Render redeploys on commits that touch `api/`. A change only in `web/` needs a manual deploy (Render › Manual Deploy).

## If the only admin loses their two-step phone and recovery codes

Run in the Neon SQL editor: `update users set totp_enabled = false, totp_secret = null where email = 'admin@example.com';` then sign in with the password and set it up again.

## 5. Android app

See `docs/PLAY-STORE.md`. In short: set the `API_BASE` repository variable to `https://fungalroots.com`, add the four signing secrets, run the "Android app" workflow, upload the `.aab`.

## 6. Checks after each deploy

```
curl -s https://fungalroots.com/api/health        # {"ok":true}
curl -sI https://fungalroots.com/ | grep -i strict-transport
curl -s -o /dev/null -w "%{http_code}\n" https://fungalroots.com/privacy   # 200
```

Then on a phone: open the site, sign in, record a find with the camera and GPS, check it appears in the review queue.

## Costs to expect (USD, check current prices)

- Render web service: Starter plan, monthly.
- Neon: free tier holds the first months of records; photos in the database grow it, so plan R2 before thousands of photos.
- MapTiler (satellite only): free tier, then paid by map loads.
- AI suggestions: paid per request on the client's own account, capped in Settings.
- Google Play: USD 25 once. Apple: USD 99 a year.
