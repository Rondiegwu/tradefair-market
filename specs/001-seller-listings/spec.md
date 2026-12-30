# Feature Specification: Seller Listings

**Feature Branch**: `001-seller-listings`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Sellers can create, edit, and publish listings for goods"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and publish a listing (Priority: P1)

A signed-in seller lists goods for sale by entering the offer details and
publishing the listing. After publishing, the listing is visible to other
people on the marketplace and clearly identifies the owning seller.

**Why this priority**: Publishing a listing is the core seller action. Without
it, buyers have nothing to discover or trade.

**Independent Test**: Sign in as a seller, create a complete listing, publish
it, and confirm the published listing shows the seller, title, description,
price, availability, and photos.

**Acceptance Scenarios**:

1. **Given** a signed-in seller with no listings, **When** they enter a title,
   description, price, availability, and at least one photo and publish,
   **Then** the listing is published, owned by that seller, and visible to
   other marketplace visitors.
2. **Given** a signed-in seller, **When** they try to publish with a missing
   title, description, price, availability, or photo, **Then** the listing
   stays unpublished and the seller is told which required details are missing.
3. **Given** a visitor who is not signed in, **When** they try to create or
   publish a listing, **Then** they are refused and no listing is created.
4. **Given** a signed-in seller on a desktop or mobile screen, **When** they
   create and publish a listing using the keyboard or on-screen controls,
   **Then** they can complete the flow and every control and photo has a
   readable label.

---

### User Story 2 - Edit an owned listing (Priority: P2)

A signed-in seller updates a listing they own, whether it is still a draft or
already published. Saved changes appear on that listing. A seller cannot change
another seller's listing.

**Why this priority**: Offers change. Sellers must be able to correct price,
availability, description, and photos after the listing exists.

**Independent Test**: Create a listing as seller A, edit its price and
availability, confirm the new values, then sign in as seller B and confirm
seller B cannot save changes to seller A's listing.

**Acceptance Scenarios**:

1. **Given** a signed-in seller viewing their own draft listing, **When** they
   change the title, description, price, availability, or photos and save,
   **Then** the draft shows the updated details and remains unpublished.
2. **Given** a signed-in seller viewing their own published listing, **When**
   they change the price and save, **Then** visitors see the updated price on
   that published listing.
3. **Given** a signed-in seller, **When** they try to edit a listing owned by
   another seller, **Then** the change is refused and the original listing
   stays unchanged.

---

### User Story 3 - Save and resume a draft (Priority: P3)

A signed-in seller can save an incomplete listing as a draft, leave, and return
later to finish and publish it. Drafts are visible only to the owning seller.

**Why this priority**: Sellers often gather photos and details over more than
one sitting. Drafts prevent lost work without putting incomplete offers on the
market.

**Independent Test**: Save a draft with only a title, sign out and back in,
open the draft, complete the required details, and publish.

**Acceptance Scenarios**:

1. **Given** a signed-in seller, **When** they save a listing without
   publishing, **Then** the listing is stored as a draft owned by that seller
   and is not visible to other visitors.
2. **Given** a seller with a saved draft, **When** they reopen it, complete
   every required publish detail, and publish, **Then** the draft becomes a
   published listing visible to other visitors.
3. **Given** a visitor or a different seller, **When** they try to open
   another seller's draft, **Then** they are refused and the draft details are
   not shown.

---

### Edge Cases

- What happens when a seller publishes with a price of zero or a negative
  price? The listing stays unpublished and the seller is told the price must
  be greater than zero.
- What happens when a seller marks availability as unavailable and publishes?
  The listing may be published, and it must show that the goods are not
  currently available.
- What happens when a seller uploads a photo that cannot be used? The photo is
  rejected, previously saved listing details remain, and the seller is told
  the photo could not be added.
- What happens when two save attempts overlap on the same listing? The seller
  sees the last successfully saved version and is not shown a mixed or blank
  listing.
- What happens when a signed-in buyer who is not the owner tries to publish or
  edit the listing? The action is refused and the listing is unchanged.
- What happens when required text is only spaces? The listing is treated as
  missing that detail and cannot be published.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow only signed-in sellers to create listings.
- **FR-002**: The system MUST record the creating seller as the listing owner
  and MUST NOT allow anonymous or unowned listings.
- **FR-003**: Sellers MUST be able to save a listing as a draft before it is
  published.
- **FR-004**: A draft listing MUST be visible only to its owning seller.
- **FR-005**: Sellers MUST be able to edit the title, description, price,
  availability, and photos of a listing they own.
- **FR-006**: The system MUST refuse any create, edit, or publish attempt by
  someone who does not own the listing.
- **FR-007**: The system MUST require a title, description, price greater than
  zero, availability, and at least one photo before a listing can be published.
- **FR-008**: Sellers MUST be able to publish a complete listing they own.
- **FR-009**: A published listing MUST be visible to other marketplace visitors
  and MUST show the owning seller, title, description, price, availability, and
  photos as submitted by the seller.
- **FR-010**: Published listing details MUST match the seller's latest saved
  offer.
- **FR-011**: The system MUST tell the seller, in plain language, when a save
  or publish cannot be completed and MUST keep previously saved details.
- **FR-012**: Listing create, edit, and publish screens MUST be usable on
  desktop and mobile, including keyboard use and readable labels for controls
  and photos.

### Key Entities

- **Seller**: A signed-in marketplace user who owns listings. Key attributes:
  identity shown on published listings.
- **Listing**: A seller's offer of goods. Key attributes: owner, title,
  description, price, availability, photos, and status (draft or published).
- **Listing photo**: An image of the goods that belongs to one listing and is
  shown with that listing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in seller can create and publish a complete listing in
  under 5 minutes.
- **SC-002**: 90% of sellers can publish a complete listing on the first
  attempt without help.
- **SC-003**: After a seller saves an edit to a published listing, visitors
  see the updated details on the next view of that listing.
- **SC-004**: 100% of attempts by a non-owner to edit or publish another
  seller's listing are refused, and the listing remains unchanged.
- **SC-005**: Draft listings remain hidden from other visitors in 100% of
  checks.
- **SC-006**: Sellers can complete create, edit, and publish on both a desktop
  viewport and a mobile viewport.

## Assumptions

- Sellers already have accounts and can sign in; account registration is out of
  scope for this feature.
- Publishing makes a listing live immediately. Pre-publication operator review
  is out of scope.
- Buyer search, browsing catalogs, checkout, and payments are out of scope.
  This feature only needs a published listing to be viewable so publishing can
  be confirmed.
- Unpublishing and deleting listings are out of scope.
- Reporting listings or sellers is out of scope for this feature; published
  listings remain subject to later trust and safety review.
- The marketplace uses one currency for all listing prices.
- Availability is a seller-declared state: available or unavailable.
- A listing may have more than one photo; one photo is enough to publish.
- Standard web session sign-in is sufficient; no additional identity method is
  required for this feature.
- Users have a stable internet connection while creating, editing, and
  publishing listings.
