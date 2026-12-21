# Reusable Chatbot Integration Playbook

A project-agnostic guide for integrating a pre-built or client-provided JavaScript chatbot widget into an existing full-stack web application (such as Next.js, React, or similar SSR/SPA stacks) with database persistence and an admin dashboard.

---

## 1. Integration Overview

When integrating an external chatbot pack into an existing application, prefer a **single-deployment architecture** unless there is a strict scaling or isolation reason to run a separate service:

```mermaid
flowchart LR
  U["Public Website Visitor"] --> W["Static Widget Script\n(/public/widget.js + Shadow DOM)"]
  W -->|"GET Live Site Data (Optional)"| S["Existing Public APIs"]
  W -->|"POST Lead & Transcript Events"| L["Public Lead Ingestion API\n(Validated + Rate Limited)"]
  L --> DB[("Existing Application Database")]
  A["Admin Dashboard\n(Existing Auth Guard)"] -->|"GET / PATCH / DELETE"| ADM["Protected Admin APIs"]
  ADM --> DB
```

- **Frontend Widget:** Served as a static asset from the app's public directory and loaded conditionally on public routes only.
- **Backend APIs:** Built inside the existing application's API layer, reusing its database connection, validation library, error-handling helpers, and admin authentication.
- **Database Persistence:** Stored in a dedicated collection/table keyed by a client session identifier.
- **Admin Dashboard:** Integrated into the existing admin panel using the project's native UI components and API client.

---

## 2. Initial Inspection Checklist

**Never modify the chatbot or write integration code before inspecting the pack.** Understanding the original behavior prevents subtle payload mismatches and broken flows.

Inspect and document:
- [ ] **Compiled widget file** (e.g. `widget.js`) and **readable source file** (e.g. `src/widget.src.js`), plus any build script.
- [ ] **Configuration mechanism:** Script `data-*` attributes, global config object, or query parameters.
- [ ] **All network requests:** Every `fetch()` and `navigator.sendBeacon()` call (URL, HTTP method, headers, `keepalive`, and exact JSON body).
- [ ] **Expected response shapes:** Does the widget check `response.ok` only, or parse specific JSON fields (e.g., `{ ok: true }`, `{ data: { items } }`, `{ reply }`)?
- [ ] **Visitor & session management:** How visitor identity (`localStorage`) and session IDs (`sessionStorage`) are generated and persisted.
- [ ] **Event types:** All event names (e.g. session start, callback, visit, enquiry, chat log) and when each fires.
- [ ] **Transcript format:** Array structure, field names (`from`, `text`, `typed`, `at`), and client-side slicing limits.
- [ ] **Optional AI / external hooks:** Whether AI or third-party webhooks (e.g. Google Sheets, CRM) are optional and how they are disabled for initial launch.
- [ ] **Runtime dependencies & CSS isolation:** Whether it uses Shadow DOM, external fonts, or global window APIs.

---

## 3. Recommended Integration Phases

Always execute in small, verifiable phases and wait for review between phases.

### Phase 1: Analysis and Backend Foundation
- Inspect existing app architecture (DB connector, auth middleware, response helpers, validation library, UI kit).
- Define TypeScript types/interfaces for leads, events, transcripts, and paginated responses.
- Create the database model/schema with appropriate indexes and timestamps.
- Create input validation schemas (public event payload, admin query filters, admin updates, ID format).

### Phase 2: Backend APIs
- Create the public event ingestion endpoint (validation, honeypot check, rate limiting, session upsert, transcript merge).
- Create authenticated admin endpoints (list with search/filter/sort/pagination, single detail with transcript, update status/notes, delete).
- Verify auth guards (`401` when unauthenticated), validation errors (`400`), and rate limits (`429`).

### Phase 3: Frontend Widget Integration
- Copy the compiled widget to the public static directory.
- Load it in the shared layout using the framework's script loader (`afterInteractive` / `defer`), **excluding admin routes**.
- Configure API endpoints and disable optional AI if launching non-AI first.
- Handle client-side navigation between public and admin routes without duplicating script instances.

### Phase 4: Admin Dashboard
- Add the new menu item to the existing admin sidebar navigation.
- Build the listing page (summary stats, debounced search, filters, sorting, pagination, inline status updates).
- Build the details view (visitor metadata, request history, chronological transcript bubbles, status/notes editor, delete confirmation).

### Phase 5: QA and Deployment
- Test all public flows (gate validation, data lookups, lead events, transcript sync, mobile responsiveness).
- Test all admin workflows and security boundaries.
- Fix edge cases (navigation leaks, title/data formatting, proxy headers).
- Run type checks, linter, and production build before deploying.

---

## 4. Reusable Architecture Decisions

- **Vanilla JS Widget in React/Next.js:** Keep the widget as a static file in `public/` rather than rewriting it into React components; load it once via `next/script` with a fixed `id` and guard initialization with a `window` flag.
- **Source vs. Compiled Asset:** Keep readable source and build scripts outside `src/` so the app bundler does not process them, and only deploy the compiled file in `public/`.
- **Reuse Core Infrastructure:** Always reuse the host app's existing database connection pool, authentication middleware, logger, and `apiSuccess`/`apiError` helpers.
- **No Unnecessary Dependencies or Separate Servers:** Avoid spinning up a separate Node/Express server or installing extra packages when the existing app can serve the widget and APIs directly.

---

## 5. Important Technical Considerations

- **Session ID Strategy:** One unique `sessionId` per browser tab/session (`sessionStorage`) maps cleanly to one database document per conversation.
- **Concurrent Updates:** Multiple widget events (e.g., `callback` and `chat_log` on `visibilitychange`) can arrive simultaneously. Use atomic upserts (`$set` only non-empty fields) for visitor info and optimistic concurrency control (version/`__v` CAS retry loop) for transcript arrays—never silently ignore CAS exhaustion.
- **Duplicate Event Prevention:** Guard request arrays against network retries (`keepalive` / double-clicks) using a short time-window deduplication check (e.g., 10 seconds on matching request type and details) without blocking legitimate repeat requests.
- **Transcript Size Limits:** Deduplicate overlapping transcript snapshots, sort chronologically by validated timestamp, and cap stored messages (e.g., latest 200) to avoid unbounded document growth. Document if `messageCount` reflects the retained window rather than lifetime total.
- **Rate Limiting & Reverse Proxies:** In-memory rate limiters are simple and dependency-free for single-process deployments, but are process-local in multi-worker clusters (e.g., PM2 cluster mode). Ensure the reverse proxy (Nginx/Cloudflare) sets/sanitizes `X-Forwarded-For` or `X-Real-IP`.
- **Client-Side Navigation Lifecycle:** If a user visits a public page (mounting the widget in `document.body`) and navigates client-side to `/admin`, close and hide the widget container (`display: none`) on admin routes and restore it on public routes.
- **Data Privacy & Auth:** Never expose transcripts on public endpoints or unauthenticated admin endpoints; exclude full transcripts from admin list queries (`-transcript`) and load them only on the detail view.

---

## 6. Project Adaptation Checklist

| Area | What to Adapt |
|---|---|
| **Frontend** | Framework layout wrapper, script loader (`next/script` vs `<script>`), admin route exclusion |
| **Backend** | Controller/handler structure, existing error & response format helpers |
| **Database** | Existing ORM/ODM (Mongoose, Prisma, Drizzle), connection helper, naming & index conventions |
| **Authentication** | Existing session/JWT/cookie guard for admin routes |
| **Admin UI** | Existing design system, table/card/modal components, API client |
| **API Endpoints** | Project-specific public/admin URLs and existing data APIs (e.g., catalog/listings) |
| **Business Logic** | Lead statuses, intent levels, optional CRM/webhook forwarding |
| **Deployment** | Hosting environment, build command, process manager (PM2/Docker), reverse proxy headers |

---

## 7. Reusable AI Coding Workflow

When using an AI coding agent to integrate a chatbot into a new project:
1. **Inspect & Plan First:** Require the agent to read both the host codebase and the chatbot pack before editing anything, and produce a written plan.
2. **Approve Before Coding:** Review the plan and resolve data-mapping or auth questions before Phase 1 begins.
3. **One Phase at a Time:** Restrict each prompt to a single phase; forbid modifying unrelated files or skipping ahead.
4. **Verify Every Phase:** Require TypeScript/lint checks, security checks, and an explicit list of changed files after each phase before approving the next.

### Reusable Starter Prompt Template

```markdown
I have placed a chatbot package in `<folder-name>` inside the root of my existing project.
DO NOT modify any code yet. First:
1. Inspect the existing project's framework, database connection, auth middleware, API helpers, and admin layout.
2. Inspect all files in `<folder-name>` (widget, backend examples, configuration, build scripts).
3. Compare the chatbot's expected APIs, payloads, and responses with my existing project.
4. Create `CHATBOT-INTEGRATION-PLAN.md` detailing architecture, file-by-file changes, API contracts, database schema, security, testing, and phases.
Stop after creating the plan and wait for my approval.
```

---

## 8. Final Integration Checklist

- [ ] Compiled widget placed in `public/` and loaded only on public routes.
- [ ] Duplicate script execution prevented; public ↔ admin client-side navigation handled cleanly.
- [ ] Public event API validates inputs, checks honeypot, and enforces rate limiting.
- [ ] Session upsert preserves existing non-empty fields and handles concurrent requests safely.
- [ ] Transcript merges chronologically, deduplicates snapshots, and enforces a max message cap.
- [ ] Admin listing, detail, status/notes update, and delete endpoints are protected by admin auth.
- [ ] Admin UI matches the host project's design system and handles loading, empty, and error states.
- [ ] TypeScript, linter, and production build pass without errors.
- [ ] End-to-end test completed in staging/local before production deployment.
