# UI Routes: Vendor Shop Profiles

## `GET /sign-in`

- Who: anyone
- Purpose: let a seeded vendor or admin start a session
- Success: vendor session or admin session is created
- Failure: invalid credentials show a plain-language error and create no
  session

## `GET /seller/shop`

- Who: signed-in vendor
- Purpose: create or edit the vendor's own shop profile
- Fields: plaza name, shop number, market zone
- Refusal: visitors are sent to sign-in; admins cannot use this vendor form
- Note: this screen has no verification control

## `GET /shops/[vendorId]`

- Who: anyone
- Purpose: show vendor name, plaza name, shop number, and zone
- Verified: also shows the verification badge
- Unverified: no badge
- Missing profile: not available

## `GET /admin/shops`

- Who: signed-in admin
- Purpose: list shop profiles and toggle verification
- Refusal: visitors and vendors are refused

## Shared UI rules

- Profile and verification screens work on desktop and mobile viewports
- Controls are keyboard reachable and have readable labels
- The verification badge has a readable label
- Errors keep previously saved values and explain what to fix
