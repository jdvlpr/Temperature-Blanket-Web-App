import type { PlaywrightTestConfig } from '@playwright/test';

// Runs the end-to-end tests against the Cloudflare build under `vite preview`, which
// serves it in Cloudflare's own runtime as production does: static files and _redirects
// are answered before the Worker runs, with local D1 and R2. Bindings, compatibility
// settings and dev-only vars come from cloudflare.config.ts.
const config: PlaywrightTestConfig = {
  webServer: {
    // Fake Google credentials turn the Google UI on; the tests never reach Google.
    // Turnstile's always-pass test site key pairs with the test secret in
    // cloudflare.config.ts. Many sign-ins come from one IP, so its hourly code limit is raised.
    // Gallery publishing is forced off (whatever .dev.vars says), so the tests
    // never publish to the gallery that .env points at, which may be the live one.
    command:
      'pnpm build && pnpm db:migrate:local && pnpm preview --port 8788 --strictPort',
    env: {
      PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      GOOGLE_CLIENT_ID: 'fake-client.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'fake-secret',
      GALLERY_PUBLISH_ENABLED: 'false',
      ACCOUNTS_CODE_LIMIT_PER_IP: '1000',
      // Plain http, whatever .env says
      PRIVATE_TAILSCALE_CRT_PATH: '',
      PRIVATE_TAILSCALE_KEY_PATH: '',
    },
    url: 'http://localhost:8788',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
  testDir: 'tests',
  testMatch: ['end-to-end/test-*.spec.ts', 'cloudflare/*.spec.ts'],
  use: {
    headless: true,
    baseURL: 'http://localhost:8788',
  },
};

export default config;
