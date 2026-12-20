# Keys and accounts

Set these in Render (service `fungal-roots`, Environment). Never commit them.

## Needed now

| Variable | What it is | Where to get it |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | Neon project → Connection details → pooled connection string |
| `ADMIN_EMAIL` | First admin login | Your choice. Used once, on an empty database |
| `ADMIN_PASSWORD` | First admin's temporary password | Your choice. Changed at first sign-in |
| `ADMIN_NAME` | First admin's name | Your choice |

## Needed for the next steps

| Variable | For | Where |
|---|---|---|
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Photo storage | Cloudflare → R2 → Manage API tokens (object read and write on one bucket) |
| `AI_API_KEY` | Photo suggestions and report setup | The client's own AI account (billing in their name). We create the key and hand it over. Anthropic by default |
| `AI_PROVIDER` | `anthropic` (default) or `openai` | Optional. For `openai`, also set `AI_MODEL` |
| `AI_MODEL_REPORTS`, `AI_MODEL_VISION` | Which models | Optional. Defaults: a small fast model for reports, a stronger one for photos |
| `AI_DAILY_PER_USER`, `AI_MONTHLY_TOTAL` | Spending caps (requests) | Optional. Defaults 30 per person per day, 3000 a month for the whole site |
| `GOOGLE_MAPS_KEY` | Sharper satellite (street-level, sub-metre) | Google Cloud → enable billing and the **Map Tiles API** → Credentials → API key. Restrict it to that one API and to HTTP referrers: the site domain, plus `https://localhost/*` for the Android app. 100,000 tiles a month are free, then about USD 0.60 per 1,000. Set a daily quota and a budget alert in Cloud Console. Takes priority over `MAPTILER_KEY` |
| `MAPTILER_KEY` | Satellite imagery (alternative) | maptiler.com → API keys. Restrict it to the site domain and the app. The key is public by design, so the domain restriction is the protection |
| `PMTILES_URL` | Street map of Sri Lanka (self-hosted) | See `docs/MAP-TILES.md`. A public URL to one `.pmtiles` file on Cloudflare R2 |
| `TERRAIN_TILES_URL` | Height data for 3D | Optional. Defaults to the free public AWS terrain tiles. Replace to self-host |
| `RESEND_API_KEY`, `EMAIL_FROM` | Scheduled email reports | Optional. resend.com › API keys; `EMAIL_FROM` like `Fungal Roots <reports@fungalroots.com>` on a domain verified in Resend (SPF and DKIM records). Without them, reports are saved and previewed but not sent |
| `PUBLIC_URL` | Links inside emails | Optional. `https://fungalroots.com` |

## Google Maps

Not needed. The map is MapLibre (open source). Streets and place names come from OpenStreetMap, served from a Sri Lanka file we host ourselves, so there is no per-view bill. Terrain is free public height data. Satellite is the only paid piece, through one restricted MapTiler key. Google Maps would add a billing account and per-load charges for the same result.

## Store accounts (final phase)

- Google Play Console: USD 25 once, in the Fungal Roots name. Add COREFRAME as a user.
- Apple Developer Program: USD 99 a year, in the Fungal Roots name. Add COREFRAME as an admin.

## Domain: fungalroots.com

The web app and the API share one address, so no CORS setting is needed for the website.

1. In Render, open the `fungal-roots` service, then Settings, then Custom Domains. Add `fungalroots.com` and `www.fungalroots.com`.
2. At the domain registrar, add the records Render shows. Usually an `A` record for the root and a `CNAME` for `www`. Render issues the HTTPS certificate on its own once DNS resolves.
3. Redirect `www` to the root, or the root to `www`, in Render. Pick one and keep it.
4. If photos or tiles use their own subdomain (for example `tiles.fungalroots.com` on Cloudflare R2), add it to `PMTILES_URL`. The security policy in `api/src/hardening.js` allows exactly the hosts set in the environment.
5. Sending email from the domain (for password resets and reports, later) needs SPF, DKIM and DMARC records from the email provider.
