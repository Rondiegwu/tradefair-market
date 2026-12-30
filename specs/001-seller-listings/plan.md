# Implementation Plan: Seller Listings

**Branch**: `001-seller-listings` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Signed-in sellers create draft listings, edit listings they own, and publish
complete offers of goods. Published listings are visible to visitors and show
the owning seller, title, description, price, availability, and photos.

Technical approach: keep the existing Next.js App Router app; add a minimal
session for seeded sellers; persist listings in SQLite; store photos on disk
behind a visibility-checked route; mutate through Server Actions with
server-side ownership checks. Details are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 with `strict` mode; Node.js 20

**Primary Dependencies**: Next.js 16.5.3 App Router, React 19.3.1, Tailwind CSS 4.3.3; planned additions are SQLite access, `iron-session`, and `server-only`

**Storage**: SQLite file under `data/` for sellers, listings, and photo metadata; photo binaries under `data/uploads/`

**Testing**: Manual quickstart scenarios plus `npm run lint` and `npm run build`

**Target Platform**: Web browsers on desktop and mobile; Next.js Node server

**Project Type**: Single Next.js web application

**Performance Goals**: A seller can create and publish a complete listing in under 5 minutes; visitors see a saved published edit on the next view

**Constraints**: Server-side auth and ownership on every mutation; drafts hidden from non-owners; Cache Components remains enabled; no secrets in client bundles or git

**Scale/Scope**: First marketplace slice: sign-in for seeded sellers, listing create/edit/draft/publish, published listing view. Registration, search, checkout, payments, delete, and reporting are out of scope

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| I. Spec-Driven Delivery | Pass | Spec exists at `specs/001-seller-listings/spec.md` |
| II. Type Safety | Pass | Project already uses TypeScript `strict`; plan keeps explicit domain types |
| III. Next.js Platform Conventions | Pass | Design follows installed App Router, Server Action, Cache Components, and Proxy docs |
| IV. Simplicity | Pass | One app, local SQLite, seeded sign-in; no extra services |
| V. Accessible, Responsive UI | Pass | Create, edit, and publish screens require desktop, mobile, keyboard, and labels |
| VI. Security and Privacy | Pass | Sessions, ownership, and draft visibility fail closed on the server |
| Listing truth | Pass | Published listings show owner and seller-submitted fields |
| Authorization | Pass | Only the owner may create, edit, or publish; checks are server-side |
| Payments | Pass, deferred | Checkout and payments are out of scope for this feature |
| Trust and safety | Pass, deferred | Reporting is out of scope for this feature and remains a later product requirement |
| Done gate | Pass | Quickstart plus lint and production build |

No unjustified violations. Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-seller-listings/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ui-routes.md
│   ├── listing-actions.md
│   └── listing-photos.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── layout.tsx
├── page.tsx
├── globals.css
├── sign-in/page.tsx
├── listings/[listingId]/page.tsx
├── listing-photos/[photoId]/route.ts
└── seller/listings/
    ├── page.tsx
    ├── new/page.tsx
    └── [listingId]/edit/page.tsx

lib/
├── auth/session.ts
├── dal/
│   ├── sellers.ts
│   ├── listings.ts
│   └── photos.ts
└── db/
    ├── client.ts
    └── schema.ts

data/
├── tradefair.sqlite
└── uploads/
```

**Structure Decision**: Keep the current single Next.js app. Add App Router
screens for sign-in, seller listing management, and published listing view.
Keep persistence and authorization in server-only `lib/` modules. Do not add a
separate backend project.

## Complexity Tracking

No constitution violations to justify.

## Post-Design Constitution Check

Re-checked after `research.md`, `data-model.md`, `contracts/`, and
`quickstart.md`.

The design still passes every gate. Draft photos are not public files.
Mutations re-check session and ownership. Payments and reporting stay deferred
with the spec. No new services or untyped escape hatches were introduced.
