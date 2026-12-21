# QEIT frontend

The screens of QEIT, the Quality Evaluation and Improvement Tool for instant and inclusive
payment systems: sign-in and invitations, assessments and interim updates, criterion entry with
evidence, the evidence library with AI readings and consents, batch review, validation and
sign-off, results with the rating profile and composite, findings, the live trace, snapshots,
manual gates and corrections, trends across cycles, root-cause hypotheses and the ecosystem
conclusion, the corrective action plan with AI drafts, the offline workbook, imports and exports,
the criteria library and report catalogue, the country report, people, institutions, API clients,
settings and the audit trail. English, French and Portuguese.

Next.js 16 (App Router), React 19, Tailwind 4, next-intl. The API is `qeit-backend`; in
production Caddy serves both under one address and sends `/api` to the backend.

## The API contract

The screens are typed against the backend's contract. `src/contracts` is a copy of
`qeit-backend/packages/contracts/src`, made by:

```bash
pnpm sync:contracts            # expects qeit-backend beside this folder, or set QEIT_BACKEND=/path/to/qeit-backend
pnpm typecheck
```

Run it after each backend update. `pnpm lint` then checks that every API route has a caller in
the screens (`scripts/check-route-coverage.mjs`), so the web app and the API keep the same flows;
only the read API for other systems and the health probes are exempt. Only types are used in the browser; `src/contracts/paths.ts`
carries each route's method and path for the client in `src/lib/api.ts`.

## Run it locally

1. Start the backend as its `docs/SETUP_LOCAL.md` explains: it sets up this web app too, with
   the API on port 4000 (`PORT=4000` in the backend's `.env`) and `APP_ORIGIN=http://localhost:3000`.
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
pnpm lint             # unused code, and every API route used by a screen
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
