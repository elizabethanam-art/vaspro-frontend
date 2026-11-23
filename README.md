# VasPro: Astro + Vue 3 islands, wired to the API

    cp .env.example .env   # set API_URL
    npm install && npm run dev

- `/` shows "hello" (edit src/pages/index.astro).
- Auth: /signup -> /verify -> /set-password -> /login (+ Google at /auth/google/callback, forgot password at /set-password?mode=reset).
- /onboarding and /app need a session (src/middleware.js). Local dev without signing in: DEV_BYPASS_AUTH=true.
- The browser calls /v1/... on this site; src/pages/v1/[...path].ts forwards to API_URL and keeps the session token in an HttpOnly cookie.

## Dashboard (/app)
Follows the Figma home page: icon sidebar (chevron expands it), top bar, "Get started" hero, quick-access cards.
Real data: account + tier, channel chips from the service catalogue, `/app/services` to select/remove services.
Not wired (no API yet): free-SMS usage, balance/Top Up, sender IDs, contacts, bulk SMS.
