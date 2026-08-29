# Missing & Found — Community Portal (MVP)

A public, account-free community bulletin board for reporting and finding missing people, with
AI-assisted (suggestion-only) photo matching.

## Safety rule this app enforces in code

AI never determines that someone is deceased. `POST /api/admin/persons/[id]/status` rejects a
`DECEASED` status change unless a human `verifiedBy` value is supplied (see
`src/app/api/admin/persons/[id]/status/route.ts`). AI photo matching (`src/lib/face-matching.ts`)
only ever produces a similarity percentage attached to a `MatchSuggestion` in `PENDING_REVIEW`
state — confirming one moves a person to `FOUND`, never `DECEASED`, and only via explicit admin
action (`src/app/api/admin/matches/[id]/route.ts`).

## Stack

- Next.js 16 (App Router) + Tailwind CSS 4
- MongoDB (hosted on MongoDB Atlas) via Prisma. Pinned to **Prisma 6.19** — not the 7.x line used
  elsewhere in the Next.js/npm ecosystem right now — because MongoDB isn't supported on Prisma ORM
  7 yet (see the comment in `prisma/schema.prisma`). No local database service; every environment
  (dev, Docker, production) points at the same Atlas cluster via `DATABASE_URL`.
- Cloudflare R2 (S3-compatible) for photo storage, with automatic fallback to local disk
  (`public/uploads`) when R2 credentials aren't configured
- Cloudflare Turnstile for CAPTCHA
- `face-api.js` + `node-canvas` running server-side for face detection/embedding — no external AI
  API or cost
- Signed-cookie session (via `jose`) gating a single shared admin password — no user accounts

## Database: MongoDB Atlas

There is no local database container. Set up a cluster once, then every environment (your machine,
Docker, production) uses the same `DATABASE_URL`:

1. Create a free cluster at https://cloud.mongodb.com.
2. Under **Network Access**, add your IP (or `0.0.0.0/0` if this runs somewhere with a dynamic IP,
   e.g. most PaaS hosts).
3. Under **Database Access**, create a database user.
4. Get the connection string from **Connect > Drivers**, add a database name to the path (e.g.
   `.../missing_found?retryWrites=true&w=majority`), and set it as `DATABASE_URL` in `.env`.
5. Push the schema (creates collections + indexes; MongoDB has no migration history, so this
   replaces `prisma migrate`):
   ```bash
   npx prisma db push
   ```

If `prisma db push` fails with `invalid peer certificate: UnknownIssuer` on Windows, antivirus
HTTPS/SSL scanning (Avast, and similar tools) is intercepting the TLS connection with its own
certificate, which Prisma's Rust engine doesn't trust even though Windows does. Disable HTTPS
scanning (or exclude `node.exe` and `node_modules/@prisma/engines/schema-engine-windows.exe`) in
your antivirus and retry.

## Run everything in Docker

```bash
docker compose up -d --build
```

Then open http://localhost:3000. Uploaded photos (local-storage fallback) persist in the
`uploads_data` volume. The container runs `prisma db push` automatically on startup (syncing
collections/indexes to Atlas), then `next start`.

Rebuild after code changes with `docker compose up -d --build app`. Logs: `docker compose logs -f app`.

## Run on the host without Docker

```bash
npm install
npm run setup:models   # downloads face-api.js model weights into public/models (~7MB, gitignored)
npx prisma db push     # syncs collections/indexes to your Atlas cluster
npm run db:seed        # inserts clearly-labeled demo people
npm run dev
```

Then open http://localhost:3000. Admin moderation queue is at `/admin` (password from
`ADMIN_PASSWORD` in `.env`, default `admin123` — change this before deploying).

## Environment variables

See `.env.example`. Before running:

- Set `DATABASE_URL` per the MongoDB Atlas section above.
- Set a strong `ADMIN_PASSWORD` and `SESSION_SECRET`.
- Get real Turnstile keys at https://dash.cloudflare.com/?to=/:account/turnstile and set
  `TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` (test keys work
  for local dev).
- Create an R2 bucket + API token and set the `R2_*` variables — otherwise uploads are written to
  `public/uploads` on the server's local disk, which doesn't survive redeploys on most hosts.

## What's implemented

- Public homepage: search, status filter tabs, responsive card list (`src/app/page.tsx`)
- Report Missing Person / Report Found Person forms with CAPTCHA, spam/profanity checks, and rate
  limiting (`src/app/report-missing`, `src/app/report-found`)
- AI-assisted photo matching on found-person submissions, surfaced as "Possible match — please
  verify" with a similarity percentage — never as confirmed identification
- Person detail page with status history, community notes, "Add Information", and a flag/report
  button (`src/app/person/[id]`)
- Admin moderation queue: approve/reject missing & found reports, review/confirm/reject AI
  matches, moderate notes, resolve flags, and change status (including the gated Deceased
  verification flow) (`src/app/admin/dashboard`)
- All new submissions default to `PENDING` moderation and are invisible on the public site until
  approved
- Contact info and raw face descriptors are never returned by the public person API/pages

## Not implemented (documented gaps, by design for an MVP)

- Real CAPTCHA/vision-API credentials — the app ships wired for Turnstile + face-api.js but you
  supply the real keys/bucket per the section above
- Rate limiting is in-memory (per Node process) — fine for a single MVP instance, swap for a
  shared store (e.g. Redis) before running multiple instances
- No automated test suite
