import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'fs';
import fs from 'node:fs';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';

const file = fileURLToPath(new URL('package.json', import.meta.url));
const json = readFileSync(file, 'utf8');
const pkg = JSON.parse(json);

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env vars instead of just those with `VITE_`.
  const env = loadEnv(mode, process.cwd(), '');

  const certPath = env.PRIVATE_TAILSCALE_CRT_PATH;
  const keyPath = env.PRIVATE_TAILSCALE_KEY_PATH;
  const useHttps =
    certPath && keyPath && fs.existsSync(certPath) && fs.existsSync(keyPath);

  return {
    server: {
      https: useHttps
        ? {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
          }
        : undefined,
      host: true,
      hmr: useHttps
        ? {
            protocol: 'wss',
            host: env.PRIVATE_TAILSCALE_DOMAIN || 'localhost:5173',
          }
        : undefined,
    },
    preview: {
      https: useHttps
        ? {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
          }
        : undefined,
      host: true,
      port: 4173,
    },
    esbuild: {
      supported: {
        'top-level-await': true,
      },
    },
    plugins: [
      tailwindcss(),
      sveltekit({
        inspector: true,
        // Consult https://kit.svelte.dev/docs/integrations#preprocessors
        // for more information about preprocessors
        preprocess: vitePreprocess(),

        // The Worker's settings are in cloudflare.config.ts. A request matching the root
        // _redirects or a file in the build (static files, prerendered pages) is
        // answered without running the Worker; everything else, the API included, runs it.
        // Never put a file at a path the Worker should answer (tests/cloudflare/test-routes.spec.ts).
        // Local D1 and R2 stay in .wrangler/state, where Wrangler kept them; `cf --local`
        // commands need --persist-to .wrangler/state to use the same data.
        // Not under Vitest, whose own settings for Node the adapter's plugin rejects.
        adapter: process.env.VITEST
          ? undefined
          : adapter({ persistState: { path: '.wrangler/state' } }),
        prerender: { entries: ['*'] },
        version: { name: pkg.version },
        // Sign in with Apple posts its answer back as a form from Apple's site
        // (to /api/auth/callback/apple); this check runs before hooks.server.ts
        csrf: { trustedOrigins: ['https://appleid.apple.com'] },
      }),
    ],
    test: {
      alias: {
        'cloudflare:workers': fileURLToPath(
          new URL('tests/cloudflare-workers-stub.ts', import.meta.url),
        ),
      },
      include: [
        'src/**/*.{test,spec}.{js,ts}',
        'tests/integration/**/*.{test,spec}.{js,ts}',
      ],
      exclude: ['tests/end-to-end/**/*.{test,spec}.{js,ts}'],
    },
  };
});
