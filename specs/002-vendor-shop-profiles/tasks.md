# Tasks: Vendor Shop Profiles

**Input**: Design documents from `/specs/002-vendor-shop-profiles/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification. Validate with `quickstart.md`, `npm run lint`, and `npm run build`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Next.js app at repository root: `app/`, `lib/`, `data/`
- Paths below follow `specs/002-vendor-shop-profiles/plan.md`
- Constrained fields are defined in `specs/002-vendor-shop-profiles/data-model.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the shop-profile routes and local env placeholders on the existing Next.js app

- [X] T001 Create `app/seller/shop/`, `app/shops/[vendorId]/`, and `app/admin/shops/` per `specs/002-vendor-shop-profiles/plan.md`
- [X] T002 [P] Add a non-secret `SEED_ADMIN_PASSWORD` placeholder in `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Admin identity, shop persistence, and dual-role session that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Add shop, admin, session, and badge types in `lib/types.ts` for `Vendor.id`, `Vendor.displayName`, `Admin.id`, `Admin.displayName`, `Admin.email`, `Admin.passwordHash`, `ShopProfile.id`, `ShopProfile.vendorId`, `ShopProfile.plazaName`, `ShopProfile.shopNumber`, `ShopProfile.zone`, `ShopProfile.verificationStatus`, `ShopProfile.createdAt`, `ShopProfile.updatedAt`, `Session.vendorId`, `Session.adminId`, `VerificationBadge.visible`, and `VerificationBadge.label` from `data-model.md`
- [X] T004 Add `admins` and `shop_profiles` tables in `lib/db/schema.ts` for `Admin.id`, `Admin.displayName`, `Admin.email`, `Admin.passwordHash`, `ShopProfile.id`, `ShopProfile.vendorId`, `ShopProfile.plazaName`, `ShopProfile.shopNumber`, `ShopProfile.zone`, `ShopProfile.verificationStatus`, `ShopProfile.createdAt`, and `ShopProfile.updatedAt` from `data-model.md`
- [X] T005 Seed one admin in `lib/db/seed.ts` using `Admin.id`, `Admin.displayName`, `Admin.email`, and `Admin.passwordHash` from `data-model.md`, even when sellers already exist
- [X] T006 Extend session helpers in `lib/auth/session.ts` so a session may hold `Session.vendorId` or `Session.adminId` from `data-model.md`, never both
- [X] T007 Implement admin lookup in `lib/dal/admins.ts` that returns `Admin.id`, `Admin.displayName`, and `Admin.email` from `data-model.md` and never returns `Admin.passwordHash` from `data-model.md`
- [X] T008 Implement shop read helpers in `lib/dal/shops.ts` that load a profile by `ShopProfile.vendorId` from `data-model.md` and include owning `Vendor.id` and `Vendor.displayName` from `data-model.md`
- [X] T009 Update sign-in and sign-out in `app/actions/auth.ts` so a vendor session stores `Session.vendorId` from `data-model.md` and an admin session stores `Session.adminId` from `data-model.md`, per `specs/002-vendor-shop-profiles/contracts/ui-routes.md`
- [X] T010 [P] Keep the shared sign-in screen in `app/sign-in/page.tsx` usable for vendors and the seeded admin per `specs/002-vendor-shop-profiles/contracts/ui-routes.md`
- [X] T011 Update session-aware navigation in `app/components/site-header.tsx` so vendors can reach `/seller/shop` and admins can reach `/admin/shops`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Create and update a shop profile (Priority: P1) 🎯 MVP

**Goal**: A signed-in vendor creates and later updates one shop profile with plaza name, shop number, and Trade Fair or Balogun. The profile starts unverified. A vendor cannot change another vendor's profile.

**Independent Test**: Sign in as a vendor, save a shop profile with plaza name, shop number, and zone Trade Fair, then change the shop number and confirm the updated profile. Sign in as a second vendor and confirm they cannot change the first vendor's profile.

### Implementation for User Story 1

- [X] T012 [US1] Implement owner-only shop create and update in `lib/dal/shops.ts`, setting `ShopProfile.id`, `ShopProfile.vendorId`, `ShopProfile.plazaName`, `ShopProfile.shopNumber`, `ShopProfile.zone`, `ShopProfile.verificationStatus`, `ShopProfile.createdAt`, and `ShopProfile.updatedAt` from `data-model.md`
- [X] T013 [US1] Validate shop saves in `lib/dal/shops.ts` for `ShopProfile.plazaName`, `ShopProfile.shopNumber`, and `ShopProfile.zone` from `data-model.md`, and keep one profile per `ShopProfile.vendorId` from `data-model.md`
- [X] T014 [US1] Add the save-shop Server Action in `app/actions/shops.ts` per `specs/002-vendor-shop-profiles/contracts/shop-actions.md`, ignoring any submitted verification value so `ShopProfile.verificationStatus` from `data-model.md` cannot change
- [X] T015 [US1] Build the vendor create-and-edit form in `app/seller/shop/page.tsx` per `specs/002-vendor-shop-profiles/contracts/ui-routes.md` for `ShopProfile.plazaName`, `ShopProfile.shopNumber`, and `ShopProfile.zone` from `data-model.md`
- [X] T016 [US1] Refuse unsigned, admin, and non-owner shop saves in `app/actions/shops.ts` and `app/seller/shop/page.tsx`
- [X] T017 [US1] Show the owning vendor on the shop form in `app/seller/shop/page.tsx` using `Vendor.displayName` from `data-model.md`
- [X] T018 [US1] Make vendor shop controls keyboard reachable, labeled, and usable on desktop and mobile in `app/seller/shop/page.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Admin verification toggle (Priority: P2)

**Goal**: An admin turns shop verification on or off. A verified shop shows a badge. Vendors and visitors cannot change verification.

**Independent Test**: As an admin, verify a vendor shop and confirm the badge appears. As that vendor, attempt to change verification and confirm the status and badge stay under admin control. As the admin, turn verification off and confirm the badge disappears.

### Implementation for User Story 2

- [X] T019 [US2] Implement admin-only verification updates in `lib/dal/shops.ts` for `ShopProfile.verificationStatus` and `ShopProfile.updatedAt` from `data-model.md`
- [X] T020 [US2] Add the set-verification Server Action in `app/actions/shops.ts` per `specs/002-vendor-shop-profiles/contracts/shop-actions.md`
- [X] T021 [US2] Build the admin shop list and verification toggles in `app/admin/shops/page.tsx` per `specs/002-vendor-shop-profiles/contracts/ui-routes.md`
- [X] T022 [P] [US2] Add a verification badge component in `app/components/verification-badge.tsx` that sets `VerificationBadge.visible` and `VerificationBadge.label` from `data-model.md` using `ShopProfile.verificationStatus` from `data-model.md`
- [X] T023 [US2] Show the verification badge to the owning vendor on `app/seller/shop/page.tsx` when `VerificationBadge.visible` from `data-model.md` is true
- [X] T024 [US2] Refuse visitor, vendor, and other non-admin verification changes in `app/actions/shops.ts` and `app/admin/shops/page.tsx`
- [X] T025 [US2] Make admin verification controls keyboard reachable, labeled, and usable on desktop and mobile in `app/admin/shops/page.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - View a vendor shop profile (Priority: P3)

**Goal**: A visitor opens a saved shop profile and sees the vendor, plaza name, shop number, and zone. The verification badge appears only while the shop is verified. A vendor with no profile is reported as unavailable.

**Independent Test**: Open a verified shop as a visitor and confirm plaza, shop number, zone, and badge. Open an unverified shop and confirm the same location details appear without a badge.

### Implementation for User Story 3

- [X] T026 [US3] Build the public shop view in `app/shops/[vendorId]/page.tsx` per `specs/002-vendor-shop-profiles/contracts/ui-routes.md`, showing `Vendor.displayName`, `ShopProfile.plazaName`, `ShopProfile.shopNumber`, and `ShopProfile.zone` from `data-model.md`
- [X] T027 [US3] Show the verification badge on `app/shops/[vendorId]/page.tsx` only when `VerificationBadge.visible` from `data-model.md` is true, with `VerificationBadge.label` from `data-model.md`
- [X] T028 [US3] Report a missing shop profile as unavailable on `app/shops/[vendorId]/page.tsx` when no row exists for `ShopProfile.vendorId` from `data-model.md`
- [X] T029 [US3] Make the public shop view readable and usable on desktop and mobile in `app/shops/[vendorId]/page.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Navigation, revalidation, and the constitution done gate

- [X] T030 Revalidate `/seller/shop`, `/shops/[vendorId]`, and `/admin/shops` after shop saves and verification changes in `app/actions/shops.ts`
- [X] T031 [P] Link saved shops from `app/seller/shop/page.tsx` and `app/admin/shops/page.tsx` to `/shops/[vendorId]`
- [X] T032 Run `specs/002-vendor-shop-profiles/quickstart.md` scenarios against the running app
- [X] T033 Run `npm run lint` and `npm run build` from the repository root

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Sequential priority order: US1 → US2 → US3
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after User Story 1 so a shop profile exists to verify; independently testable once that profile is saved
- **User Story 3 (P3)**: Can start after User Story 1 for location details; badge scenarios need User Story 2 verification

### Within Each User Story

- Models and DAL before Server Actions
- Server Actions before pages
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T002 can run in parallel with T001
- T010 can run in parallel with T009 after session helpers exist
- T022 can run in parallel with T019–T021
- T031 can run in parallel with T030

---

## Parallel Example: User Story 1

```bash
# After foundation, implement User Story 1 in order:
Task: "Implement owner-only shop create and update in lib/dal/shops.ts"
Task: "Validate shop saves in lib/dal/shops.ts"
Task: "Add the save-shop Server Action in app/actions/shops.ts"
Task: "Build the vendor create-and-edit form in app/seller/shop/page.tsx"
```

## Parallel Example: User Story 2

```bash
# Badge UI can proceed while admin DAL and actions are written:
Task: "Implement admin-only verification updates in lib/dal/shops.ts"
Task: "Add a verification badge component in app/components/verification-badge.tsx"
```

## Parallel Example: User Story 3

```bash
# Public view tasks share app/shops/[vendorId]/page.tsx, so run them in order:
Task: "Build the public shop view in app/shops/[vendorId]/page.tsx"
Task: "Show the verification badge on app/shops/[vendorId]/page.tsx"
Task: "Report a missing shop profile as unavailable on app/shops/[vendorId]/page.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done, implement User Story 1 first because later stories need a saved shop profile
3. After User Story 1:
   - Developer A: User Story 2
   - Developer B: User Story 3 location view, then badge integration after User Story 2

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group only when asked
- Stop at any checkpoint to validate story independently
- Constrained field rules live in `specs/002-vendor-shop-profiles/data-model.md`; tasks cite those fields instead of restating the rules
