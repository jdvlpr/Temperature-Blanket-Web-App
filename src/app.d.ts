import type {
  CacheStorage,
  D1Database,
  R2Bucket,
  SendEmail,
} from '@cloudflare/workers-types';

// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    interface Platform {
      // Cloudflare bindings. All optional (none while building or prerendering),
      // so use the helpers in $lib/server/platform.
      env?: {
        DB?: D1Database;
        PROJECTS?: R2Bucket;
        ENABLE_DEV_ROUTES?: string;
        EMAIL_SENDER?: string;
        ACCOUNTS_SIGNUP_LIMIT?: string;
        ACCOUNTS_CODE_LIMIT_PER_IP?: string;
        EMAIL_DAILY_LIMIT?: string;
        BETTER_AUTH_SECRET?: string;
        AUTH_ALLOWED_HOSTS?: string;
        AUTH_PROTOCOL?: string;
        RESEND_API_KEY?: string;
        EMAIL_FROM?: string;
        // What the forms send (/api/forms): Cloudflare Email Sending, to the owner's
        // verified address and from one on the site's domain. Locally, the dev outbox.
        FORM_EMAIL?: SendEmail;
        FORMS_TO?: string;
        FORMS_FROM?: string;
        GOOGLE_CLIENT_ID?: string;
        GOOGLE_CLIENT_SECRET?: string;
        // Linking a Ravelry account (never a way to sign in); secrets in .dev.vars / the dashboard
        RAVELRY_CLIENT_ID?: string;
        RAVELRY_CLIENT_SECRET?: string;
        // Sign in with Apple: the iPhone app's bundle ID; the website's Services ID;
        // the Team ID and Sign in with Apple key (.p8 text, a secret) that sign the
        // website's client secret and revoke sign-ins on Delete Account
        APPLE_APP_BUNDLE_ID?: string;
        APPLE_CLIENT_ID?: string;
        APPLE_TEAM_ID?: string;
        APPLE_KEY_ID?: string;
        APPLE_PRIVATE_KEY?: string;
        GALLERY_PUBLISH_ENABLED?: string;
        // Checks signed-out requests for emailed sign-in codes; without it, they're refused
        TURNSTILE_SECRET_KEY?: string;
        // The site's admins, who triage gallery reports: account emails, comma-separated; a secret
        SITE_ADMINS?: string;
        // The iPhone app's key for its yarn catalog (/api/app/yarns-v1); a secret
        APP_YARNS_KEY?: string;
      };
      ctx?: { waitUntil(promise: Promise<unknown>): void };
      caches?: CacheStorage;
    }
  }

  interface Window {
    clarity?: (action: string, ...args: unknown[]) => void;
    MS_CLARITY_ID?: string | null;
  }
}

// svelte-dnd-action's events, which it only types for `use:`
declare module 'svelte/elements' {
  interface DOMAttributes<T extends EventTarget> {
    onconsider?: EventHandler<Event, T> | undefined | null;
    onfinalize?: EventHandler<Event, T> | undefined | null;
  }
}

export {};
