// The site's Cloudflare Worker. One file, two Workers:
//
// - local (the default): `pnpm dev`, `pnpm build`, `pnpm preview` and the tests. Local
//   D1 and R2, stored under .wrangler/state (vite.config.ts's persistState).
// - production: temperature-blanket.com, only when WORKERS_CI is 1, as Cloudflare's
//   Workers Builds sets it. It runs `pnpm build`, then `npx cf deploy --prebuilt`, which
//   deploys that build (.cloudflare/output). `WORKERS_CI=1 pnpm build` builds the same
//   way locally.
//
// So a build made without asking for production can't publish to the live gallery, and
// its Worker name can't replace the site.
//
// Older versions stay on the Pages project temperature-blanket-web-app as archive-vN
// branches (archive-vN.temperature-blanket.com).
//
// Where production's settings live:
// - Build time (PUBLIC_*, SECRET_*, inlined by `pnpm build`): the Worker's
//   Settings › Build › Variables and secrets.
// - Runtime, not secret: `production` below (a deploy replaces what's in the dashboard).
// - Runtime secrets: declared below with bindings.secret(), set with
//   `cf workers secrets update <NAME> --worker temperature-blanket`. Deploys keep them,
//   and a deploy fails if one declared here isn't set.
import { bindings, defineConfig } from 'cf/config';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Pinned because the local runtime rejects today's date
const compatibilityDate = '2026-08-01';
const compatibilityFlags = ['nodejs_compat'];

// The forms' emails: the owner's inbox (verified in Cloudflare), and who they're from
const FORMS_TO = 'hello@temperature-blanket.com';
const FORMS_FROM = 'forms@temperature-blanket.com';

const production = {
  name: 'temperature-blanket',
  compatibilityDate,
  compatibilityFlags,
  domains: ['temperature-blanket.com'],
  workersDev: false,
  previewUrls: false,
  observability: { enabled: true },
  env: {
    DB: bindings.d1({
      name: 'tb-accounts-us',
      id: '8813aeb8-0d5a-45f3-969d-084a7c98dcdf',
    }),
    PROJECTS: bindings.r2({ name: 'tb-projects-us' }),
    GALLERY_PUBLISH_ENABLED: bindings.text('true'),
    // ACCOUNTS_SIGNUP_LIMIT unset: no limit. A number caps accounts (0 closes sign-ups)
    AUTH_ALLOWED_HOSTS: bindings.text('temperature-blanket.com'),
    AUTH_PROTOCOL: bindings.text('https'),
    // What the forms send (/api/forms), emailed to the owner with Cloudflare Email
    // Sending. Free to an address verified in the account; the domain needs Email
    // Sending on (never Email Routing, which takes over its incoming mail).
    FORM_EMAIL: bindings.sendEmail({
      destinationAddress: FORMS_TO,
      allowedSenderAddresses: [FORMS_FROM],
    }),
    FORMS_TO: bindings.text(FORMS_TO),
    FORMS_FROM: bindings.text(FORMS_FROM),
    // Google is the only sign-in (EMAIL_SIGN_IN unset), so no codes are emailed
    GOOGLE_CLIENT_ID: bindings.text(
      '791075822244-d58b98jg0iah5t0e0a9c6oup319r6hvg.apps.googleusercontent.com',
    ),
    GOOGLE_CLIENT_SECRET: bindings.secret(),
    RAVELRY_CLIENT_ID: bindings.text('537c8e1c8f8c09a3776f12b69a95958b'),
    RAVELRY_CLIENT_SECRET: bindings.secret(),
    BETTER_AUTH_SECRET: bindings.secret(),
    APPLE_APP_BUNDLE_ID: bindings.secret(),
    APPLE_CLIENT_ID: bindings.secret(),
    APPLE_TEAM_ID: bindings.secret(),
    APPLE_KEY_ID: bindings.secret(),
    APPLE_PRIVATE_KEY: bindings.secret(),
    // The account emails that may triage gallery reports on /gallery/reports
    SITE_ADMINS: bindings.secret(),
    // The iPhone app's key for /api/app/yarns-v1, the same as in the app
    APP_YARNS_KEY: bindings.secret(),
    // Checks the forms' Turnstile tokens (/api/forms). Its site key is
    // PUBLIC_TURNSTILE_SITE_KEY, a build variable: the forms need both
    TURNSTILE_SECRET_KEY: bindings.secret(),
  },
};

/**
 * Local settings that are off unless .dev.vars or the environment sets them. Only names
 * listed here are read, and a missing one is left out, so it gives no warning.
 *
 * From .dev.vars, they're declared as secrets, so a build never holds their values.
 * `vite preview` reads that file itself; the adapter's dev server only looks in
 * process.env, so they're copied there. Restart it after changing .dev.vars.
 *
 * The environment wins (the e2e config turns publishing off with it). It has to be
 * written into the build as plain text: for a secret, `vite preview` prefers .dev.vars.
 */
function optionalLocalSettings() {
  const names = [
    // Publishing to the gallery from accounts: off unless set, since
    // PUBLIC_WORDPRESS_BASE_URL may be the live gallery. Point .env at the Local
    // WordPress site (plugin dev/README.md) before setting it to true.
    'GALLERY_PUBLISH_ENABLED',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'RAVELRY_CLIENT_ID',
    'RAVELRY_CLIENT_SECRET',
    'APPLE_APP_BUNDLE_ID',
    'APPLE_CLIENT_ID',
    'APPLE_TEAM_ID',
    'APPLE_KEY_ID',
    'APPLE_PRIVATE_KEY',
    'SITE_ADMINS',
    // To send real email instead of using the dev outbox
    'EMAIL_SENDER',
    'EMAIL_FROM',
    'EMAIL_DAILY_LIMIT',
    'RESEND_API_KEY',
    // A number, 0 = closed: caps how many accounts there may be
    'ACCOUNTS_SIGNUP_LIMIT',
    'ACCOUNTS_CODE_LIMIT_PER_IP',
  ];
  const devVars = existsSync('.dev.vars')
    ? parseEnv(readFileSync('.dev.vars', 'utf8'))
    : {};
  const env: Record<
    string,
    ReturnType<typeof bindings.secret> | ReturnType<typeof bindings.text>
  > = {};
  for (const name of names) {
    const fromFile = devVars[name];
    const fromEnvironment = process.env[name];
    if (fromEnvironment !== undefined && fromEnvironment !== fromFile) {
      env[name] = bindings.text(fromEnvironment);
    } else if (fromFile !== undefined) {
      process.env[name] = fromFile;
      env[name] = bindings.secret();
    }
  }
  return env;
}

const local = {
  // Not the deployed Worker's name, so deploying a local build by mistake can't
  // replace the site
  name: 'temperature-blanket-local',
  compatibilityDate,
  compatibilityFlags,
  workersDev: false,
  previewUrls: false,
  env: {
    DB: bindings.d1({
      name: 'tb-accounts',
      id: '00000000-0000-4000-8000-000000000000',
    }),
    PROJECTS: bindings.r2({ name: 'tb-projects' }),
    // Enables the /api/dev/* routes and the dev email outbox. Never set in production.
    ENABLE_DEV_ROUTES: bindings.text('true'),
    EMAIL_SENDER: bindings.text('dev-outbox'),
    FORMS_TO: bindings.text(FORMS_TO),
    FORMS_FROM: bindings.text(FORMS_FROM),
    // Emailed sign-in codes, for local dev and e2e (Google can't be driven there).
    // Production leaves this unset: Google is then the only sign-in and no email is sent,
    // so it needs GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET and no EMAIL_SENDER/RESEND_*.
    EMAIL_SIGN_IN: bindings.text('true'),
    BETTER_AUTH_SECRET: bindings.text(
      'local-development-secret-do-not-use-in-production',
    ),
    // The iPhone app's key for /api/app/yarns-v1. Production's is a secret.
    APP_YARNS_KEY: bindings.text('local-development-app-key'),
    AUTH_ALLOWED_HOSTS: bindings.text(
      'localhost:5173,localhost:4173,localhost:8788,*.ts.net:5173,*.ts.net',
    ),
    AUTH_PROTOCOL: bindings.text('auto'),
    // Cloudflare's always-pass Turnstile test secret, for signed-out sign-in
    // codes. Pair it with the test site key
    // PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA in .env. Production
    // sets its real secret as a Worker secret.
    TURNSTILE_SECRET_KEY: bindings.text('1x0000000000000000000000000000000AA'),
  },
};

export default defineConfig(() => ({
  worker:
    process.env.WORKERS_CI === '1'
      ? production
      : { ...local, env: { ...local.env, ...optionalLocalSettings() } },
}));
