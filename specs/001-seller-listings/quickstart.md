# Quickstart: Seller Listings

Validate create, edit, draft, publish, and ownership flows end to end.

## Prerequisites

- Node.js 20
- Dependencies installed with `npm install`
- Environment values for the session secret and seeded seller passwords,
  stored outside version control

See [data-model.md](./data-model.md) for field rules and
[contracts/](./contracts/) for routes and actions.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Seeded accounts used by these checks:

- Seller A: owns the listings created in the happy path
- Seller B: used to prove a non-owner cannot edit or open drafts

## Validation scenarios

### 1. Create and publish

1. Sign in as Seller A.
2. Create a listing with title, description, price greater than zero,
   availability, and one photo.
3. Publish it.
4. Open the published listing as a visitor.

Expected: the listing shows Seller A's name, title, description, price,
availability, and photo. Completing the flow takes under 5 minutes.

### 2. Publish validation

1. As Seller A, try to publish with a missing title, whitespace-only text, no
   photo, or a price of zero.

Expected: the listing stays unpublished and the seller is told what to fix.

### 3. Draft privacy

1. As Seller A, save a draft with only a title.
2. Sign out and open the draft URL as a visitor.
3. Sign in as Seller B and open the same draft URL.

Expected: the draft is hidden from the visitor and Seller B. Seller A can
reopen it, complete the required details, and publish.

### 4. Edit owned listing

1. As Seller A, change the price of the published listing and save.
2. View the published listing again.

Expected: the new price is shown.

### 5. Ownership refusal

1. Sign in as Seller B.
2. Try to edit or publish Seller A's listing.

Expected: the action is refused and Seller A's listing is unchanged.

### 6. Unsigned refusal

1. Sign out.
2. Try to open the create-listing screen or submit a listing.

Expected: no listing is created.

### 7. Desktop, mobile, and keyboard

1. Repeat create and publish at a desktop width and a mobile width.
2. Complete the form with the keyboard.

Expected: the flow works in both viewports, and controls and photos have
readable labels.

## Done gate

```bash
npm run lint
npm run build
```

Both commands must pass, and the scenarios above must match
[spec.md](./spec.md).
