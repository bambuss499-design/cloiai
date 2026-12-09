# CloiAI Foxxy — Vercel edition

Deploy this folder as a Vercel project (output directory `public`). This is a separate edition from the public preview. Foxxy starts on Max with 1B Cloids, every model preset unlocked, and 20,000 output tokens per hour. Cloids, tier changes, and chats are browser-local.

Set one Vercel project environment variable: `CLOIAI_CRAX_KEY` (your CraxGPT key). Never put it in Git. Deploy, then sign in as **Foxxy** / **123**. Anyone who knows those credentials can spend the shared provider quota.

Foxxy starts at 100M Cloids per 100 output tokens: the default 1B balance lasts roughly 1,000 output tokens if the rate stays unchanged. This is a browser-local Cloid balance and does not limit the actual provider key's quota.

Without Redis, the numbered welcome is counted per browser, not globally. To count the first three new sign-ins across all devices, optionally set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. `CLOIAI_OWNER_PASSWORD` and `CLOIAI_SESSION_SECRET` are also optional overrides. API routes require a signed session; the static UI source is not private.

