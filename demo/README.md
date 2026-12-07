# QEIT browser demo

QEIT running entirely in a web page, for demonstrations: the real screens from `../src` and the
real server code from `qeit-backend` (routes, access rules, scoring, migrations), on PostgreSQL
compiled to WebAssembly (PGlite). Nothing is sent anywhere; each viewer's data stays in their
own browser.

It starts with an invented sample market: a team, a signed-off full assessment and an interim
update under way. The bar at the top signs in as any of the team and can start over.

Not in the demo: exports, the offline workbook, file downloads and the AI reading, which run on
the server in an installed QEIT.

## Build

With `qeit-backend` checked out beside this repository, and Chromium for the snapshot step:

```bash
cd demo
pnpm install --ignore-workspace
CHROMIUM_PATH=/usr/bin/google-chrome pnpm build
```

`pnpm build` bundles the page, adds PGlite's engine files, then opens the page once in Chromium
to enter the sample market and saves the database as `dist/assets/qeit-sample.txt`, so visitors
start in a few seconds. Publish everything in `dist/`.
