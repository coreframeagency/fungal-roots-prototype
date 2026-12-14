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
| `AI_API_KEY` | Genus suggestion from photos | The client's own AI provider account, so they can top it up |
| `MAPTILER_KEY` | Satellite and terrain map styles | maptiler.com → API keys. Restrict it to the site domain and the app |
| `SMTP_URL` or `RESEND_API_KEY` | Password-reset and notification email | Optional. Without it, admins reset passwords from the Users page |

## Google Maps

Not needed. The map is MapLibre (open source) with Sri Lanka's district shapes, so the base map has no key and no per-view bill. Google Maps would add a billing account and per-load charges for the same result. If the client wants satellite imagery, MapTiler covers it with one restricted key.

## Store accounts (final phase)

- Google Play Console: USD 25 once, in the Fungal Roots name. Add COREFRAME as a user.
- Apple Developer Program: USD 99 a year, in the Fungal Roots name. Add COREFRAME as an admin.
