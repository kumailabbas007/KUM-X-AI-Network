# KUM-X AI — Platform foundation

This platform lives under `/platform`; the existing seven-agent dashboard remains untouched.

## Implemented in this branch
- Responsive hybrid workspace shell: Chat, Artifacts, Creative Studio, Projects and Settings.
- Editable local artifact drafts with copy/export.
- PWA manifest, icon and offline app-shell service worker.
- Cloudflare Worker API scaffold with Firebase ID-token verification, Workers AI model selection, CORS allowlist and per-user rate-limit hook.
- D1 schema and owner-scoped conversation/message persistence endpoints.
- Health endpoint reports whether auth, AI, rate limiting and D1 bindings exist.

## Still requires account-side provisioning and end-to-end verification
- Firebase web app configuration and sign-in UI.
- Cloudflare Worker deployment, D1 database/binding, rate-limit binding and Firebase project variable.
- Verified AI chat from an authenticated browser session.
- File upload, parsing, retrieval and long-term memory.
- Provider adapters for image, realistic video, motion graphics and voice.
- Sandboxed coding execution, browser/computer-use tools, and full project/agent runtime.
- Native Android package and release testing.

## Security and budget
- No provider API key belongs in browser code, local storage, GitHub or Notion.
- D1 records are scoped by verified Firebase UID on every read/write.
- The API refuses private workspace access until Firebase authentication and D1 are configured; chat additionally requires Workers AI and rate limiting.
- Use free tiers/open models first. Paid APIs, credits, subscriptions or spending require Kumail's explicit approval.
- No merge, deployment, public release, or auto-publishing is performed without explicit approval.

## D1 setup (operator provisioning required)
Create a D1 database, bind it to the Worker as `DB`, then apply `schema.sql`. Configure `FIREBASE_PROJECT_ID` and a Workers Rate Limiting binding called `CHAT_LIMITER`. Only then can the protected endpoints become available.
