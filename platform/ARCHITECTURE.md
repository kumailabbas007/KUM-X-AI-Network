# KUM-X AI — Full Product Architecture
Version: 1.0 · Direction approved by Kumail: Hybrid UI + both realistic video and motion graphics.

## Product definition
KUM-X AI is a personal AI workspace, not a seven-agent-only dashboard. The hybrid interface borrows familiar workspace patterns (sidebar, chat, projects, artifacts, model selector) while retaining KUM-X branding, dark premium styling and restrained champagne-gold accents.

## Experience layers
1. **Chat & intelligence** — multi-model routing, conversation context, streaming, reasoning modes, tool calls, citations and user-controlled model selection.
2. **Projects & memory** — project workspaces, persistent chat history, user-approved memory, project instructions and searchable knowledge.
3. **Artifacts** — editable documents, code, spreadsheets, presentations, web pages, dashboards and interactive mini-apps; live preview, revisions and exports.
4. **Research & knowledge** — web research, citations, uploaded files, extraction, chunking, embeddings and retrieval-augmented generation.
5. **Creative studio** — AI images and image editing; realistic text/image-to-video; code-driven motion graphics and animated explainers; voice, transcription, captions and audio.
6. **Agent & tool runtime** — specialist agents, tool integrations, browser/computer-use workflows, sandboxed code execution and approval gates.
7. **Identity & governance** — authentication, per-user isolation, privacy controls, quotas, audit events, explicit confirmation for external side effects.

## Target stack (free-first)
- **Web/PWA:** responsive TypeScript/React application after the vanilla HTML/CSS/JS foundation; installable on Android.
- **API:** Cloudflare Workers; all provider credentials server-side.
- **Inference:** Cloudflare Workers AI as the first free-eligible text provider; adapter interface for Anthropic, OpenAI, Google and other providers only when explicitly configured and approved.
- **Data:** Cloudflare D1 for users/projects/chat metadata; R2 for files and generated assets; Vectorize or D1-backed retrieval depending on free limits and suitability.
- **Rate limits / jobs:** Cloudflare Rate Limiting and Queues/Workflows only where available within the free budget.
- **Auth:** Firebase Authentication ID tokens (project must be created/configured and verified) or another free auth provider selected after availability check.
- **Code execution:** isolated sandbox service; never execute arbitrary user code in the Worker request process.
- **Creative engines:** provider adapters for image, realistic video, motion graphics and voice. Realistic video is a separate model/provider capability from code-based motion graphics.
- **Source control/deploy:** GitHub branch and Cloudflare Pages/Workers deployment after configuration is verified.

## Multi-model routing
The UI expresses intent (auto, fast, reasoning, coding, vision, creative). The server maps that intent to only configured providers/models. Provider registry includes capability, context size, availability, free/paid classification, quota state and fallback eligibility. Never silently fall back to a paid model. A provider is marked connected only after a successful health and inference test.

## Security and approvals
- Never expose API keys in frontend code, browser storage, repository files or chat.
- Verify user identity on every private API request.
- Apply per-user rate limits and request-size limits before inference.
- Keep user files and project data isolated by authenticated user ID.
- Do not publish, send, schedule, delete, purchase, spend credits or change account settings without Kumail's explicit approval.
- Social integrations are not presumed connected.
- Log operational metadata, not raw private prompts by default.
- No paid API, paid plan, credit purchase or subscription without explicit approval.

## Delivery phases
### Phase 1 — UI foundation (committed on development branch)
Hybrid workspace shell; chat composer; navigation; artifact editor; creative studio brief area; model selector; endpoint settings. The artifact editor is currently local-only and the chat is not live until backend/auth is configured.

### Phase 2 — secure core API
Firebase token verification; Workers AI binding; rate limiting; health checks; request validation; conversation history. First model target: GLM-4.7-Flash where account free eligibility is confirmed. Deploy only after auth and rate-limit bindings are configured.

### Phase 3 — persistence & files
D1 schema for users/projects/conversations/messages; R2 upload/download; file parsing; embeddings/retrieval; export and retention controls.

### Phase 4 — real artifacts
Structured artifact schema, live preview, editor operations, revision history, export to common formats and sandboxed code execution.

### Phase 5 — creative generation
Image provider integration, realistic video provider integration, motion-graphics renderer, voice/subtitle workflow. Check free-tier eligibility before every provider; never promise unlimited free video.

### Phase 6 — agent runtime & advanced tools
Agent orchestration, web research, browser/computer-use tools, connectors and approval-required actions.

### Phase 7 — Android polish & release
PWA manifest/icons/offline shell, install flow, Android testing, accessibility, performance, privacy/security review and production deployment.

## Current implementation facts
- Existing seven-agent dashboard remains in the repository root.
- New product shell is in `/platform` on branch `kumx-ai-platform-v1`.
- Platform UI and local artifact editing are committed.
- This branch is not yet deployed.
- AI provider, authentication, persistence, file processing, image/video generation and sandbox are not yet connected.
- Backend scaffold is designed to fail closed until Firebase authentication and rate limiting are configured.
