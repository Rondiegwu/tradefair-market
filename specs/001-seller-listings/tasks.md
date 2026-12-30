# Tasks: Seller Listings

**Input**: Design documents from `/specs/001-seller-listings/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification. Validate with `quickstart.md`, `npm run lint`, and `npm run build`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Next.js app at repository root: `app/`, `lib/`, `data/`
- Paths below follow `specs/001-seller-listings/plan.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create `app/sign-in/`, `app/listings/[listingId]/`, `app/listing-photos/[photoId]/`, `app/seller/listings/`, `lib/auth/`, `lib/dal/`, `lib/db/`, `data/`, and `data/uploads/` per `specs/001-seller-listings/plan.md`
- [X] T002 Install `better-sqlite3`, `iron-session`, and `server-only` and record them in `package.json`
- [X] T003 [P] Ignore `data/*.sqlite`, `data/uploads/*`, and keep `.env*` ignored in `.gitignore`
- [X] T004 [P] Raise the Server Action body size limit for photo uploads in `next.config.ts`
- [X] T005 [P] Add non-secret placeholders for `SESSION_PASSWORD` and seed seller credentials in `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Define SQLite tables in `lib/db/schema.ts` for `Seller.id`, `Seller.displayName`, `Seller.email`, `Seller.passwordHash`, `Listing.id`, `Listing.ownerId`, `Listing.title`, `Listing.description`, `Listing.price`, `Listing.currency`, `Listing.availability`, `Listing.status`, `Listing.createdAt`, `Listing.updatedAt`, `ListingPhoto.id`, `ListingPhoto.listingId`, `ListingPhoto.storageKey`, `ListingPhoto.contentType`, `ListingPhoto.byteSize`, `ListingPhoto.altText`, `ListingPhoto.sortOrder`, and `ListingPhoto.createdAt` from `data-model.md`
- [X] T007 Create the SQLite client and ensure `data/tradefair.sqlite` is opened only on the server in `lib/db/client.ts`
- [X] T008 Implement signed-cookie session helpers in `lib/auth/session.ts` for `Session.sellerId` from `data-model.md`
- [X] T009 Seed Seller A and Seller B in `lib/db/seed.ts` using `Seller.displayName`, `Seller.email`, and `Seller.passwordHash` from `data-model.md`
- [X] T010 Implement seller lookup that never returns `Seller.passwordHash` to the browser in `lib/dal/sellers.ts`
- [X] T011 Implement listing read helpers with owner and publish visibility checks in `lib/dal/listings.ts`
- [X] T012 Implement photo metadata helpers in `lib/dal/photos.ts` using `ListingPhoto.storageKey` from `data-model.md`
- [X] T013 [P] Implement sign-in and sign-out Server Actions in `app/actions/auth.ts` per `specs/001-seller-listings/contracts/listing-actions.md`
- [X] T014 [P] Build the sign-in screen in `app/sign-in/page.tsx` per `specs/001-seller-listings/contracts/ui-routes.md`
- [X] T015 Update `app/layout.tsx` with Tradefair Market metadata and session-aware navigation
- [X] T016 Add `data/.gitkeep` and `data/uploads/.gitkeep` so local storage directories exist

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create and publish a listing (Priority: P1) 🎯 MVP

**Goal**: A signed-in seller creates a complete listing, publishes it, and visitors can view the published offer with the owning seller.

**Independent Test**: Sign in as a seller, create a complete listing, publish it, and confirm the published listing shows the seller, title, description, price, availability, and photos.

### Implementation for User Story 1

- [X] T017 [US1] Implement signed-in listing create in `lib/dal/listings.ts`, setting `Listing.ownerId`, `Listing.status`, and `Listing.createdAt` from `data-model.md`
- [X] T018 [US1] Implement publish validation in `lib/dal/listings.ts` for `Listing.title`, `Listing.description`, `Listing.price`, `Listing.availability`, and `Listing.status` from `data-model.md`
- [X] T019 [US1] Implement owner-only photo upload in `lib/dal/photos.ts` for `ListingPhoto.listingId`, `ListingPhoto.contentType`, `ListingPhoto.byteSize`, `ListingPhoto.altText`, `ListingPhoto.sortOrder`, and `ListingPhoto.createdAt` from `data-model.md`
- [X] T020 [US1] Add create, add-photo, and publish Server Actions in `app/actions/listings.ts` per `specs/001-seller-listings/contracts/listing-actions.md`
- [X] T021 [US1] Build the create-and-publish form in `app/seller/listings/new/page.tsx` per `specs/001-seller-listings/contracts/ui-routes.md`
- [X] T022 [US1] Build the published listing view in `app/listings/[listingId]/page.tsx` showing `Seller.displayName` and the published listing fields from `data-model.md`
- [X] T023 [US1] Serve published photo bytes from `app/listing-photos/[photoId]/route.ts` per `specs/001-seller-listings/contracts/listing-photos.md`
- [X] T024 [US1] Refuse unsigned create and publish attempts in `app/actions/listings.ts` and `app/seller/listings/new/page.tsx`
- [X] T025 [US1] Make create and publish controls keyboard reachable, labeled, and usable on desktop and mobile in `app/seller/listings/new/page.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Edit an owned listing (Priority: P2)

**Goal**: A signed-in seller updates a listing they own. Saved changes appear on that listing. A seller cannot change another seller's listing.

**Independent Test**: Create a listing as seller A, edit its price and availability, confirm the new values, then sign in as seller B and confirm seller B cannot save changes to seller A's listing.

### Implementation for User Story 2

- [X] T026 [US2] Implement owner-only listing updates in `lib/dal/listings.ts`, writing `Listing.title`, `Listing.description`, `Listing.price`, `Listing.availability`, and `Listing.updatedAt` from `data-model.md`
- [X] T027 [US2] Add save-edit Server Actions in `app/actions/listings.ts` per `specs/001-seller-listings/contracts/listing-actions.md`
- [X] T028 [US2] Build the owner edit screen in `app/seller/listings/[listingId]/edit/page.tsx` per `specs/001-seller-listings/contracts/ui-routes.md`
- [X] T029 [US2] Show the latest saved published price and availability on `app/listings/[listingId]/page.tsx`
- [X] T030 [US2] Refuse non-owner edit and publish attempts in `lib/dal/listings.ts` and `app/actions/listings.ts`
- [X] T031 [US2] Keep previously saved values and show a plain-language error after a failed edit in `app/seller/listings/[listingId]/edit/page.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Save and resume a draft (Priority: P3)

**Goal**: A signed-in seller can save an incomplete listing as a draft, leave, and return later to finish and publish it. Drafts are visible only to the owning seller.

**Independent Test**: Save a draft with only a title, sign out and back in, open the draft, complete the required details, and publish.

### Implementation for User Story 3

- [X] T032 [US3] Allow incomplete draft saves in `lib/dal/listings.ts` while keeping `Listing.status` as draft per `data-model.md`
- [X] T033 [US3] Hide draft listings from visitors and non-owners in `lib/dal/listings.ts` and `app/listings/[listingId]/page.tsx`
- [X] T034 [US3] Hide draft photo bytes from non-owners in `app/listing-photos/[photoId]/route.ts` per `specs/001-seller-listings/contracts/listing-photos.md`
- [X] T035 [US3] List the current seller's drafts and published listings in `app/seller/listings/page.tsx` per `specs/001-seller-listings/contracts/ui-routes.md`
- [X] T036 [US3] Let the owning seller reopen a draft, complete required fields, and publish from `app/seller/listings/[listingId]/edit/page.tsx`
- [X] T037 [US3] Refuse visitor and other-seller draft access in `app/seller/listings/[listingId]/edit/page.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T038 Replace the starter home page in `app/page.tsx` with links to `app/sign-in/page.tsx` and published listing view
- [X] T039 [P] Confirm `Listing.currency` is always USD on create and publish in `lib/dal/listings.ts` per `data-model.md`
- [X] T040 [P] Confirm overlapping saves keep the last successful `Listing.updatedAt` version in `lib/dal/listings.ts`
- [X] T041 Run the validation scenarios in `specs/001-seller-listings/quickstart.md`
- [X] T042 Run `npm run lint` and `npm run build` from the repository root

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Sequential priority order is P1 → P2 → P3 because later screens reuse listing create and publish
  - After foundation, US2 and US3 still need a listing to exist; they are independently testable once a listing can be created
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Uses listing create from US1 for the independent test, and must remain independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Uses draft persistence and publish; independently testable after foundation plus create/publish primitives

### Within Each User Story

- Models before services
- Services before pages and actions
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T003, T004, and T005 can run in parallel after T001 and T002
- T013 and T014 can run in parallel after T008
- After Phase 2, US1 implementation is the MVP path
- T039 and T040 can run in parallel during polish

---

## Parallel Example: User Story 1

```bash
# After T017-T020 land the data and actions, these UI files can proceed together:
Task: "Build the create-and-publish form in app/seller/listings/new/page.tsx"
Task: "Build the published listing view in app/listings/[listingId]/page.tsx"
Task: "Serve published photo bytes from app/listing-photos/[photoId]/route.ts"
```

---

## Parallel Example: User Story 2

```bash
# After owner-only updates exist in lib/dal/listings.ts:
Task: "Build the owner edit screen in app/seller/listings/[listingId]/edit/page.tsx"
Task: "Show the latest saved published price and availability on app/listings/[listingId]/page.tsx"
```

---

## Parallel Example: User Story 3

```bash
# After draft visibility rules exist in the DAL:
Task: "Hide draft listings from visitors and non-owners in lib/dal/listings.ts and app/listings/[listingId]/page.tsx"
Task: "Hide draft photo bytes from non-owners in app/listing-photos/[photoId]/route.ts"
Task: "List the current seller's drafts and published listings in app/seller/listings/page.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently with quickstart scenarios 1, 2, 6, and 7
5. Demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Demo (MVP)
3. Add User Story 2 → Test independently → Demo
4. Add User Story 3 → Test independently → Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Prefer sequential story delivery for this small app
3. If staffed, one developer can take listing UI while another takes photo serving after the DAL tasks for that story land

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- Constrained fields are defined in `specs/001-seller-listings/data-model.md`; implementing tasks cite those `Entity.field` names instead of restating the rules
