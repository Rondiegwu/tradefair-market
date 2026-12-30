# Quickstart: Category Hierarchy

Validate category browsing, listing assignment, dynamic specifications, and
Phase 2 expansion.

## Prerequisites

- Node.js 20
- Dependencies installed with `npm install`
- Environment values for the session secret, seeded seller passwords, and the
  seeded admin password, stored outside version control

See [data-model.md](./data-model.md) for field rules and
[contracts/](./contracts/) for routes and actions.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Seeded accounts used by these checks:

- Seller A: assigns categories and specifications on owned listings
- Seller B: used to prove a seller cannot change another seller's listing
- Admin: used to add Phase 2 departments

## Validation scenarios

### 1. Browse Phase 1 Cosmetics

1. Open categories as a visitor.
2. Open Cosmetics, then a child category.

Expected: Cosmetics is a top-level category and its children are reachable in
under 30 seconds.

### 2. Assign a listing category

1. Sign in as Seller A.
2. Create or edit a listing, choose a Cosmetics child category, and save.
3. Open the listing.

Expected: the listing shows the path from Cosmetics to the chosen category.

### 3. Save and show specifications

1. As Seller A, fill the chosen category's specifications and save.
2. Publish if the listing is still a draft.
3. Open the published listing as a visitor.

Expected: visitors see each specification name and value. Completing category
and specification save takes under 3 minutes.

### 4. Category change replaces specifications

1. As Seller A, change the listing to a category with a different
   specification set and save.

Expected: the form and listing use the new category's specifications. Values
that do not belong to the new category are gone.

### 5. Publish validation

1. As Seller A, try to publish with no category, or with a required
   specification left empty or whitespace-only.

Expected: the listing stays unpublished and the seller is told what is
missing.

### 6. Ownership and unknown category

1. Sign in as Seller B and try to change Seller A's listing category or
   specifications.
2. As Seller A, try to assign a category that does not exist.

Expected: unauthorized or invalid changes are refused and prior details
remain.

### 7. Phase 2 expansion

1. Confirm Cosmetics browsing still works.
2. Sign in as Admin and add Fabrics, Fashion, and Electronics.
3. Open each new department and one child.
4. Assign a listing to a Phase 2 category and save its specifications.
5. Re-open a Cosmetics listing.

Expected: the new departments are browsable, Cosmetics listings keep their
category and specifications, and a seller or visitor cannot add departments.

### 8. Desktop, mobile, and keyboard

1. Repeat category browse and specification save at a desktop width and a
   mobile width.
2. Complete the forms with the keyboard.

Expected: the flows work in both viewports, and controls have readable
labels.

## Done gate

```bash
npm run lint
npm run build
```

Both commands must pass, and the scenarios above must match
[spec.md](./spec.md).
