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
- PostgreSQL via Prisma 7 (driver adapter: `@prisma/adapter-pg`)
- Cloudflare R2 (S3-compatible) for photo storage, with automatic fallback to local disk
  (`public/uploads`) when R2 credentials aren't configured
- Cloudflare Turnstile for CAPTCHA
- `face-api.js` + `node-canvas` running server-side for face detection/embedding — no external AI
  API or cost
- Signed-cookie session (via `jose`) gating a single shared admin password — no user accounts

## Option A: run everything in Docker

`docker-compose.yml` defines two services: `db` (Postgres) and `app` (the Next.js app itself,
built from `Dockerfile`). The app container runs `prisma migrate deploy` automatically on
startup, then `next start`.

```bash
docker compose up -d --build
```

Then open http://localhost:3000. Uploaded photos (local-storage fallback) persist in the
`uploads_data` volume; Postgres data persists in `db_data`. `db`'s port 5432 is also published to
the host, so you can seed demo people from your machine (uses `DATABASE_URL` from `.env`, which
already points at `localhost:5432`):

```bash
npm run db:seed
```

Rebuild after code changes with `docker compose up -d --build app`. Logs: `docker compose logs -f app`.

## Option B: run the app on the host, Postgres in Docker

```bash
npm install
npm run setup:models      # downloads face-api.js model weights into public/models (~7MB, gitignored)
docker compose up -d db   # starts local Postgres on :5432 (skip the app container)
npx prisma migrate dev    # applies the schema
npm run db:seed           # inserts clearly-labeled demo people
npm run dev
```

Then open http://localhost:3000. Admin moderation queue is at `/admin` (password from
`ADMIN_PASSWORD` in `.env`, default `admin123` — change this before deploying).

## Environment variables

See `.env.example`. A working `.env` with local-dev defaults (Turnstile test keys, local Postgres,
local-disk photo storage) is already checked out so the app runs immediately. Before deploying:

- Set a strong `ADMIN_PASSWORD` and `SESSION_SECRET`.
- Get real Turnstile keys at https://dash.cloudflare.com/?to=/:account/turnstile and set
  `TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`.
- Create an R2 bucket + API token and set the `R2_*` variables — otherwise uploads are written to
  `public/uploads` on the server's local disk, which doesn't survive redeploys on most hosts.
- Point `DATABASE_URL` at a real Postgres instance (Cloudflare Hyperdrive, Supabase, RDS, etc).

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
