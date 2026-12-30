# Feature Specification: Catalog Browse and Checkout

**Feature Branch**: `004-catalog-browse-checkout`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "visitors can browse active product listings filtered by the category hierarchy, view dual pricing tiers (retail and wholesale MOQ), and access both direct Paystack checkout and pre-filled WhatsApp order links."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse active listings by category (Priority: P1)

A visitor browses active product listings and narrows them by the category
hierarchy. Active means the listing is published and the goods are marked
available. Choosing a category shows active listings in that category and in
its child categories. Drafts, unavailable listings, and listings outside the
chosen category stay hidden.

**Why this priority**: Buyers cannot trade until they can find live offers in
the catalog tree that already exists.

**Independent Test**: Publish available listings in two different categories,
open the catalog, filter by one parent category, and confirm only matching
active listings appear. Confirm a draft and an unavailable listing do not
appear.

**Acceptance Scenarios**:

1. **Given** active listings in more than one category, **When** a visitor
   opens the listing browse view with no category chosen, **Then** they see
   every active listing and can open a listing from that view.
2. **Given** active listings in a parent category and in its child categories,
   **When** a visitor filters by the parent category, **Then** they see the
   active listings in that parent and in its children, and they do not see
   listings from other branches.
3. **Given** a draft listing or a published listing marked unavailable,
   **When** a visitor browses listings, **Then** those listings are not shown.
4. **Given** a category with no active listings, **When** a visitor filters by
   that category, **Then** they are told that no active listings match.
5. **Given** a visitor on a desktop or mobile screen, **When** they browse and
   filter listings using the keyboard or on-screen controls, **Then** they can
   complete the flow and every control has a readable label.

---

### User Story 2 - View retail and wholesale pricing (Priority: P2)

A visitor sees two price tiers on an active listing: a retail price for
ordinary quantities, and a wholesale price that applies from a stated minimum
order quantity. A signed-in seller sets those three values on a listing they
own. A listing cannot be treated as ready for checkout until retail price,
wholesale price, and wholesale minimum quantity are present and valid.

**Why this priority**: Trade Fair and Balogun buyers often buy one unit or a
bulk lot. Showing both tiers is required before checkout can charge the right
amount.

**Independent Test**: Sign in as a seller, save a retail price, wholesale
price, and wholesale minimum quantity on an owned listing, then open the
listing as a visitor and confirm both tiers and the minimum quantity are
shown. Confirm a quantity below the minimum uses the retail price and a
quantity at or above the minimum uses the wholesale price.

**Acceptance Scenarios**:

1. **Given** a signed-in seller editing their own listing, **When** they save
   a retail price, a wholesale price, and a wholesale minimum quantity,
   **Then** the listing stores those values.
2. **Given** an active listing with both price tiers, **When** a visitor opens
   the listing, **Then** they see the retail price, the wholesale price, and
   the wholesale minimum quantity.
3. **Given** an active listing, **When** a visitor chooses a quantity below
   the wholesale minimum, **Then** the order uses the retail price for each
   unit.
4. **Given** an active listing, **When** a visitor chooses a quantity equal to
   or greater than the wholesale minimum, **Then** the order uses the
   wholesale price for each unit.
5. **Given** a signed-in seller, **When** they try to save a missing price, a
   price that is not greater than zero, a wholesale minimum below 2, or a
   wholesale price that is not lower than the retail price, **Then** the save
   is refused and the previous prices stay unchanged.
6. **Given** a signed-in seller, **When** they try to change prices on another
   seller's listing, **Then** the change is refused and the original prices
   stay unchanged.

---

### User Story 3 - Pay with Paystack or order on WhatsApp (Priority: P3)

From an active listing, a visitor can start a Paystack checkout for the chosen
quantity and price tier, or open a WhatsApp order message that is already
filled with the listing, quantity, price tier, and total. Paystack checkout
records the payment outcome. A failed or cancelled payment does not mark the
order as paid. WhatsApp opens a conversation with the selling vendor using
the vendor's saved WhatsApp number.

**Why this priority**: After a buyer finds goods and sees the price, they need
a direct way to pay or to place the order with the vendor.

**Independent Test**: Open an active listing, start Paystack checkout for a
valid quantity, and confirm the charged amount matches the chosen tier and
quantity. From the same listing, open the WhatsApp order link and confirm the
message already names the listing, quantity, tier, and total. Confirm an
unavailable listing offers neither action.

**Acceptance Scenarios**:

1. **Given** an active listing with valid dual pricing, **When** a visitor
   chooses a quantity and starts Paystack checkout, **Then** checkout uses the
   matching price tier and the total for that quantity, and a successful
   payment is recorded as paid for that listing and seller.
2. **Given** a Paystack checkout in progress, **When** payment fails or the
   visitor cancels, **Then** the visitor is told the payment did not complete,
   the order is not marked paid, and they can try again.
3. **Given** an active listing whose seller has a WhatsApp number, **When** a
   visitor chooses a quantity and opens the WhatsApp order link, **Then**
   WhatsApp opens with a message that already includes the listing title,
   quantity, price tier, unit price, and total.
4. **Given** a listing that is a draft, unavailable, or missing dual pricing,
   **When** a visitor tries to start Paystack checkout or open a WhatsApp
   order, **Then** the action is refused.
5. **Given** a seller with no WhatsApp number, **When** a visitor views that
   seller's active listing, **Then** Paystack checkout remains available and
   the WhatsApp order action is unavailable with a plain-language reason.
6. **Given** a visitor on a desktop or mobile screen, **When** they start
   checkout or open the WhatsApp order using the keyboard or on-screen
   controls, **Then** they can complete the flow and every control has a
   readable label.

---

### Edge Cases

- What happens when a visitor filters by a category that does not exist? They
  are told the category is not available, and no unrelated listings are shown
  as if they matched.
- What happens when a listing becomes unavailable after a visitor opened it?
  Checkout and WhatsApp ordering are refused, and the visitor is told the
  goods are not currently available.
- What happens when quantity is missing, zero, negative, or not a whole
  number? Checkout and WhatsApp ordering are refused until a whole quantity of
  at least 1 is chosen.
- What happens when Paystack reports success more than once for the same
  checkout? The payment is recorded once and the visitor is not charged a
  second time by the marketplace for that same checkout.
- What happens when the seller changes prices while a visitor is checking out?
  Checkout uses the prices confirmed at the start of that checkout, or it
  stops and asks the visitor to review the updated prices before paying.
- What happens when the WhatsApp number is present but not usable? The
  WhatsApp order action is unavailable and the visitor is told the vendor
  cannot be reached on WhatsApp.
- What happens when two visitors check out the same listing at the same time?
  Each checkout is recorded separately; this feature does not reserve stock
  counts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Visitors MUST be able to browse active listings. An active
  listing is published and marked available.
- **FR-002**: Visitors MUST be able to filter active listings by a category in
  the existing category hierarchy.
- **FR-003**: Filtering by a category MUST include active listings in that
  category and in its child categories.
- **FR-004**: Draft listings and unavailable listings MUST NOT appear in the
  visitor browse results.
- **FR-005**: A signed-in seller MUST be able to save a retail price, a
  wholesale price, and a wholesale minimum quantity on a listing they own.
- **FR-006**: Retail price and wholesale price MUST each be greater than zero.
  The wholesale price MUST be lower than the retail price. The wholesale
  minimum quantity MUST be a whole number of at least 2.
- **FR-007**: An active listing MUST show the retail price, wholesale price,
  and wholesale minimum quantity to visitors.
- **FR-008**: For a chosen quantity below the wholesale minimum, the order
  MUST use the retail price. For a quantity at or above the wholesale minimum,
  the order MUST use the wholesale price.
- **FR-009**: A visitor MUST be able to start Paystack checkout for an active
  listing with valid dual pricing and a valid quantity.
- **FR-010**: Paystack checkout MUST charge the total for the chosen quantity
  and matching price tier, MUST record a successful payment, and MUST NOT mark
  a failed or cancelled payment as paid.
- **FR-011**: A payment error MUST be shown to the visitor in plain language
  and MUST leave the visitor able to retry.
- **FR-012**: A visitor MUST be able to open a pre-filled WhatsApp order link
  for an active listing when the selling vendor has a usable WhatsApp number.
- **FR-013**: The WhatsApp order message MUST already include the listing
  title, quantity, price tier, unit price, and total.
- **FR-014**: Checkout and WhatsApp ordering MUST be refused for drafts,
  unavailable listings, listings without valid dual pricing, and invalid
  quantities.
- **FR-015**: The system MUST refuse price changes by someone who does not own
  the listing.
- **FR-016**: Browse, pricing, checkout, and WhatsApp order screens MUST be
  usable on desktop and mobile, including keyboard use and readable labels.
- **FR-017**: A signed-in seller MUST be able to save a WhatsApp number used
  for order links on their own shop or account.

### Key Entities

- **Listing**: An existing seller offer. For this feature it also has retail
  price, wholesale price, wholesale minimum quantity, availability, publish
  status, and category.
- **Price tier**: Retail or wholesale. Wholesale applies only when quantity
  meets the listing's wholesale minimum.
- **Order checkout**: A visitor's attempt to buy a chosen quantity of one
  listing. Key attributes: listing, seller, quantity, price tier, total,
  payment outcome.
- **Payment record**: The recorded result of a Paystack checkout. Key
  attributes: checkout, amount, outcome, and time.
- **WhatsApp order link**: A pre-filled message to the selling vendor for a
  chosen listing, quantity, and total.
- **Vendor WhatsApp number**: The number used to open that vendor's WhatsApp
  order conversation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can open browse, filter by a category, and open a
  matching active listing in under 30 seconds.
- **SC-002**: 100% of browse results for a category filter are active listings
  in that category or its children.
- **SC-003**: 100% of draft and unavailable listings stay hidden from visitor
  browse results.
- **SC-004**: A visitor can see both price tiers and the wholesale minimum on
  an active listing without signing in.
- **SC-005**: For a chosen quantity, 100% of checkout totals match the retail
  or wholesale rule for that listing.
- **SC-006**: A visitor can start Paystack checkout or open a pre-filled
  WhatsApp order from an active listing in under 2 minutes.
- **SC-007**: 100% of failed or cancelled Paystack checkouts remain unpaid and
  show a recoverable error.
- **SC-008**: Visitors can browse, view dual pricing, and start checkout or a
  WhatsApp order on both a desktop viewport and a mobile viewport.

## Assumptions

- Category hierarchy, listing publish, availability, shop profiles, and seller
  sign-in from earlier features are already in place and are reused.
- Existing listings that have only one price treat that price as the retail
  price until the seller saves dual pricing. Those listings cannot be checked
  out or ordered on WhatsApp until wholesale price and minimum quantity are
  saved.
- Visitors can browse, check out, and open WhatsApp orders without creating a
  buyer account.
- The marketplace keeps one currency for listing prices and checkout totals.
- Paystack is the direct online checkout method named for this feature.
  Paystack account setup and secret storage are required for checkout to work,
  but merchant onboarding is outside the visitor journey.
- A successful Paystack payment is recorded against the listing and seller.
  Seller payouts, refunds, and split settlement are out of scope.
- WhatsApp ordering does not take payment on the marketplace; it only opens a
  pre-filled conversation with the vendor.
- Sellers save one WhatsApp number for order links. Collecting that number is
  in scope; a full messaging inbox is out of scope.
- This feature checks out one listing at a time. A multi-listing cart is out
  of scope.
- Stock quantity tracking and reservation are out of scope. Availability
  remains the seller-declared available or unavailable state.
- Search by keyword, maps, reporting, and admin payment review screens are out
  of scope, except that payment outcomes must still be recorded.
- Users have a stable internet connection while browsing or checking out.
