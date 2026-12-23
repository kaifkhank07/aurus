# Aurus Concierge Chatbot — Implementation Documentation

## 1. Overview

The **Aurus Concierge** chatbot (`Ask Aurus`) is a floating website assistant integrated into the existing Aurus Next.js application (`aurus-web`). It helps prospective residents explore Aurus properties, check live rent/amenities/college proximity, and submit callback or visit requests without leaving the page.

### Main Capabilities
- **Shadow DOM Isolation:** Renders inside an open Shadow DOM (`#aurus-chat`) so website styles and widget styles never conflict.
- **Pre-Chat Visitor Gate:** Captures visitor **name** and **10-digit Indian mobile number** (`^[6-9]\d{9}$`) before unlocking the chat. Remembers visitor identity in `localStorage` (`aurus_visitor`) and session ID in `sessionStorage` (`aurus_chat_sid`).
- **Multilingual Built-in Engine (`data-ai="off"`):** Answers in English, Hinglish, and Hindi using live residence data from `/api/residences?limit=100` and built-in FAQ/keyword matching.
- **Session-Based Lead & Transcript Tracking:** Stores one `ChatbotLead` document per `sessionId` in MongoDB, recording `callback`, `callback_details`, `visit`, and `chat_log` events.
- **Admin Dashboard Integration:** Allows authenticated admins to search, filter, sort, inspect full chronological transcripts, update lead status/notes, and delete leads under `/admin/chatbot-leads`.

### Technologies Used
- **Frontend Widget:** Vanilla JavaScript IIFE (`public/aurus-chat.js`) loaded via `next/script`
- **Framework:** Next.js `16.4.0` (App Router), React `19.3.0`, TypeScript
- **Database:** MongoDB with Mongoose (`^9.11.4`) via existing `connectToDatabase()`
- **Validation & Auth:** Zod (`^4.6.7`) and existing JWT HTTP-only cookie auth (`authenticateAdmin`)
- **Admin UI:** Tailwind CSS v4 + existing `AdminUI` (`Card`, `Chip`, `Btn`, `TextInput`) & `AdminIcons`

---

## 2. Complete Project File Structure

| Role | Actual Repository Path |
|---|---|
| **Public Widget Script** | [aurus-chat.js](file:///d:/MyWork/Buzzlink/aurus/public/aurus-chat.js) |
| **Layout & Script Integration** | [ClientLayoutWrapper.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/layout/ClientLayoutWrapper.tsx) & [FloatingActions.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/layout/FloatingActions.tsx) |
| **TypeScript Types** | [chatbot-lead.types.ts](file:///d:/MyWork/Buzzlink/aurus/src/types/chatbot-lead.types.ts) |
| **Mongoose Model** | [chatbot-lead.model.ts](file:///d:/MyWork/Buzzlink/aurus/src/models/chatbot-lead.model.ts) |
| **Zod Validation Schemas** | [chatbot-lead.validation.ts](file:///d:/MyWork/Buzzlink/aurus/src/validations/chatbot-lead.validation.ts) |
| **Controller (Public + Admin)** | [chatbot-lead.controller.ts](file:///d:/MyWork/Buzzlink/aurus/src/controllers/chatbot-lead.controller.ts) |
| **TeleCRM Sync Service** | [telecrm.service.ts](file:///d:/MyWork/Buzzlink/aurus/src/services/telecrm.service.ts) (`sendChatbotLeadToTeleCRM`) |
| **Public Lead API Route** | [route.ts](file:///d:/MyWork/Buzzlink/aurus/src/app/api/chatbot-leads/route.ts) |
| **Admin List API Route** | [route.ts](file:///d:/MyWork/Buzzlink/aurus/src/app/api/admin/chatbot-leads/route.ts) |
| **Admin Detail/Update/Delete Route** | [route.ts](file:///d:/MyWork/Buzzlink/aurus/src/app/api/admin/chatbot-leads/%5Bid%5D/route.ts) |
| **Existing Residence Public API** | [route.ts](file:///d:/MyWork/Buzzlink/aurus/src/app/api/residences/route.ts) → [hostel.controller.ts](file:///d:/MyWork/Buzzlink/aurus/src/controllers/hostel.controller.ts) |
| **Admin API Client Helpers** | [chatbot-leads-api.ts](file:///d:/MyWork/Buzzlink/aurus/src/lib/chatbot-leads-api.ts) (uses `adminApiClient` from [admin-api.ts](file:///d:/MyWork/Buzzlink/aurus/src/lib/admin-api.ts)) |
| **Admin Sidebar Navigation** | [admin-nav.ts](file:///d:/MyWork/Buzzlink/aurus/src/lib/admin-nav.ts) |
| **Admin Listing Page** | [page.tsx](file:///d:/MyWork/Buzzlink/aurus/src/app/admin/(panel)/chatbot-leads/page.tsx) |
| **Admin Listing Component** | [ChatbotLeadsManage.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/admin/chatbot-leads/ChatbotLeadsManage.tsx) |
| **Admin Details Page** | [page.tsx](file:///d:/MyWork/Buzzlink/aurus/src/app/admin/(panel)/chatbot-leads/%5Bid%5D/page.tsx) |
| **Admin Details Component** | [ChatbotLeadDetailView.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/admin/chatbot-leads/ChatbotLeadDetailView.tsx) |
| **Delete Confirmation Modal** | [DeleteChatbotLead.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/admin/chatbot-leads/DeleteChatbotLead.tsx) |

---

## 3. Architecture and Working Flow

```mermaid
flowchart LR
  V["Visitor (Public Page)"] -->|"Opens Ask Aurus"| W["/aurus-chat.js\n(Shadow DOM)"]
  W -->|"GET /api/residences?limit=100"| RES["Hostel Controller\n(listPublic)"]
  W -->|"POST /api/chatbot-leads\n(chat_started, callback, visit, chat_log)"| PUB["ChatbotLead Controller\n(createPublic)"]
  PUB -->|"Atomic Upsert + CAS Transcript Merge"| DB[("MongoDB\nchatbotleads")]
  PUB -.->|"High-Intent Only (callback, visit, enquiry)"| CRM["TeleCRM API\n(autoupdatelead)"]
  ADM["Admin (/admin/chatbot-leads)"] -->|"GET/PATCH/DELETE\n/api/admin/chatbot-leads*"| ADM_C["ChatbotLead Controller\n(authenticateAdmin)"]
  ADM_C --> DB
```

1. **Visitor opens website:** `RootLayout` renders `ClientLayoutWrapper`. On non-admin routes, `LayoutChatbot` loads `/aurus-chat.js` via `next/script` (`afterInteractive`).
2. **Widget initializes:** `aurus-chat.js` creates `#aurus-chat` in `document.body`, attaches a Shadow DOM, and places the "Ask Aurus" pill at bottom-right (`right: 20px, bottom: 20px`), directly below `FloatingActions` (`bottom-20 md:bottom-24`).
3. **Visitor enters details:** The pre-chat gate validates name and 10-digit Indian mobile number, saves them in `localStorage`, and posts `event: "chat_started"` to `/api/chatbot-leads`.
4. **Residence lookup & conversation:** When the visitor asks about cities, rent, amenities, or nearby colleges, the widget fetches `GET /api/residences?limit=100` once per page load and answers using live property data.
5. **Callback / Visit / Chat Log:** Submitting a callback or visit flow posts `callback`, `callback_details`, or `visit`. Closing the panel or hiding/leaving the page posts `chat_log` (`keepalive: true`) with `convo.slice(-80)`.
6. **Backend, MongoDB & TeleCRM:** `createPublic` validates via Zod, filters honeypot/rate-limited traffic, upserts the session document, appends deduplicated requests, upgrades `intent`, merges `transcript` via CAS, and dispatches high-intent events (`callback`, `callback_details`, `visit`, `enquiry`) to TeleCRM.
7. **Admin Dashboard:** Admins open `/admin/chatbot-leads`, search/filter/sort leads, open `/admin/chatbot-leads/[id]` for the full chronological transcript, update `status`/`notes`, or delete leads.

---

## 4. Widget Integration

In [ClientLayoutWrapper.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/layout/ClientLayoutWrapper.tsx), `LayoutChatbot` renders:

```tsx
<Script
  id="aurus-chat-widget"
  src="/aurus-chat.js"
  strategy="afterInteractive"
  data-leads="/api/chatbot-leads"
  data-residences="/api/residences?limit=100"
  data-ai="off"
  data-right="20"
  data-bottom="20"
/>
```

- **Configuration Attributes:**
  - `data-leads="/api/chatbot-leads"` — Backend endpoint for all lead and transcript events.
  - `data-residences="/api/residences?limit=100"` — Endpoint for live residence data.
  - `data-ai="off"` — Disables external AI calls and uses the built-in deterministic/keyword engine.
  - `data-right="20"` & `data-bottom="20"` — Anchors the "Ask Aurus" pill in the bottom-right corner below [FloatingActions.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/layout/FloatingActions.tsx) (`bottom-20 md:bottom-24`).
- **Admin Route Exclusion:** `useIsAdminRoute()` checks `pathname?.startsWith("/admin")`. Direct visits to `/admin/*` never render `<Script>`.
- **Public → Admin Navigation Cleanup:** A `useEffect` in `LayoutChatbot` watches `isAdmin`. When navigating client-side to `/admin/*`, it calls `window.AurusChat?.close?.()` and sets `#aurus-chat` `style.display = "none"`; returning to public routes restores `style.display = ""`.
- **Duplicate Initialization Prevention:** `next/script` uses a stable `id="aurus-chat-widget"` across client-side navigations, and `aurus-chat.js` checks `if (window.__aurusChat) return;`.

---

## 5. API Documentation

All endpoints return standard envelopes via `apiSuccess` / `apiError` (`{ success, message, data?, errors? }`).

### `POST /api/chatbot-leads`
- **Purpose:** Receive session start, callback, visit, enquiry, and transcript log events from the widget.
- **Auth:** Public (protected by honeypot + in-memory IP rate limit).
- **Request Body:**
  ```json
  {
    "sessionId": "m9k2abc123",
    "event": "chat_started | callback | callback_details | visit | chat_log | enquiry",
    "name": "Priya Shah",
    "number": "9876543210",
    "city": "Mumbai",
    "collegeName": "NMIMS",
    "residence": "AURUS Chapter II",
    "moveIn": "This month",
    "page": "https://www.auruslife.com/hostels",
    "transcript": [{ "from": "visitor", "text": "Rent?", "typed": true, "at": "2026-12-21T10:00:00.000Z" }],
    "website": ""
  }
  ```
- **Response (`200`):** `{ "success": true, "message": "Chatbot lead saved successfully.", "data": { "id": "<objectId>" } }`
- **Errors:** `400` (invalid JSON / Zod validation), `404` (lead deleted mid-CAS), `409` (CAS retry exhaustion), `429` (rate limit exceeded). Detailed error fields are suppressed on public responses.

### `GET /api/admin/chatbot-leads`
- **Purpose:** Paginated admin listing with search, filters, sorting, and intent summary counts.
- **Auth:** Required (`authenticateAdmin(request)` → `401` if unauthenticated/inactive).
- **Query Params:** `page` (default `1`), `limit` (1–100, default `20`), `status` (`all | new | contacted | visit_scheduled | converted | closed`), `intent` (`all | chat | callback | visit`), `search` (max 60 chars; matches `name`, `number`, `sessionId`, `city`, `collegeName`, `residence`, `lastMessage`), `sortBy` (`updatedAt | createdAt | name | status | intent`), `sortOrderDir` (`asc | desc`).
- **Response (`200`):** `{ "success": true, "data": { "items": ["...SafeChatbotLead (without transcript)..."], "pagination": { ... }, "counts": { "chat": 0, "callback": 0, "visit": 0 } } }`

### `GET /api/admin/chatbot-leads/[id]`
- **Purpose:** Fetch a single lead with full `transcript[]` and `requests[]`.
- **Auth:** Required (`authenticateAdmin`).
- **Response (`200`):** `{ "success": true, "data": { "lead": { "...SafeChatbotLead with transcript[]..." } } }` (`400` invalid ObjectId, `404` not found).

### `PATCH /api/admin/chatbot-leads/[id]`
- **Purpose:** Update `status` and/or `notes` (strict Zod validation, at least one field required).
- **Auth:** Required (`authenticateAdmin`).
- **Request Body:** `{ "status"?: "...", "notes"?: "..." }`
- **Response (`200`):** `{ "success": true, "data": { "lead": { "...updated SafeChatbotLead without transcript..." } } }`

### `DELETE /api/admin/chatbot-leads/[id]`
- **Purpose:** Permanently delete a chatbot lead by ID.
- **Auth:** Required (`authenticateAdmin`).
- **Response (`200`):** `{ "success": true, "message": "Chatbot lead deleted successfully." }`

### `GET /api/residences?limit=100` (Existing Public API)
- **Purpose:** Provides active hostels (`isActive: true`) populated with city, locality, amenities, services, occupancy, room, institute, rent frequency, and brochure.
- **Auth:** Public.
- **Response (`200`):** `{ "success": true, "data": { "items": [...], "total": ..., "page": 1, "limit": 100, "totalPages": ... } }`

---

## 6. Database Structure (`ChatbotLead` Model)

Collection: `chatbotleads` ([chatbot-lead.model.ts](file:///d:/MyWork/Buzzlink/aurus/src/models/chatbot-lead.model.ts))

| Field | Type | Purpose |
|---|---|---|
| `sessionId` | `String` (unique, indexed) | Identifies one chat session per browser tab |
| `name` | `String` (required, max 80) | Visitor's name from the pre-chat gate |
| `number` | `String` (required, indexed) | Normalized 10-digit Indian mobile (`^[6-9]\d{9}$`) |
| `city`, `collegeName`, `residence`, `moveIn` | `String` (optional) | Latest captured preferences from chat/forms |
| `page` | `String` (optional, max 300) | Page URL where the event was sent |
| `intent` | `Enum` (`chat`, `callback`, `visit`) | Strongest action requested in the session |
| `requests` | `[RequestSchema]` | History of `callback`, `callback_details`, `visit` submissions |
| `transcript` | `[MessageSchema]` | Chronological chat messages (`from`, `text`, `typed`, `at`) |
| `lastMessage` | `String` (max 300) | Latest typed visitor message (or latest visitor message) |
| `messageCount` | `Number` (default `0`) | Visitor message count within the retained 200-message window |
| `status` | `Enum` (`new`, `contacted`, `visit_scheduled`, `converted`, `closed`) | Admin workflow status |
| `notes` | `String` (max 2000) | Internal admin notes |
| `createdAt`, `updatedAt` | `Date` | Mongoose `timestamps: true` |

**Indexes:** `sessionId` (unique), `number`, `intent`, `status`, `{ updatedAt: -1 }`, `{ createdAt: -1 }`, `{ status: 1, updatedAt: -1 }`, `{ intent: 1, updatedAt: -1 }`.

---

## 7. Important Backend Logic

- **Atomic Session Upsert:** `createPublic` uses `findOneAndUpdate(..., { upsert: true, new: true })` and only includes non-empty optional fields in `$set`, preventing later events from clearing previously saved values. Concurrent initial insert `11000` errors retry with `findOneAndUpdate`.
- **Request Deduplication:** `callback`, `callback_details`, and `visit` events use an atomic `$not: { $elemMatch: ... }` filter with a 10-second window (`REQUEST_DEDUP_WINDOW_MS`) on `(type, residence, collegeName, moveIn)` to block accidental network retries while allowing legitimate repeated requests.
- **Monotonic Intent & Reopening:** `visit` upgrades `intent` to `"visit"` (when not already `"visit"`); `callback` / `callback_details` only upgrade `"chat"` → `"callback"`. Any request event reopens a `"closed"` lead to `"new"`.
- **Transcript Merge & CAS Loop:** `mergeTranscript()` deduplicates messages by `(from, typed, text, timestampMs)`, validates timestamps safely, sorts chronologically, and slices to the latest `200` messages. Updates commit via an optimistic concurrency (`__v`) CAS loop (`MAX_CAS_RETRIES = 5`), throwing `409 Conflict` if all retries fail.
- **Rate Limiting & Honeypot:** In-memory sliding window (`60` requests / `10` minutes per IP from `x-forwarded-for` / `x-real-ip`), returning `429`. Non-empty `website` field returns `200` without writing to MongoDB.
- **TeleCRM High-Intent Sync:** `sendChatbotLeadToTeleCRM()` in [telecrm.service.ts](file:///d:/MyWork/Buzzlink/aurus/src/services/telecrm.service.ts) dispatches to TeleCRM's `autoupdatelead` endpoint **only** for `callback`, `callback_details`, `visit` (when `reqUpdateResult.modifiedCount > 0`, preventing 10-second network-retry duplicates from sending duplicate `SYSTEM_NOTE`s), and `enquiry`. `chat_started` and `chat_log` do not trigger TeleCRM. Execution is non-blocking (`try/catch`), normalizes phone numbers (`91` + 10 digits), sets `source: "Website Chatbot"`, and bypasses external HTTP calls when `NODE_ENV === "development"` (logging the payload instead).

---

## 8. Admin Dashboard

- **Navigation:** `Chatbot Leads` (`/admin/chatbot-leads`) appears under **Residence Management** in [admin-nav.ts](file:///d:/MyWork/Buzzlink/aurus/src/lib/admin-nav.ts).
- **Listing (`/admin/chatbot-leads`):** Summary cards (All Chat Sessions, Callback Requests, Visit Requests), debounced search (`350ms`), intent/status filters, sort selector, paginated table (20/page), copy/call/WhatsApp links, inline status selector, and delete modal.
- **Details (`/admin/chatbot-leads/[id]`):** Chronological transcript bubbles (distinguishing Visitor `Typed` / `Button tap` vs Aurus Bot), request history timeline, visitor metadata, status & notes form (`PATCH`), and delete modal (`DELETE`).

---

## 9. Configuration and Deployment

- **Environment Variables:** Uses existing Aurus variables (`MONGODB_URI`, `MONGODB_ENV`, `MONGODB_DEV_DB`, `MONGODB_PRO_DB`, `JWT_SECRET`, `ADMIN_COOKIE_NAME`, `TELECRM_API_URL`, `TELECRM_API_KEY`, etc.). No new environment variables are required when `data-ai="off"`.
- **Single Deployment:** Runs inside the existing Next.js app on the VPS—no separate chatbot server is needed.
- **PM2 & Rate Limiter Note:** The rate limiter uses a per-process `Map`. In single-instance PM2 (`fork` mode), limits apply globally; in multi-worker `cluster` mode, each worker enforces 60 req / 10 min independently. Reverse proxy (Nginx) should forward `X-Forwarded-For` / `X-Real-IP`.
- **Post-Deploy Verification:** Confirm `https://www.auruslife.com/aurus-chat.js` returns `200`, `GET /api/residences?limit=100` returns active properties, and a test chat + callback appears in `/admin/chatbot-leads` (then delete the test record).

---

## 10. Troubleshooting

| Issue | Cause / Solution |
|---|---|
| **Widget not appearing** | Verify `public/aurus-chat.js` exists, `/aurus-chat.js` returns `200`, and current route does not start with `/admin`. |
| **Widget visible on `/admin` after client navigation** | Check `LayoutChatbot` `useEffect` in [ClientLayoutWrapper.tsx](file:///d:/MyWork/Buzzlink/aurus/src/components/layout/ClientLayoutWrapper.tsx) hides `#aurus-chat`. |
| **Residence lookup failing** | Check `GET /api/residences?limit=100` returns `200` with `data.items[]`. |
| **Lead not saving (`400` / `429`)** | Verify mobile is a valid 10-digit Indian number (`6-9...`), `website` honeypot is empty, and IP is under 60 events / 10 min. |
| **Admin API returning `401`** | Admin session cookie expired or missing; log in again at `/admin/login`. |
| **Transcript missing in list API** | Expected: `GET /api/admin/chatbot-leads` excludes `transcript` for performance; open `/admin/chatbot-leads/[id]` to view it. |
| **Widget overlapping `FloatingActions`** | `place()` in `aurus-chat.js` auto-offsets left of fixed bottom-right elements; verify no custom `data-right` overrides it. |
| **`next dev` Turbopack font error** | Run `npx next dev --webpack` or scope `turbopack.rules["*.css"]` in `next.config.ts` away from `next/font/google`. |
