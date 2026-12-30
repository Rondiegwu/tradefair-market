# Feature Specification: Category Hierarchy

**Feature Branch**: `003-category-hierarchy`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "categories must support a self-referencing parent id hierarchy for expanding from Cosmetics in Phase 1 to Fabrics, Fashion, and Electronics in Phase 2, and include a JSONB specifications column for dynamic product attributes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and assign nested categories (Priority: P1)

A visitor browses marketplace categories as a tree. Phase 1 starts with
Cosmetics and its child categories. A signed-in seller assigns a listing to one
category in that tree. The listing then shows the chosen category and its
parent path.

**Why this priority**: Categories are how buyers find goods and how sellers
place an offer in the catalog. Without a parent-child tree, the marketplace
cannot start with Cosmetics and later grow into more departments.

**Independent Test**: Open the catalog and confirm Cosmetics appears with at
least one child category. Sign in as a seller, assign a listing to a Cosmetics
child category, and confirm the listing shows that category and its parent.

**Acceptance Scenarios**:

1. **Given** the Phase 1 catalog, **When** a visitor opens categories, **Then**
   they see Cosmetics as a top-level category and can open its child
   categories.
2. **Given** a signed-in seller editing their own listing, **When** they choose
   a Cosmetics child category and save, **Then** the listing is stored in that
   category and shows the path from Cosmetics to the chosen category.
3. **Given** a visitor viewing a categorized listing, **When** they open the
   listing, **Then** they see the assigned category and its parent path.
4. **Given** a signed-in seller, **When** they try to assign a listing to a
   category that does not exist, **Then** the assignment is refused and the
   previous category stays unchanged.
5. **Given** a visitor or seller on a desktop or mobile screen, **When** they
   browse or assign categories using the keyboard or on-screen controls,
   **Then** they can complete the flow and every control has a readable label.

---

### User Story 2 - Record dynamic product specifications (Priority: P2)

A signed-in seller records product specifications that belong to the listing's
category. Different categories can ask for different attributes. Visitors see
those specifications on the published listing.

**Why this priority**: Cosmetics, and later other departments, do not share
one fixed set of product details. Dynamic specifications let each category
describe goods accurately without changing the core listing fields.

**Independent Test**: Assign a listing to a category that defines
specifications, save those values, publish or view the listing, and confirm
the saved specifications appear. Change the category and confirm the listing
asks for the new category's specifications.

**Acceptance Scenarios**:

1. **Given** a signed-in seller whose listing is in a category with defined
   specifications, **When** they enter those specification values and save,
   **Then** the listing keeps those named values.
2. **Given** a published listing with saved specifications, **When** a visitor
   opens it, **Then** they see each specification name and value.
3. **Given** a signed-in seller, **When** they change the listing to a
   category with a different specification set and save, **Then** the listing
   uses the new category's specifications and does not keep values that do
   not belong to the new category.
4. **Given** a signed-in seller, **When** they leave a required specification
   empty and try to publish, **Then** publishing is refused and the seller is
   told which specification is missing.
5. **Given** a signed-in seller, **When** they try to save specifications on
   another seller's listing, **Then** the change is refused and the original
   specifications stay unchanged.

---

### User Story 3 - Expand the catalog in Phase 2 (Priority: P3)

An admin adds Fabrics, Fashion, and Electronics as new top-level categories,
each able to have child categories and its own specifications. Cosmetics
listings and categories remain available after the expansion.

**Why this priority**: The catalog must grow from Cosmetics to more
departments without rebuilding the category model or losing Phase 1 offers.

**Independent Test**: Confirm Phase 1 Cosmetics browsing still works, then add
Fabrics, Fashion, and Electronics with at least one child each, assign a
listing to one of those new categories, and confirm Cosmetics listings are
unchanged.

**Acceptance Scenarios**:

1. **Given** a Phase 1 catalog with Cosmetics, **When** an admin adds Fabrics,
   Fashion, and Electronics as top-level categories, **Then** visitors can
   browse those departments and Cosmetics remains available.
2. **Given** a new Phase 2 category with child categories, **When** a visitor
   opens that department, **Then** they can move from the top-level category
   into its children.
3. **Given** a signed-in seller, **When** they assign a listing to a Phase 2
   category and save that category's specifications, **Then** the listing
   shows the new category path and specifications.
4. **Given** existing Cosmetics listings, **When** Phase 2 categories are
   added, **Then** those Cosmetics listings keep their category and
   specifications.
5. **Given** a signed-in seller or visitor who is not an admin, **When** they
   try to add a top-level category, **Then** the change is refused and the
   catalog stays unchanged.

---

### Edge Cases

- What happens when a category is given itself or one of its descendants as
  parent? The change is refused and the existing tree stays unchanged.
- What happens when a parent category is removed while it still has children
  or listings? Removal is refused until those children and listings are moved
  or removed.
- What happens when a listing has no category? It may remain a draft, but it
  cannot be published until a category is chosen.
- What happens when a specification value is only spaces? It is treated as
  empty.
- What happens when two category updates overlap? The catalog shows the last
  successfully saved tree.
- What happens when a seller submits specification names that the category
  does not define? Those extra names are ignored and are not shown.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The catalog MUST organize categories as a parent-child hierarchy.
- **FR-002**: A category MUST be able to sit at the top level or under exactly
  one parent category.
- **FR-003**: Phase 1 MUST include Cosmetics as a top-level category with
  child categories.
- **FR-004**: The hierarchy MUST allow later addition of Fabrics, Fashion, and
  Electronics as top-level categories with their own children.
- **FR-005**: Visitors MUST be able to browse from a top-level category into
  its child categories.
- **FR-006**: A signed-in seller MUST be able to assign their own listing to
  one existing category.
- **FR-007**: A published listing MUST show its category and the path from the
  top-level category to that category.
- **FR-008**: A listing MUST NOT be published until it has a category.
- **FR-009**: Each category MUST be able to define its own named product
  specifications.
- **FR-010**: A signed-in seller MUST be able to save specification values for
  their own listing according to the listing's category.
- **FR-011**: A published listing MUST show the saved specification names and
  values for its current category.
- **FR-012**: Changing a listing's category MUST replace the specification set
  with the new category's specifications.
- **FR-013**: The system MUST refuse category or specification changes by
  someone who does not own the listing, except that only an admin may add or
  change categories.
- **FR-014**: The system MUST refuse a category parent that would make a
  category its own ancestor.
- **FR-015**: The system MUST tell the user, in plain language, when a
  category or specification save cannot be completed and MUST keep previously
  saved details.
- **FR-016**: Category browsing, assignment, and specification screens MUST be
  usable on desktop and mobile, including keyboard use and readable labels.

### Key Entities

- **Category**: A catalog group for goods. Key attributes: name, optional
  parent category, child categories, and the specifications that listings in
  that category may record.
- **Category path**: The ordered names from the top-level category to the
  listing's assigned category.
- **Listing**: An existing seller offer that belongs to one category and may
  store specification values for that category.
- **Specification**: A named product attribute defined by a category. Key
  attributes: name, whether it is required to publish, and the value saved on
  a listing.
- **Admin**: A signed-in operator who can add and change categories. Distinct
  from seller accounts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can open Cosmetics and reach a child category in under
  30 seconds.
- **SC-002**: A signed-in seller can assign a listing to a category and save
  that category's specifications in under 3 minutes.
- **SC-003**: 100% of published categorized listings show the assigned
  category path and the saved specification values for that category.
- **SC-004**: After Fabrics, Fashion, and Electronics are added, 100% of
  existing Cosmetics listings keep their category and specifications.
- **SC-005**: 100% of attempts by a non-admin to add a top-level category are
  refused, and the catalog remains unchanged.
- **SC-006**: Visitors and sellers can browse categories and save listing
  specifications on both a desktop viewport and a mobile viewport.

## Assumptions

- Phase 1 launches with Cosmetics; Phase 2 adds Fabrics, Fashion, and
  Electronics using the same hierarchy.
- Child category names for each department can be seeded for this feature;
  a full category-management console beyond adding the Phase 2 departments
  and their children is out of scope.
- Each listing belongs to one category.
- Existing listing fields such as title, description, price, availability,
  and photos remain as they are; this feature adds category and
  specifications.
- Draft listings may omit a category; publishing requires one.
- Specification names and whether they are required are defined per category
  and seeded with the catalog.
- Admin accounts from shop verification can be reused; admin registration is
  out of scope.
- Search, maps, payments, and shop-profile changes remain outside this
  feature.
- Standard web session sign-in is sufficient.
- Users have a stable internet connection while browsing or editing catalog
  details.
