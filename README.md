# QEIT frontend

The screens of QEIT, the Quality Evaluation and Improvement Tool for instant and inclusive
payment systems: sign-in and invitations, assessments and interim updates, criterion entry with
evidence, batch review, validation and sign-off, results with the rating profile and composite,
root-cause hypotheses and the ecosystem conclusion, the corrective action plan, the offline
workbook, imports and exports, people, settings and the audit trail. English, French and
Portuguese.

Next.js 16 (App Router), React 19, Tailwind 4, next-intl. The API is `qeit-backend`; in
production Caddy serves both under one address and sends `/api` to the backend.

## The API contract

The screens are typed against the backend's contract. `src/contracts` is a copy of
`qeit-backend/packages/contracts/src`, made by:

```bash
pnpm sync:contracts            # expects qeit-backend beside this folder, or set QEIT_BACKEND=/path/to/qeit-backend
pnpm typecheck
```

Run it after each backend update. Only types are used in the browser; `src/contracts/paths.ts`
carries each route's method and path for the client in `src/lib/api.ts`.

## Run it locally

1. Start the backend as its `docs/SETUP_LOCAL.md` explains, with one change: the web app uses
   port 3000, so in the backend's `.env` set `PORT=4000` and keep `APP_ORIGIN=http://localhost:3000`.
   Seed the sample users with `pnpm --filter server qeit db:seed --dev` (password: the
   `DEV_SEED_PASSWORD` in that `.env`).
2. Then, in this folder:

```bash
pnpm install
pnpm dev            # http://localhost:3000, forwarding /api to http://localhost:4000
```

Set `QEIT_API_ORIGIN` if the API runs elsewhere. Sign in as `lead@example.local` (assessment
lead), `owner@example.local`, `reviewer@example.local`, `authority@example.local` or
`admin@example.local`.

The language switch in the header changes the screens and, through the `qeit_lang` cookie, the
texts the API sends (library content, statements, messages).

## Check it

```bash
pnpm typecheck
pnpm build
CHROMIUM_PATH=/path/to/chrome pnpm test:e2e   # a full cycle on the programme rules, in three languages, with WCAG 2 AA checks
```

The end-to-end test runs against the stack above with the sample users; screenshots go to
`QEIT_SHOTS` (default `/tmp/qeit-shots`).

## Deploy

The image is built from a checkout of this repository beside `qeit-backend` (`Dockerfile`).
See the backend's `docs/IMPLEMENTATION_GUIDE.md`.

## Licence

Apache 2.0.
