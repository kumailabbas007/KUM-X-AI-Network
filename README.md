# KUM-X AI Network

Mobile-first dashboard for seven independent KUM-X Dify apps.

## Architecture
- GitHub Pages: static dashboard
- Cloudflare Worker: secure proxy for Dify app APIs
- Dify: one published Chatflow/Chatbot app per specialist

## Safety
Never put Dify API keys in browser code or commit them to GitHub. Store each key as a Cloudflare Worker secret. Publishing content is disabled by policy until Kumail explicitly approves the exact content and destination.

## Setup
1. Create and publish each Dify app; copy its app API key.
2. Deploy `worker/worker.js` as a Cloudflare Worker.
3. Configure Worker secrets: `DIFY_HQ_KEY`, `DIFY_TREND_KEY`, `DIFY_SCRIPT_KEY`, `DIFY_CREATIVE_KEY`, `DIFY_VIDEO_KEY`, `DIFY_PUBLISHER_KEY`, `DIFY_GROWTH_KEY`.
4. Set Worker variable `DIFY_BASE_URL` to `https://api.dify.ai/v1` (or your Dify API base URL).
5. Set `API_BASE_URL` in `app.js` to your Worker URL, ending in `/api`.
6. Enable GitHub Pages from Settings → Pages → Deploy from branch → main → /(root).

## Current status
Starter dashboard and secure proxy scaffold. No Dify apps, API keys, Worker deployment, or social publishing integrations are assumed to exist until verified.
