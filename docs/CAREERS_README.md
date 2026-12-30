# Aurus Careers & Recruitment Management

## 1. Overview

The Aurus Careers module provides an end-to-end dynamic recruitment system built into the Next.js App Router application:

- **Career Vacancies**: Admins create, edit, activate/deactivate, and delete job openings with structured team, location, employment type, candidate preference, and salary options.
- **Career Leads (Applications)**: Candidates apply on `/careers` (with CV upload to AWS S3) or admins manually create/edit applications in `/admin/career-leads`.
- **Single Zustand Store**: Both public and admin operations are coordinated through `src/store/useCareerStore.ts`.

---

## 2. File Structure

### Types, Models & Validations
- `src/types/career-vacancy.types.ts` — Vacancy types, enums, preference/salary labels, and `formatCareerSalary`.
- `src/types/career-lead.types.ts` — Career lead types, status enums (`CAREER_LEAD_STATUSES`), and input/query interfaces.
- `src/models/career-vacancy.model.ts` — Mongoose `CareerVacancy` schema with unique `slug` and `isActive` indexing.
- `src/models/career-lead.model.ts` — Mongoose `CareerLead` schema referencing `CareerVacancy` and storing S3 CV metadata (`url`, `publickey`).
- `src/validations/career-vacancy.validation.ts` — Zod schemas for creating, updating, and querying vacancies.
- `src/validations/career-lead.validation.ts` — Zod schemas for public applications (`createCareerLeadSchema`), admin creation (`adminCreateCareerLeadSchema`), updates (`updateCareerLeadSchema`), and listing queries.

### Controllers & API Routes
- `src/controllers/career-vacancy.controller.ts` — Public & admin vacancy handlers.
- `src/controllers/career-lead.controller.ts` — Public application (`createPublic`) and admin CRUD handlers (`createAdmin`, `list`, `getById`, `updateById`, `deleteById`).
- `src/app/api/careers/vacancies/route.ts` — `GET` active vacancies.
- `src/app/api/careers/vacancies/[slug]/route.ts` — `GET` active vacancy by slug.
- `src/app/api/careers/apply/route.ts` — `POST` public career application (`multipart/form-data`).
- `src/app/api/admin/career-vacancies/route.ts` — `GET`, `POST` (admin).
- `src/app/api/admin/career-vacancies/[id]/route.ts` — `GET`, `PATCH`, `DELETE` (admin).
- `src/app/api/admin/career-leads/route.ts` — `GET`, `POST` (admin).
- `src/app/api/admin/career-leads/[id]/route.ts` — `GET`, `PATCH`, `DELETE` (admin).

### Store, Public Page & Seed Script
- `src/store/useCareerStore.ts` — Centralized Zustand store for vacancies and career leads.
- `src/app/careers/page.tsx` — Public Careers page.
- `src/components/careers/` — `CareersHero.tsx`, `CareersTeams.tsx`, `OpenRoles.tsx`, `ApplyForm.tsx`, `CareersCta.tsx`.
- `src/data/careers/careersData.ts` — Static career copy/options used by the public page and seed data.
- `scripts/seed-careers.ts` — Upsert script (`npm run seed:careers`).

### Admin Panel
- `src/app/admin/(panel)/career-vacancy/page.tsx` — Admin route `/admin/career-vacancy`.
- `src/components/admin/career-vacancy/` — `CareerVacancyManage.tsx`, `CareerVacancyHeader.tsx`, `CareerVacancyDetails.tsx`, `CreateCareerVacancy.tsx`, `EditCareerVacancy.tsx`, `DeleteCareerVacancy.tsx`.
- `src/app/admin/(panel)/career-leads/page.tsx` — Admin route `/admin/career-leads`.
- `src/components/admin/career-leads/` — `CareerLeadsManage.tsx`, `CareerLeadsHeader.tsx`, `CareerLeadDetails.tsx`, `CreateCareerLead.tsx`, `EditCareerLead.tsx`, `DeleteCareerLead.tsx`.

---

## 3. Vacancy Options & Schema

### Configured Options (`src/types/career-vacancy.types.ts`)
- **Teams (`CAREER_TEAM_OPTIONS`)**: `Operations`, `People`, `Finance`, `Projects`
- **Employment Types (`CAREER_EMPLOYMENT_TYPES`)**: `Full-time`, `Part-time`, `Contract`, `Internship`
- **Location**: Populated dynamically in admin Create/Edit forms from `useMasterStore().fetchCities`
- **Candidate Preference (`CAREER_PREFERENCES`)**:
  - `all` — Public label: `"Male and female candidates welcome"` (Admin dropdown label: `All`)
  - `male` — Public label: `"Male candidates preferred"` (Admin dropdown label: `Male`)
  - `female` — Public label: `"Female candidates preferred"` (Admin dropdown label: `Female`)
- **Salary (`CareerSalary`)**:
  - `min?: number | null`
  - `max?: number | null`
  - `description?: string`
  - `frequency: "month" | "year"` (`CAREER_SALARY_FREQUENCIES`)
  - Formatted for display via `formatCareerSalary(salary)`.

---

## 4. Career Lead Statuses & Fields

### Application Statuses (`CAREER_LEAD_STATUSES`)
- `new` (`New`)
- `reviewed` (`Reviewed`)
- `shortlisted` (`Shortlisted`)
- `rejected` (`Rejected`)
- `hired` (`Hired`)

### Lead Fields
- `name`, `mobile`, `email`, `experience` (0–50 years)
- `vacancy` (optional `ObjectId` ref to `CareerVacancy`, or `null` for general applications)
- `role` (role title string)
- `cv` (`{ url, publickey }` stored in S3 under `careers/`, max 4 MB, PDF/DOC/DOCX; required on public apply, optional on admin create/edit)
- `message` (optional cover note, max 1500 chars)
- `status` & `remarks` (internal admin notes, max 2000 chars)

---

## 5. API Endpoints

### Public Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/careers/vacancies` | List active vacancies (`isActive: true`), supports `team`, `location`, `search` |
| `GET` | `/api/careers/vacancies/[slug]` | Fetch single active vacancy by slug |
| `POST` | `/api/careers/apply` | Submit candidate application (`multipart/form-data` with required `cv` file and `website` honeypot check) |

### Admin Endpoints (Require `authenticateAdmin`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/admin/career-vacancies` | Paginated vacancy list with `search`, `isActive`, `team`, `sortBy`, `sortOrderDir` |
| `POST` | `/api/admin/career-vacancies` | Create a new vacancy (auto-generates unique slug) |
| `GET` | `/api/admin/career-vacancies/[id]` | Get vacancy by ID |
| `PATCH` | `/api/admin/career-vacancies/[id]` | Update vacancy fields or toggle `isActive` |
| `DELETE` | `/api/admin/career-vacancies/[id]` | Delete vacancy |
| `GET` | `/api/admin/career-leads` | Paginated lead list with `search`, `status`, `vacancyId`, `sortBy`, `sortOrderDir` |
| `POST` | `/api/admin/career-leads` | Create a lead manually (JSON or `multipart/form-data` with optional `cv`) |
| `GET` | `/api/admin/career-leads/[id]` | Get lead details with presigned S3 CV URL |
| `PATCH` | `/api/admin/career-leads/[id]` | Update candidate details, vacancy, role, status, remarks, or replace `cv` |
| `DELETE` | `/api/admin/career-leads/[id]` | Delete lead and clean up its S3 CV object |

---

## 6. Admin Panel Usage

### Career Vacancies (`/admin/career-vacancy`)
- Search by title, team, location, or salary; filter by team and active status.
- Click the quick toggle button (`check` / `x`) in the Actions column to activate or deactivate a vacancy.
- View full details, create new vacancies, edit existing vacancies, or delete with confirmation.

### Career Leads (`/admin/career-leads`)
- Search by name, mobile, email, role, message, or remarks; filter by status, vacancy, and sort order.
- Click **New Career Lead** to manually record a candidate (with or without a CV file).
- Change status inline from the table or inside the details modal.
- Click **Edit** to update any candidate field, linked vacancy, CV file, status, or internal remarks.
- Open **Details** to copy contact details, view/download the presigned S3 CV link, or delete the lead.

---

## 7. Seeding Static Vacancies

To import the initial static career vacancies into MongoDB without duplicating existing records:

```bash
npm run seed:careers
```

This runs `scripts/seed-careers.ts` using `tsx`, upserts records by slug, and logs inserted/updated counts.
