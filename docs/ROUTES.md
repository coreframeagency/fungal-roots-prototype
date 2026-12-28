# Routes

The website and the Android and iOS apps share every screen below. Screens are hash URLs: `/#explore` opens the map in the browser and in the app.

## Screens

| Route | Screen | Who |
|---|---|---|
| `#home` | Home | Everyone |
| `#explore` | Map, gallery and filters of sightings | Everyone (approximate pins) |
| `#compare` | Two districts side by side | Everyone |
| `#obs-<code>` | One sighting. The recorder sees reviewer questions and can reply or add photos | Everyone |
| `#species` | Species library | Everyone |
| `#sp-<key>` | One genus: features, months, distribution | Everyone |
| `#stories` | Stories and field notes | Everyone |
| `#story-<id>` | One story | Everyone (drafts: reviewers and admins) |
| `#about` | About Fungal Roots (editable in the blog editor) | Everyone |
| `#page-privacy`, `#page-terms`, `#page-delete-account` | Site pages (editable) | Everyone |
| `#signin` | Sign in, forgot password, request an account (when on) | Signed out |
| `#join-<token>` | Create a login from an invite link | Anyone with the link |
| `#password` | Set or change password. Forced after a temporary password | Signed in |
| `#record` | Record a find: photos, place, details | Contributor and up |
| `#ai-<code>` | AI suggestion for a new record (only when AI is switched on) | Recorder |
| `#sent-<code>` | Find sent, or saved on the phone when offline | Recorder |
| `#mine` | My finds, drafts, offline queue, saved sightings | Contributor and up |
| `#profile` | Profile, privacy choices, data download, signed-in devices, delete account | Contributor and up |
| `#review` | Review queue with bulk decisions | Reviewer, admin |
| `#rv-<code>` | Review one record: verify, ask for photos, ask a question, duplicate, not a fungus | Reviewer, admin |
| `#dashboard` | Research dashboard | Reviewer, admin |
| `#reports` | Report builder: CSV, Darwin Core (GBIF), GeoJSON, printable report | Reviewer, admin |
| `#cms` | Blog editor: stories and site pages | Staff with the Blog permission |
| `#projects` | Projects and forays | Everyone (drafts: staff with the Projects permission) |
| `#project-<id>` | One project: finds, map, record for it | Everyone |
| `#cmse-<id>` | Edit one story or page | Reviewer, admin |
| `#users` | Logins (with role, districts, trusted, two-step), requests and password help, activity, invites and CSV import, species, removed finds, roles and permissions, email reports, settings, system | Admin |

Plain pages rendered by the server for app stores and search engines: `/privacy`, `/terms`, `/delete-account`, `/about-fungal-roots`.

## API

Everything is under `/api`. The website signs in with a cookie; the apps send a bearer token.

### Public

| Method and path | Purpose |
|---|---|
| `GET /health` | Service check; queries the database only until it first answers after a start |
| `GET /config` | Map sources, sign-up switch, banner, contact email |
| `GET /observations` | All sightings (rounded points for the public) |
| `GET /observations/:code` | One sighting; history for the recorder and staff |
| `GET /observations/:code/photos/:n` | A photo (metadata removed) |
| `GET /taxa` | Genus list with names in Sinhala and Tamil |
| `GET /stories` | Published stories (`?all=1` for staff includes drafts) |
| `GET /content/:id` | One story or site page |
| `GET /media/:id` | An image uploaded in the blog editor |
| `GET /users/:id/avatar` | Profile picture |
| `POST /auth/login` | Sign in |
| `POST /auth/signup` | Request an account (only when sign-up is on) |
| `POST /auth/password-help` | Forgot password: a request admins see |
| `GET /invites/:token`, `POST /invites/:token/accept` | Check and use an invite link |
| `GET /ai/status` | Whether AI suggestions are switched on |

### Signed in

| Method and path | Purpose |
|---|---|
| `GET /me` | Current user |
| `POST /auth/logout` | Sign out this device |
| `POST /auth/change-password` | Change password; signs out other devices |
| `PUT /me/avatar`, `DELETE /me/avatar` | Profile picture |
| `GET /me/sessions`, `DELETE /me/sessions/:id` | Signed-in devices |
| `GET /me/prefs`, `PUT /me/prefs` | Privacy choices: hide exact by default, show name, contact |
| `GET /me/export` | Download everything you submitted (JSON) |
| `POST /me/delete` | Delete your account (password needed) |
| `GET /me/observations` | Your records |
| `POST /observations` | Record a find (safe to retry with `clientId`) |
| `POST /observations/:code/photos` | Add a photo (JPEG, up to 4). After a reviewer request it returns the record to the queue |
| `POST /observations/:code/reply` | Answer a reviewer's question |
| `POST /observations/:code/identify` | Ask for an AI suggestion (recorder, when AI is on) |

### Two-step sign-in, projects, assignment

| Method and path | Purpose | Who |
|---|---|---|
| `POST /auth/2fa` | Finish sign-in with an authenticator or recovery code | Public (with the ticket from login) |
| `POST /me/2fa/setup`, `/me/2fa/enable`, `/me/2fa/disable` | Set up, turn on (returns 8 recovery codes), turn off | Signed in |
| `GET /projects`, `GET /projects/:id` | Projects and forays | Public |
| `PUT /admin/projects/:id`, `DELETE /admin/projects/:id` | Save or delete a project | Projects permission |
| `POST /observations/:code/project` | Put a record in a project | Review permission |
| `POST /observations/:code/assign` | Assign to a reviewer, to me, or back to the shared queue | Review permission |
| `GET /reviewers` | People who can review | Review permission |
| `GET/PUT/DELETE /admin/roles/:key` | Custom staff roles and their permissions | Admin |
| `PATCH /admin/users/:id/staff` | Staff role, review districts, trusted contributor | Admin |
| `GET /admin/staff` | Staff with districts and open assignments | Admin |
| `POST /admin/users/:id/reset-2fa` | Clear someone's two-step sign-in | Admin |
| `GET/POST /admin/schedules`, `PATCH/DELETE /admin/schedules/:id`, `POST /admin/schedules/:id/run` | Scheduled email reports, preview, send now | Admin |

### Reviewers and admins

| Method and path | Purpose |
|---|---|
| `PATCH /observations/:code/review` | One decision: verified, evidence, needs_info, rejected, duplicate, review |
| `POST /observations/bulk-review` | Same decision for up to 50 records |
| `DELETE /observations/:code` | Remove a record (restorable) |
| `POST /reports/plan` | AI sets up a report from a sentence (when AI is on) |
| `POST /identify` | AI suggestion for a photo |
| `GET /admin/pages` | Site pages list |
| `PUT /admin/content/:id`, `DELETE /admin/content/:id` | Save or delete a story; save a site page |
| `POST /admin/media` | Upload an image for a story |

### Admins

| Method and path | Purpose |
|---|---|
| `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/:id` | Logins |
| `POST /admin/users/:id/reset-password` | New temporary password; signs the person out |
| `POST /admin/users/:id/sign-out` | Sign out everywhere |
| `POST /admin/users/:id/approve`, `/reject` | Account requests |
| `POST /admin/users/import` | Create up to 200 logins from a CSV |
| `GET/POST /admin/invites`, `DELETE /admin/invites/:id` | Invite links |
| `GET /admin/help`, `POST /admin/help/:id/done` | Password help requests |
| `GET /admin/audit` | Activity log |
| `GET /admin/settings`, `PUT /admin/settings` | Sign-up, banner, contact email, AI limits |
| `GET /admin/health` | System status |
| `PUT /admin/taxa/:key`, `DELETE /admin/taxa/:key` | Species manager |
| `GET /admin/deleted`, `POST /admin/observations/:code/restore` | Removed finds |

## Rules the server enforces

- Roles: contributor, reviewer, admin. Reviewers get the permissions of their staff role (review, reports, blog, projects); admins have all of them.
- New records go to the least busy reviewer who covers their district; otherwise to the shared queue.
- With "require two-step sign-in for staff" on, staff pages refuse logins without it. An admin must turn it on for themselves first.
- A user with a temporary password can do nothing except change it.
- There is always at least one active admin.
- Eight wrong passwords lock the login for 15 minutes.
- Turning a login off or resetting its password ends all its sessions.
- Public points are rounded to about 5 km unless the recorder allowed exact and the genus is not sensitive. Staff and the recorder see the exact point.
- Verifying a record as a sensitive genus hides its location automatically.
- Photos are JPEG only; EXIF, GPS and camera data are removed before storage.
- AI suggestions never count as identifications, never mention edibility, and are capped per person per day and per site per month.
- Story and page images may only come from the site library or our own uploads.
- Privacy, terms and the account deletion page cannot be unpublished or deleted.
