# Tasks: Category Hierarchy

**Input**: Design documents from `/specs/003-category-hierarchy/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification. Validate with `quickstart.md`, `npm run lint`, and `npm run build`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Next.js app at repository root: `app/`, `lib/`, `data/`
- Paths below follow `specs/003-category-hierarchy/plan.md`
- Constrained fields are defined in `specs/003-category-hierarchy/data-model.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add category browse and admin expansion routes on the existing Next.js app

- [X] T001 Create `app/categories/`, `app/categories/[categoryId]/`, and `app/admin/categories/` per `specs/003-category-hierarchy/plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Category persistence, listing catalog columns, and Phase 1 Cosmetics seed

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 Add category, specification, listing catalog, path, admin, and seller types in `lib/types.ts` for `Category.id`, `Category.name`, `Category.parentId`, `Category.specificationDefinitions`, `Category.createdAt`, `Category.updatedAt`, `SpecificationDefinition.key`, `SpecificationDefinition.label`, `SpecificationDefinition.required`, `Listing.id`, `Listing.ownerId`, `Listing.categoryId`, `Listing.specifications`, `Listing.status`, `Listing.updatedAt`, `CategoryPath.names`, `Admin.id`, and `Seller.id` from `data-model.md`
- [X] T003 Add the `categories` table and listing catalog columns in `lib/db/schema.ts` for `Category.id`, `Category.name`, `Category.parentId`, `Category.specificationDefinitions`, `Category.createdAt`, `Category.updatedAt`, `Listing.categoryId`, and `Listing.specifications` from `data-model.md`
- [X] T004 Upgrade existing SQLite listings in `lib/db/client.ts` so missing `Listing.categoryId` and `Listing.specifications` columns from `data-model.md` are added on startup
- [X] T005 Seed the Phase 1 Cosmetics tree in `lib/db/seed.ts` using `Category.id`, `Category.name`, `Category.parentId`, `Category.specificationDefinitions`, `Category.createdAt`, and `Category.updatedAt` from `data-model.md`
- [X] T006 Implement category read helpers and path building in `lib/dal/categories.ts` for `Category.id`, `Category.name`, `Category.parentId`, and `CategoryPath.names` from `data-model.md`
- [X] T007 Extend listing reads in `lib/dal/listings.ts` to include `Listing.categoryId`, `Listing.specifications`, `Listing.ownerId`, and `Listing.status` from `data-model.md`
- [X] T008 [P] Add a Categories link in `app/components/site-header.tsx` and `app/page.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Browse and assign nested categories (Priority: P1) 🎯 MVP

**Goal**: Visitors browse Cosmetics and its children. A signed-in seller assigns an owned listing to one category. The listing shows the category path.

**Independent Test**: Open the catalog and confirm Cosmetics appears with at least one child category. Sign in as a seller, assign a listing to a Cosmetics child category, and confirm the listing shows that category and its parent.

### Implementation for User Story 1

- [X] T009 [US1] Build the top-level category list in `app/categories/page.tsx` per `specs/003-category-hierarchy/contracts/ui-routes.md` using `Category.id`, `Category.name`, and `Category.parentId` from `data-model.md`
- [X] T010 [US1] Build the category detail page in `app/categories/[categoryId]/page.tsx` showing `Category.name`, `CategoryPath.names`, child categories, and published listings for `Listing.categoryId` from `data-model.md`
- [X] T011 [US1] Save an owning seller's listing category in `lib/dal/listings.ts` for `Listing.id`, `Listing.ownerId`, `Listing.categoryId`, and `Listing.updatedAt` from `data-model.md`
- [X] T012 [US1] Extend listing save in `app/actions/listings.ts` to accept `Listing.categoryId` from `data-model.md` per `specs/003-category-hierarchy/contracts/catalog-actions.md`
- [X] T013 [US1] Add a category chooser to `app/components/listing-form.tsx` for `Listing.categoryId` from `data-model.md`
- [X] T014 [US1] Show `CategoryPath.names` from `data-model.md` on `app/listings/[listingId]/page.tsx`
- [X] T015 [US1] Refuse unknown `Listing.categoryId` values from `data-model.md` and non-owner category saves in `lib/dal/listings.ts` and `app/actions/listings.ts`
- [X] T016 [US1] Make category browse and assignment controls keyboard reachable, labeled, and usable on desktop and mobile in `app/categories/page.tsx`, `app/categories/[categoryId]/page.tsx`, and `app/components/listing-form.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Record dynamic product specifications (Priority: P2)

**Goal**: A seller saves category-specific specification values on an owned listing. Visitors see those values on the published listing. Publishing requires a category and required specifications.

**Independent Test**: Assign a listing to a category that defines specifications, save those values, publish or view the listing, and confirm the saved specifications appear. Change the category and confirm the listing asks for the new category's specifications.

### Implementation for User Story 2

- [X] T017 [US2] Load `Category.specificationDefinitions` from `data-model.md` in `lib/dal/categories.ts` using `SpecificationDefinition.key`, `SpecificationDefinition.label`, and `SpecificationDefinition.required` from `data-model.md`
- [X] T018 [US2] Save trimmed `Listing.specifications` from `data-model.md` in `lib/dal/listings.ts`, ignoring unknown keys and replacing values when `Listing.categoryId` from `data-model.md` changes
- [X] T019 [US2] Require `Listing.categoryId` and every `SpecificationDefinition.required` value from `data-model.md` before publish in `lib/dal/listings.ts`
- [X] T020 [US2] Extend listing save and publish in `app/actions/listings.ts` for `Listing.specifications` from `data-model.md` per `specs/003-category-hierarchy/contracts/catalog-actions.md`
- [X] T021 [US2] Render specification fields for the selected category in `app/components/listing-form.tsx` using `SpecificationDefinition.key`, `SpecificationDefinition.label`, and `Listing.specifications` from `data-model.md`
- [X] T022 [US2] Show saved `Listing.specifications` from `data-model.md` with `SpecificationDefinition.label` from `data-model.md` on `app/listings/[listingId]/page.tsx`
- [X] T023 [US2] Refuse non-owner specification saves in `app/actions/listings.ts` using `Listing.ownerId` and `Seller.id` from `data-model.md`
- [X] T024 [US2] Make specification controls keyboard reachable, labeled, and usable on desktop and mobile in `app/components/listing-form.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Expand the catalog in Phase 2 (Priority: P3)

**Goal**: An admin adds Fabrics, Fashion, and Electronics with children. Cosmetics listings stay unchanged. Non-admins cannot expand the catalog.

**Independent Test**: Confirm Phase 1 Cosmetics browsing still works, then add Fabrics, Fashion, and Electronics with at least one child each, assign a listing to one of those new categories, and confirm Cosmetics listings are unchanged.

### Implementation for User Story 3

- [X] T025 [US3] Implement admin-only Phase 2 inserts in `lib/dal/categories.ts` for Fabrics, Fashion, and Electronics using `Category.id`, `Category.name`, `Category.parentId`, `Category.specificationDefinitions`, `Category.createdAt`, and `Category.updatedAt` from `data-model.md`
- [X] T026 [US3] Refuse cyclic `Category.parentId` values from `data-model.md` and removal of categories that still have children or `Listing.categoryId` rows from `data-model.md` in `lib/dal/categories.ts`
- [X] T027 [US3] Add the Phase 2 expansion Server Action in `app/actions/categories.ts` per `specs/003-category-hierarchy/contracts/catalog-actions.md`, checking `Admin.id` from `data-model.md`
- [X] T028 [US3] Build the admin catalog page in `app/admin/categories/page.tsx` per `specs/003-category-hierarchy/contracts/ui-routes.md`
- [X] T029 [US3] Refuse visitor and seller access to Phase 2 expansion in `app/actions/categories.ts` and `app/admin/categories/page.tsx`
- [X] T030 [US3] Show Fabrics, Fashion, and Electronics on `app/categories/page.tsx` and `app/categories/[categoryId]/page.tsx` after expansion without changing existing Cosmetics `Listing.categoryId` or `Listing.specifications` from `data-model.md`
- [X] T031 [US3] Make admin expansion controls keyboard reachable, labeled, and usable on desktop and mobile in `app/admin/categories/page.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Navigation, revalidation, and the constitution done gate

- [X] T032 Revalidate `/categories`, `/categories/[categoryId]`, `/listings/[listingId]`, seller listing pages, and `/admin/categories` after catalog changes in `app/actions/listings.ts` and `app/actions/categories.ts`
- [X] T033 [P] Link admins to `/admin/categories` from `app/components/site-header.tsx`
- [X] T034 Run `specs/003-category-hierarchy/quickstart.md` scenarios against the running app
- [X] T035 Run `npm run lint` and `npm run build` from the repository root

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
- **User Story 2 (P2)**: Can start after User Story 1 so a listing can be assigned a category before specifications are saved
- **User Story 3 (P3)**: Can start after User Story 1 so Cosmetics browsing can be compared before and after expansion; listing assignment to Phase 2 categories also uses User Story 2 specifications

### Within Each User Story

- Models and DAL before Server Actions
- Server Actions before pages
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T008 can run in parallel with T006 and T007 after types exist
- T009 and T010 can proceed after T006
- T033 can run in parallel with T032

---

## Parallel Example: User Story 1

```bash
# After foundation, browse pages can be built while listing assignment is wired:
Task: "Build the top-level category list in app/categories/page.tsx"
Task: "Build the category detail page in app/categories/[categoryId]/page.tsx"
Task: "Save an owning seller's listing category in lib/dal/listings.ts"
```

## Parallel Example: User Story 2

```bash
# Specification reads and listing persistence can start together:
Task: "Load Category.specificationDefinitions in lib/dal/categories.ts"
Task: "Save trimmed Listing.specifications in lib/dal/listings.ts"
```

## Parallel Example: User Story 3

```bash
# Admin expansion DAL and refusal checks share lib/dal/categories.ts, so run them in order:
Task: "Implement admin-only Phase 2 inserts in lib/dal/categories.ts"
Task: "Add the Phase 2 expansion Server Action in app/actions/categories.ts"
Task: "Build the admin catalog page in app/admin/categories/page.tsx"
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
2. Once Foundational is done, implement User Story 1 first because later stories need category assignment
3. After User Story 1:
   - Developer A: User Story 2
   - Developer B: User Story 3 browse and admin expansion, then listing assignment after User Story 2

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group only when asked
- Stop at any checkpoint to validate story independently
- Constrained field rules live in `specs/003-category-hierarchy/data-model.md`; tasks cite those fields instead of restating the rules
