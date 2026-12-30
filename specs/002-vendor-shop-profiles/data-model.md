# Data Model: Vendor Shop Profiles

## Vendor

An existing signed-in seller. In this feature a vendor may own one shop
profile.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier. Same identity as the current seller account |
| displayName | Required. Shown on the shop profile |

Relationships: one vendor owns at most one shop profile.

## Admin

A signed-in operator who can change shop verification.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| displayName | Required |
| email | Required. Unique among admins |
| passwordHash | Required. Never sent to the browser |

Relationships: an admin is not a vendor. Admin accounts cannot own shop
profiles.

## Shop Profile

A vendor's physical market stall.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| vendorId | Required. Unique. References Vendor. Set at create. Never changed by another vendor |
| plazaName | Required. Trimmed. Whitespace-only is empty |
| shopNumber | Required. Trimmed. Whitespace-only is empty |
| zone | Required. `Trade Fair` or `Balogun` |
| verificationStatus | `unverified` or `verified`. New profiles start `unverified` |
| createdAt | Set at create |
| updatedAt | Set on every successful profile save or verification change |

Relationships: belongs to one vendor.

### Validation

- Plaza name, shop number, and zone are required to save
- Zone values other than Trade Fair or Balogun are rejected
- A vendor cannot create a second profile

### Verification

- Only an admin may change `verificationStatus`
- Vendor profile saves must ignore any submitted verification value
- Editing plaza, shop number, or zone does not change verification
- `verified` shows the verification badge; `unverified` hides it

## Session

Request identity for the current visitor.

| Field | Rules |
| --- | --- |
| vendorId | Present only when a vendor is signed in |
| adminId | Present only when an admin is signed in |

A session must not contain both `vendorId` and `adminId`. A missing or invalid
session is a visitor. Visitors cannot create profiles or change verification.

## Verification Badge

A display state derived from `ShopProfile.verificationStatus`.

| Field | Rules |
| --- | --- |
| visible | True only when verification status is `verified` |
| label | Readable text such as "Verified shop" |
