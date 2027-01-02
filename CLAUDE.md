# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

This file is committed per branch on purpose: branches differ (e.g. `main` has accounts and sync; the `archive-vN` branches, older versions, don't), so keep it describing what exists on _this_ branch. Workspace-wide notes (sibling iOS app and WordPress plugin, issue tracking) live in the parent folder's CLAUDE.md.

## Overview

[temperature-blanket.com](https://temperature-blanket.com): visualize a location's historical climate data, build a color "gauge" mapping temperature/weather to yarn colors, and preview a crochet/knitting temperature blanket pattern. Projects can be saved locally, shared as a URL, exported to PDF/CSV/PNG/Google Sheets, or published to the public gallery (backed by a headless WordPress site; publishing needs an account). With accounts on, projects, palettes and preferences also sync to the server.

Svelte 5 (runes) + SvelteKit 3 (config lives in `sveltekit({...})` in `vite.config.ts`; there is no `svelte.config.js`; imports use `#lib/...` with file extensions), Skeleton UI 5, Tailwind 4, TypeScript, deployed with `@sveltejs/adapter-cloudflare` as the Cloudflare Worker `temperature-blanket` (temperature-blanket.com, built from `main`; see Hosting below); the archive-vN branches (older versions) stay on Cloudflare Pages. Package manager is **pnpm**.

## Setup

Copy `.env.example` to `.env`. Location search needs a free GeoNames username (`SECRET_GEONAMES_USERNAME`); weather data needs a free Meteostat/RapidAPI key (`SECRET_METEOSTAT_API_KEY`). Everything else is optional for local dev — POST requests to the WordPress backend are rejected locally without the auth key, which is expected. Signed-out email sign-in also needs `PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` (Cloudflare's always-pass test site key), which pairs with the test secret in `cloudflare.config.ts`.

## Commands

```bash
pnpm dev                 # dev server (vite), accounts on; sign-in codes at /api/dev/outbox?to=<email>
pnpm build               # production build (the local Worker, into .cloudflare/output; WORKERS_CI=1 builds production's) + Pagefind index

pnpm test:unit           # vitest run src — colocated *.test.ts
pnpm test:integration    # boots a dev server, runs vitest against tests/integration (yarn colorway API)
pnpm test:e2e            # playwright, tests/end-to-end, against build+preview over HTTPS on localhost:4173
pnpm test:e2e:cloudflare # builds with accounts on, migrates local D1, runs tests/end-to-end + tests/cloudflare under `vite preview` (:8788)
pnpm db:migrate:local    # apply migrations/ to the local D1 database
```

`scripts/export-project-palettes.ts --wp <gallery URL> --out <file.json> [--verify]` exports gallery projects' palettes (read-only GraphQL) for the plugin's one-time `wp tempblanket import-palettes`; see its header.

Single unit test file: `pnpm vitest run src/lib/utils/color-utils.test.ts`. Single e2e spec: `pnpm playwright test tests/end-to-end/test-contact.spec.ts`. Playwright's webServer runs `build && preview` itself.

## Architecture

- **`src/lib/state/*.svelte.ts`** — global reactive state (runes), one per concern: `project-state`, `location-state`, `weather-state`, `gauges-state`, `page-state`, `preview-state`. `state/gauges/` holds per-gauge-type state (temperature, rain, snow, daytime, moon-phase). Gauges — weather variable → yarn color ranges — are the core domain concept.
- **`src/lib/storage/`** — client persistence: projects and palettes in IndexedDB (`idb-keyval`), preferences in Local Storage, `migration-manager.ts` migrates old stored shapes. Update the Local Storage/IndexedDB tables in `README.md` when adding or changing a stored key.
- **`src/lib/features/`** — self-contained features: `pdf/` (built from composable `sections/`), `google-sheets/`, `image-palette/`, `palette-image/`, `charts/`, `diagnostics/`, etc.
- **`src/routes/api/`** — server routes. `location/*` and `weather/v1/meteostat/*` proxy GeoNames/Meteostat to hide keys; `project/+server.ts` used to take anonymous gallery submissions and now answers 410 `SIGN_IN_TO_PUBLISH` (publishing needs an account); Turnstile (`src/lib/server/turnstile.ts`, fails closed; widget `src/lib/components/Turnstile.svelte`) still guards signed-out sign-in codes and the website's forms; `yarn-colorways/{v1,v3}/*` is a public, versioned yarn colorway API (documented at `/api/yarn-colorways`). `app/yarns-v2` is the iPhone app's yarn catalog (`#lib/server/app-yarns.ts`, the shape the app bundles; `app/yarns-v1` is for versions through 1.0.6, whose names keep the shade numbers): only with the app's key (`x-app-key`, the `APP_YARNS_KEY` secret; 404 otherwise), no CORS, ETag/304, a per-IP limit on downloads (not 304s); a new shape gets a new route. `forms` takes yarn requests, colorway corrections (`/yarn-search-request` and, for a correction, `modals/CorrectionDialog.svelte` from a colorway's ⋮ menu, both `YarnRequestForm.svelte`; and the app with its key) and weather data feedback: saved in D1 (`formMessage`), then emailed to the owner with Cloudflare Email Sending (`FORM_EMAIL`; the dev outbox locally), and retried with the next message if that fails. Never turn on Cloudflare Email Routing: it would take over the domain's incoming mail.
- Routes map roughly 1:1 to top-level nav (`weather`, `yarn`, `yarn-colorway-finder`, `gallery/[id]`, `globe`, `whats-new` (What's New: `releases.ts` lists each major version's release post at `whats-new/<slug>`, the page lists `changelog.ts` by month, each post one of its changes (its x.0.0, built from `releases.ts`, linking to the post); every note has a `tag` (Release Post / Feature / Yarn / Bug Fix, `#lib/constants/changelog-tags.ts`), shown as a chip, and pill links show one kind (`?show=fixes`, read only in the browser since the page is prerendered); there is no blog), `my-projects`, `account`, docs pages). `preferences` is in the sidebar's small links and the top bar's account button (`account/AccountButton.svelte`: Account, a Popover, signed in; a Sign In link signed out). The button shows its name beside its icon when the top bar has room past the page's own items (`AppShell` measures that and passes `showLabel`). The sidebar (`AppNavigation.svelte`: Create · My Library, then Explore · Gallery …) has Create as a Project/Palette menu; My Library (`my-projects` / `my-palettes`) and Gallery (`gallery` / `gallery/palettes`) are single links going back to the side open last (`librarySection` / `gallerySection`). `src/routes/.dev-tools/` is dev-only (redirected away in production by `hooks.server.ts`).
- **Hosting**: temperature-blanket.com is the Cloudflare **Worker** `temperature-blanket`, configured by `cloudflare.config.ts`'s `production` (Workers Builds from `main`: `pnpm build`, then `npx cf deploy --prebuilt`; its header says where build variables, vars and secrets live; D1 `tb-accounts-us`, R2 `tb-projects-us`, both in eastern North America; the first ones, in Europe, were copied to them on 2026-11-13). The Pages project keeps serving the archive-vN branches. Version 7 was a beta at next.temperature-blanket.com first; that address now only redirects (a Cloudflare redirect rule), and the beta's code is gone (in git history before 2026-12-03).
- Workers routing: a request matching `_redirects` or a file in the build (static files, prerendered pages) is answered without the Worker, so `hooks.server.ts` never sees it; everything else runs the Worker. Never put a file at a path the Worker should answer (`tests/cloudflare/test-routes.spec.ts` checks `/api`). There's no `routes.exclude` (Pages-only).

### Feature notes

Each of these has its own `CLAUDE.md`, loaded when you read files in that folder. **Before changing one of these features from another folder (a modal, a route, `utils/`), read its file first**; update it, not this file, when the feature changes.

- `src/lib/state/`: weather days, Check for Updates, Update Past Days, kept days
- `src/lib/components/weather-grid/`: every weather table, its filters and View, Edit Weather Data, CSV import
- `src/lib/storage/`: auto-save of projects and palettes, signing out
- `src/lib/docs/`: Guides & Help, its search, card pictures, screenshots and clips, What's New's shared frame, `_redirects` for moved pages
- `src/lib/server/auth/`: sign-in (Google, Apple, emailed codes locally), iPhone app sessions, account deletion
- `src/lib/accounts/`: the sharing model (Link, Gallery Page, Your Gallery, Ravelry), share rows, the Project and Palette menus, Open, the App Store banner, page and note
- `src/lib/server/ravelry/`: connecting, posting, updating and photos
- `src/lib/server/gallery/`: publishing, updating in place, Trash, stars, reports, blocks, terms
- `src/lib/sync/`: the sync engine and its conflict rules
- `src/lib/stash/`: My Stash, amounts and skein sizes, Yarn Needed, matching to the catalog
- `src/lib/components/`: page widths, toolbars, `AppShell`, the View menu (`ListOptions`), menus' portals

Rules that hold everywhere:

- A saved project or gallery page opens with its saved days and never searches by itself; updating days never regenerates Auto ranges.
- Sync never loses data: a conflict makes a copy, and an edit beats a deletion. My Stash entries are never rewritten when the catalog changes.
- Production emails only what the forms send, and only to the site's owner (never a user). Ravelry is never a sign-in method, and its tokens never reach a browser.
- Publishing needs an account and never falls back to an anonymous submission. A report never hides a page by itself, and a block never says who.

### Accounts and sync

Accounts and sync are always built in and on (no flags since 2026-12-03); they need the `DB`/`PROJECTS` bindings and auth settings below:

- Server-side, `GALLERY_PUBLISH_ENABLED` (a kill switch; off locally so dev never publishes to the live gallery), `ACCOUNTS_SIGNUP_LIMIT` and `BETTER_AUTH_SECRET` are Cloudflare bindings/vars. So is `TURNSTILE_SECRET_KEY` (its site key, `PUBLIC_TURNSTILE_SITE_KEY`, is set at build time). `cloudflare.config.ts` holds both the **local** Worker (the default, with its own name) and **production** (only with `WORKERS_CI=1`, as Workers Builds sets); a new secret must be declared there, and set on the Worker before the deploy, which fails without it. Locally, optional settings come from `.dev.vars`, only for the names `optionalLocalSettings()` lists. Remote migrations: `cf d1 migrations apply <production database id>` (remote unless `--local`).
- `src/lib/server/cloudflare.ts`: `getPlatform()` returns the bindings (`env`), `ctx.waitUntil` and `caches` from `cloudflare:workers` — adapter-cloudflare (8 and later) doesn't set `event.platform`, so server code calls this instead (undefined while building/prerendering).
- `src/lib/server/platform.ts`: `requireStorage()` returns 503 when the `DB` (D1) / `PROJECTS` (R2) bindings are missing; `/api/dev/*` routes exist only when `ENABLE_DEV_ROUTES=true` and otherwise 404.

Pieces:

- **Database** — D1 schema in `migrations/NNNN_*.sql`; add a new numbered file, never edit an applied one. Remote migrations are run by the owner, not by agents.

Server unit tests that need a database use `src/lib/server/test-d1.ts`, an in-memory D1 stand-in on `node:sqlite` with the migrations applied.

## Icons and fields

- Icons are sized by CSS tokens in `src/css/main.css`: `--icon-size` (1.25rem) for every icon, `--icon-size-sm` (1rem) via the `icon-sm` class for dropdown/row chevrons, external-link and other icons inline with text. Never use Lucide's `size` prop (CSS overrides it); use `icon-sm`, or a `size-*` class only for deliberately large icons (empty states, spinners). Icons in `btn-sm` are small automatically; Buttons, icon buttons and fields share one height, twice their text size plus `--spacing(1.5)` (40px at normal settings; `src/css/main.css`); `btn-icon` is that size as a circle, with an invisible tap area of at least 44px (its `::after`).
- A page's `<main>` takes `PAGE` and one of `PAGE_TEXT`, `PAGE_TOOL` or `PAGE_WIDE` (`src/lib/constants/class-constants.ts`), and never sets its own `max-w-*`, `mx-auto` or side padding; the home planner is the exception.
- Inside every `<Menu>`, use `buttons/MenuPortal.svelte`, never Skeleton's `<Portal>`; a popover's portal goes inside `{#if open}`. A list's sort, layout and filters are one View menu, `buttons/ListOptions.svelte`.
- Joined fields use `FIELD_GROUP`; an icon at the start of a select uses `FIELD_ICON` with `pl-11` on the select (`src/lib/constants/class-constants.ts`). Don't add `text-*` to `.input` (it changes its height); use Skeleton's `field-*` sizes.

## Testing conventions

- Dates: a weather day is the instant of midnight UTC on its date, so build days with `Date.UTC`/`stringToDate`, read them with `getUTC*` and format them with `timeZone: 'UTC'`; "today" is the user's day (`localToday()`); real moments (saved, published) show in local time. `pnpm test:unit:tz` runs the unit tests at UTC−11 and UTC+14, where any mix fails; run it after date changes. A test that fakes the clock picks local noon (`new Date(2024, 0, 1, 12)`), not a `Z` time.
- Under `tests/cloudflare/`, give pages a test IP with `useTestIp()` (helpers.ts), never `setExtraHTTPHeaders`: Cloudflare refuses a `CF-Connecting-IP` header sent to its own sites, such as Turnstile's.
- `tests/end-to-end/test-*.spec.ts` run against the preview build; `tests/cloudflare/` covers accounts, sync and gallery routes and only runs under `pnpm test:e2e:cloudflare`.
- Optional HTTPS dev via a Tailscale cert/key (`PRIVATE_TAILSCALE_CRT_PATH`/`PRIVATE_TAILSCALE_KEY_PATH` in `.env`) for testing on other tailnet devices.
