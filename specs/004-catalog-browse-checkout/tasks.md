# Tasks: Catalog Browse and Checkout

**Input**: Design documents from `/specs/004-catalog-browse-checkout/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Not requested in the feature specification. Validate with `quickstart.md`, `npm run lint`, and `npm run build`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single Next.js app at repository root: `app/`, `lib/`, `data/`
- Paths below follow `specs/004-catalog-browse-checkout/plan.md`
- Constrained fields are defined in `specs/004-catalog-browse-checkout/data-model.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add catalog browse, checkout, and payment routes on the existing Next.js app

- [ ] T001 Create `app/catalog/`, `app/listings/[listingId]/checkout/`, `lib/dal/orders.ts`, `lib/dal/payments.ts`, and `app/actions/orders.ts` per `specs/004-catalog-browse-checkout/plan.md`
- [ ] T002 [P] Add non-secret placeholders for `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` in `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Dual pricing columns, order and payment tables, WhatsApp number, and catalog reads that every story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 Add dual pricing, order, payment, and WhatsApp types in `lib/types.ts` for `Listing.wholesalePrice`, `Listing.wholesaleMinQuantity`, `ShopProfile.whatsappNumber`, `Order.id`, `Order.listingId`, `Order.sellerId`, `Order.quantity`, `Order.priceTier`, `Order.unitPrice`, `Order.total`, `Order.status`, `Order.createdAt`, `Payment.id`, `Payment.orderId`, `Payment.amount`, `Payment.outcome`, `Payment.paidAt` from `data-model.md`
- [ ] T004 Add `wholesale_price` and `wholesale_min_quantity` columns to `listings`, `whatsapp_number` column to `shop_profiles`, and new `orders` and `payments` tables in `lib/db/schema.ts` from `data-model.md`
- [ ] T005 Upgrade existing SQLite in `lib/db/client.ts` so missing listing dual-pricing columns, `shop_profiles.whatsapp_number`, and `orders`/`payments` tables are added on startup
- [ ] T006 Implement active listing catalog reads with category-descendant inclusion in `lib/dal/listings.ts` for `Listing.id`, `Listing.ownerId`, `Listing.title`, `Listing.price`, `Listing.wholesalePrice`, `Listing.wholesaleMinQuantity`, `Listing.availability`, `Listing.status`, `Listing.categoryId` from `data-model.md`
- [ ] T007 Implement order create and payment record helpers in `lib/dal/orders.ts` and `lib/dal/payments.ts` for `Order` and `Payment` attributes from `data-model.md`
- [ ] T008 [P] Add a Catalog link in `app/components/site-header.tsx` and `app/page.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin


## Phase 3: User Story 1 - Browse active listings by category (Priority: P1) 🎯 MVP

**Goal**: A visitor browses active product listings and narrows them by the category hierarchy. Choosing a category shows active listings in that category and its child categories. Drafts, unavailable listings, and listings outside the chosen category stay hidden.

**Independent Test**: Publish available listings in two different categories, open the catalog, filter by one parent category, and confirm only matching active listings appear. Confirm a draft and an unavailable listing do not appear.

### Implementation for User Story 1

- [ ] T009 [US1] Build the catalog browse page in `app/catalog/page.tsx` per `specs/004-catalog-browse-checkout/contracts/ui-routes.md` showing every active listing with a link to open it
- [ ] T010 [US1] Build the category-filtered catalog page in `app/catalog/[categoryId]/page.tsx` showing active listings in that category and its children, with an empty-state message when none match
- [ ] T011 [US1] Implement active listing reads filtered by category including descendants in `lib/dal/listings.ts`, refusing drafts, unpublished, and unavailable listings
- [ ] T012 [US1] Refuse visitor access to draft and unavailable listings on `app/listings/[listingId]/page.tsx` and `app/catalog/[categoryId]/page.tsx`
- [ ] T013 [US1] Show "no active listings match" message when a category filter returns zero results
- [ ] T014 [US1] Make category browse and filter controls keyboard reachable, labeled, and usable on desktop and mobile in `app/catalog/page.tsx` and `app/catalog/[categoryId]/page.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

## Phase 4: User Story 2 - View retail and wholesale pricing (Priority: P2)

**Goal**: A visitor sees two price tiers on an active listing: a retail price for ordinary quantities, and a wholesale price that applies from a stated minimum order quantity. A signed-in seller sets those three values on a listing they own.

**Independent Test**: Sign in as a seller, save a retail price, wholesale price, and wholesale minimum quantity on an owned listing, then open the listing as a visitor and confirm both tiers and the minimum quantity are shown. Confirm a quantity below the minimum uses the retail price and a quantity at or above the minimum uses the wholesale price.

### Implementation for User Story 2

- [ ] T015 [US2] Implement dual pricing save and validation in `lib/dal/listings.ts` for `Listing.wholesalePrice`, `Listing.wholesaleMinQuantity`, enforcing prices greater than zero, wholesale price lower than retail, and minimum quantity a whole number of at least 2
- [ ] T016 [US2] Extend listing save and publish in `app/actions/listings.ts` to accept `wholesalePrice` and `wholesaleMinQuantity` per `specs/004-catalog-browse-checkout/contracts/listing-actions.md`
- [ ] T017 [US2] Add wholesale price and wholesale minimum quantity fields to `app/components/listing-form.tsx` with validation errors
- [ ] T018 [US2] Show the retail price, wholesale price, and wholesale minimum quantity on `app/listings/[listingId]/page.tsx` for active listings
- [ ] T019 [US2] Refuse missing or invalid dual pricing on save and publish per FR-005 and FR-006 in `lib/dal/listings.ts` and `app/actions/listings.ts`
- [ ] T020 [US2] Refuse price changes by someone who does not own the listing per FR-015 in `lib/dal/listings.ts` and `app/actions/listings.ts`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently



## Phase 5: User Story 3 - Pay with Paystack or order on WhatsApp (Priority: P3)

**Goal**: From an active listing, a visitor can start a Paystack checkout for the chosen quantity and price tier, or open a WhatsApp order message that is already filled with the listing, quantity, price tier, and total.

**Independent Test**: Open an active listing, start Paystack checkout for a valid quantity, and confirm the charged amount matches the chosen tier and quantity. From the same listing, open the WhatsApp order link and confirm the message already names the listing, quantity, tier, and total. Confirm an unavailable listing offers neither action.

### Implementation for User Story 3

- [ ] T021 [US3] Implement order creation and payment recording in `lib/dal/orders.ts` and `lib/dal/payments.ts` for checkout total, price tier, quantity, and payment outcome
- [ ] T022 [US3] Add the start-checkout Server Action in `app/actions/orders.ts` per `specs/004-catalog-browse-checkout/contracts/listing-actions.md`, refusing drafts, unavailable listings, missing dual pricing, and invalid quantities
- [ ] T023 [US3] Build the checkout page in `app/listings/[listingId]/checkout/page.tsx` showing the chosen tier, unit price, quantity, and total, and initiating Paystack checkout
- [ ] T024 [US3] Build the pre-filled WhatsApp order link on `app/listings/[listingId]/page.tsx` including listing title, quantity, price tier, unit price, and total, using the vendor's WhatsApp number
- [ ] T025 [US3] Refuse checkout and WhatsApp ordering for drafts, unavailable listings, listings without valid dual pricing, and invalid quantities per FR-014
- [ ] T026 [US3] Implement seller WhatsApp number save on their shop profile in `lib/dal/shops.ts` for `ShopProfile.whatsappNumber`
- [ ] T027 [US3] Add the WhatsApp number save Server Action in `app/actions/shops.ts` per `specs/004-catalog-browse-checkout/contracts/shop-actions.md`
- [ ] T028 [US3] Add the WhatsApp number field to `app/seller/shop/page.tsx` per `specs/004-catalog-browse-checkout/contracts/ui-routes.md`
- [ ] T029 [US3] Make checkout and WhatsApp order controls keyboard reachable, labeled, and usable on desktop and mobile in `app/listings/[listingId]/checkout/page.tsx` and `app/listings/[listingId]/page.tsx`


**Checkpoint**: All user stories should now be independently functional

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Revalidation, navigation, and the done gate

- [ ] T030 Revalidate `/catalog`, `/catalog/[categoryId]`, `/listings/[listingId]`, and checkout paths after pricing, order, and payment changes in `app/actions/listings.ts`, `app/actions/orders.ts`, and `app/actions/shops.ts`
- [ ] T031 [P] Link catalog from `app/page.tsx` and `app/components/site-header.tsx`
- [ ] T032 Run `specs/004-catalog-browse-checkout/quickstart.md` scenarios against the running app
- [ ] T033 Run `npm run lint` and `npm run build` from the repository root

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - Sequential priority order is P1 → P2 → P3
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Needs dual pricing columns from foundation
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Needs active listings and dual pricing from US1 and US2

### Within Each User Story

- Models and DAL before services
- Services before pages and actions
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- T002 can run in parallel with T001
- T008 can run in parallel with T006 and T007 after types exist
- T009 and T010 can proceed after T011
- T017 and T018 can run in parallel during US2
- T023 and T024 can run in parallel during US3
- T031 can run in parallel with T030

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently with quickstart scenarios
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
2. Once Foundational is done, implement User Story 1 first because later stories need active listings and dual pricing
3. After User Story 1:
   - Developer A: User Story 2
   - Developer B: User Story 3 checkout and WhatsApp, then vendor WhatsApp number after US2

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group only when asked
- Stop at any checkpoint to validate story independently
- Constrained field rules live in `specs/004-catalog-browse-checkout/data-model.md`; tasks cite those fields instead of restating the rules
