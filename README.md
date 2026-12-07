# QEIT frontend

The screens of QEIT, the Quality Evaluation and Improvement Tool for instant and inclusive
payment systems: sign-in and invitations, assessments, criterion entry with evidence, batch
review, sign-off, results with the rating profile and composite, the corrective action plan,
exports, the offline workbook, people, settings and the audit trail. English, French and
Portuguese.

Next.js 16 (App Router), React 19, Tailwind 4, next-intl. The API is
[qeit-backend](https://github.com/jupitaco/qeit-backend); in production Caddy serves both under
one address and sends `/api` to the backend.

## Run it locally

Start the backend first (see its README), then:

```bash
pnpm install
pnpm dev            # http://localhost:3000, forwarding /api to http://localhost:4000
```

Set `QEIT_API_ORIGIN` if the API runs elsewhere.

## Check it

```bash
pnpm typecheck
pnpm build
CHROMIUM_PATH=/usr/bin/google-chrome pnpm test:e2e   # a full cycle through the screens, with WCAG 2 AA checks
```

The end-to-end test needs the backend's demonstration team (`QEIT_DEMO=1` when seeding).

## Deploy

The image is built by the backend's `deploy/docker-compose.yml` from a checkout of this repository
beside `qeit-backend`. See the backend's `docs/admin-guide.md`.

## Licence

Apache 2.0.
