# UI Routes: Seller Listings

These routes are the user-facing contract for this feature.

## `GET /sign-in`

- Who: anyone
- Purpose: let a seeded seller start a session
- Success: seller is signed in and can open seller listing screens
- Failure: invalid credentials show a plain-language error and create no
  session

## `GET /seller/listings`

- Who: signed-in seller
- Purpose: list the current seller's drafts and published listings
- Refusal: visitors are sent to sign-in

## `GET /seller/listings/new`

- Who: signed-in seller
- Purpose: create a listing
- Actions: save draft, add photo, publish when complete

## `GET /seller/listings/[listingId]/edit`

- Who: owning seller only
- Purpose: edit title, description, price, availability, and photos
- Refusal: another seller or a visitor cannot open the editor or see draft
  fields

## `GET /listings/[listingId]`

- Who: anyone, with visibility rules
- Published: shows owner display name, title, description, price,
  availability, and photos
- Draft: only the owning seller may view it; everyone else is refused
- Missing listing: not found

## Shared UI rules

- Create, edit, and publish screens work on desktop and mobile viewports
- Controls are keyboard reachable and have readable labels
- Photos that convey the goods have text alternatives
- Errors keep previously saved values and explain what to fix
