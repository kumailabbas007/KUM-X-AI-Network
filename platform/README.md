# KUM-X AI — Platform foundation

This is a new platform shell added under `/platform` so the existing seven-agent KUM-X AI Network dashboard remains intact.

## Product direction
- Hybrid experience: familiar AI workspace patterns with original KUM-X identity.
- Multi-model architecture: model routing behind a server-side API; no provider keys in browser code.
- Creative studio: realistic video, motion graphics, images and voice workflows.
- Editable artifacts: local document/code/plan editor in this first UI milestone.
- Android + desktop: responsive web app; PWA packaging and install testing follow.

## Included in this first UI milestone
- Responsive workspace navigation: Chat, Artifacts, Creative Studio, Projects, Settings.
- Model selector UI (provider adapters are not connected yet).
- Chat composer with backend endpoint configuration.
- Local editable artifact drafts with copy/export.
- Creative brief preparation for realistic video, motion graphics, images and audio.
- File selection UI (secure upload/analysis API is not implemented yet).

## Not yet connected or implemented
- Live model providers and model routing.
- Authentication and server-side user sessions.
- Persistent server-side chat history and long-term memory.
- File upload, parsing and retrieval.
- Image/video/audio generation and editing APIs.
- Live artifact rendering, version history and project database.
- Browser/computer-use agent tools.

## Security and budget
- Do not place API keys in frontend code, local storage, GitHub or Notion.
- Provider credentials must be stored as server-side secrets.
- Use free tiers/open models first. Paid APIs, credits, subscriptions or spending require Kumail's explicit approval.
- Any external side effect (publishing, sending, deleting, spending, changing settings) requires explicit approval.
- Nothing is auto-published. Social publishing is outside this platform's first milestone.

## Run locally
Serve this directory with any static HTTP server, or publish the `platform/` path through a suitable Pages configuration. Open `index.html`.

## Next engineering milestone
Implement a secure Cloudflare Worker API with:
1. provider adapter interface and health endpoint;
2. first verified free/eligible model;
3. request validation, rate limiting and CORS allowlist;
4. per-user authentication before persistence;
5. chat history and memory storage;
6. file upload and retrieval as a separate protected route.

Do not claim a provider or integration is connected until an end-to-end test succeeds.
