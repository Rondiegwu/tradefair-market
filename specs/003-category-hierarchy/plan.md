# Implementation Plan: Category Hierarchy

**Branch**: `003-category-hierarchy` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Visitors browse a parent-child category tree that starts with Cosmetics.
Sellers assign a listing to one category and save that category's dynamic
specifications. An admin can later add Fabrics, Fashion, and Electronics
without changing existing Cosmetics listings.

Technical approach: extend the existing Next.js app and SQLite store with a
self-referencing categories table and a JSON specifications document on
listings. Details are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 with `strict` mode; Node.js 20

**Primary Dependencies**: Next.js 16.5.3 App Router, React 19.3.1, Tailwind CSS 4.3.3, better-sqlite3, iron-session, server-only

**Storage**: Existing SQLite file under `data/`; new `categories` table with `parent_id`; listings gain `category_id` and JSON `specifications`

**Testing**: Manual quickstart scenarios plus `npm run lint` and `npm run build`

**Target Platform**: Web browsers on desktop and mobile; Next.js Node server

**Project Type**: Single Next.js web application

**Performance Goals**: A visitor can reach a Cosmetics child category in under 30 seconds; a seller can assign a category and save specifications in under 3 minutes

**Constraints**: Server-side listing ownership and admin-only category expansion; Cache Components remains enabled; no secrets in client bundles or git

**Scale/Scope**: Category browse, listing category and specifications, Phase 2 department expansion. Search, maps, payments, and a full category editor are out of scope

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| I. Spec-Driven Delivery | Pass | Spec exists at `specs/003-category-hierarchy/spec.md` |
| II. Type Safety | Pass | Project uses TypeScript `strict`; plan keeps explicit category and specification types |
| III. Next.js Platform Conventions | Pass | Design follows installed App Router, Server Action, and Cache Components docs |
| IV. Simplicity | Pass | Reuses the current app, SQLite, session sign-in, and admin account |
| V. Accessible, Responsive UI | Pass | Browse, assignment, and specification screens require desktop, mobile, keyboard, and labels |
| VI. Security and Privacy | Pass | Listing ownership and admin category expansion fail closed on the server |
| Listing truth | Pass | Published listings show category path and saved specifications with the owning seller |
| Authorization | Pass | Sellers may change only their own listings; only admins add Phase 2 departments |
| Payments | Pass, deferred | Payments remain out of scope |
| Trust and safety | Pass | Listing reports remain deferred |
| Done gate | Pass | Quickstart plus lint and production build |

No unjustified violations. Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/003-category-hierarchy/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ui-routes.md
│   └── catalog-actions.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── categories/page.tsx
├── categories/[categoryId]/page.tsx
├── listings/[listingId]/page.tsx
├── seller/listings/new/page.tsx
├── seller/listings/[listingId]/edit/page.tsx
├── admin/categories/page.tsx
└── actions/
    ├── listings.ts
    └── categories.ts

lib/
├── dal/
│   ├── listings.ts
│   └── categories.ts
└── db/
    ├── schema.ts
    └── seed.ts
```

**Structure Decision**: Keep the current single Next.js app. Add category
browse routes, extend listing create/edit/view, and add an admin expansion
page. Keep persistence and authorization in server-only `lib/` modules.

## Complexity Tracking

No constitution violations to justify.

## Post-Design Constitution Check

Re-checked after `research.md`, `data-model.md`, `contracts/`, and
`quickstart.md`.

The design still passes every gate. Category expansion stays admin-only.
Listing category and specification writes stay owner-only. JSON
specifications stay in the current SQLite store. Payments and listing reports
stay deferred. No new services were introduced.
