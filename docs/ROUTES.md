# Routes

The web app and the Android and iOS apps share every route below. Routes are hash URLs, so `/#explore` opens the map in the browser and in the app.

## Screens

| Route | Screen | Who |
|---|---|---|
| `#home` | Home | Everyone |
| `#explore` | Map and gallery of sightings | Everyone (approximate pins) |
| `#obs-<id>` | One sighting | Everyone |
| `#compare` | Two districts side by side | Everyone |
| `#species` | Species library | Everyone |
| `#sp-<key>` | One species | Everyone |
| `#stories` | Stories and field notes | Everyone |
| `#story-<id>` | One story | Everyone |
| `#about` | About Fungal Roots | Everyone |
| `#signin` | Sign in | Signed out |
| `#password` | Set or change password | Signed in. Forced after a temporary password |
| `#record` | Record a find (photos, place, details) | Contributor and up |
| `#ai-<id>` | AI suggestion for a new record | Owner of the record |
| `#mine` | My finds | Contributor and up |
| `#profile` | Profile and privacy | Contributor and up |
| `#review` | Review queue | Reviewer, admin |
| `#rv-<id>` | Review one record (exact location visible) | Reviewer, admin |
| `#dashboard` | Research dashboard | Reviewer, admin |
| `#reports` | Report builder and exports | Reviewer, admin |
| `#cms` | Stories editor | Reviewer, admin |
| `#users` | Users and logins | Admin |

## API

All under `/api`. Signed-in requests use a cookie on the web and a bearer token in the app.

| Method and path | Purpose | Who |
|---|---|---|
| `GET /health` | Service and database check | Public |
| `POST /auth/login` | Sign in with email and password | Public |
| `POST /auth/logout` | Sign out this device | Signed in |
| `GET /me` | Current user | Anyone |
| `POST /auth/change-password` | Change password, signs out other devices | Signed in |
| `GET /admin/users` | List logins | Admin |
| `POST /admin/users` | Create a login, returns a one-time temporary password | Admin |
| `PATCH /admin/users/:id` | Change name, role, or turn a login on or off | Admin |
| `POST /admin/users/:id/reset-password` | New temporary password, signs the user out | Admin |

Next: `/observations`, `/photos/upload-url`, `/review/*`, `/projects`, `/identify`.

## Rules the server enforces

- Roles: contributor, reviewer, admin. Admin includes every reviewer permission.
- A user with a temporary password can do nothing except change it.
- There is always at least one active admin.
- Eight wrong passwords lock the login for 15 minutes.
- Turning a login off or resetting its password ends all its sessions.
