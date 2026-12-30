# Shop Actions: Vendor Shop Profiles

Mutations run on the server. Each action authenticates the caller and checks
role and ownership before changing data.

## Save shop profile

- Who: signed-in owning vendor
- Input: plaza name, shop number, zone
- Success: profile created unverified, or existing owned profile updated
- Ignored input: any verification field
- Failure: unsigned caller, non-owner, missing fields, or invalid zone; prior
  saved details remain

## Set verification

- Who: signed-in admin
- Input: shop profile id, desired status `verified` or `unverified`
- Success: status saved and badge visibility matches the new status
- Failure: non-admin, missing profile, or invalid status; status unchanged

## Authorization failures

- Vendor or visitor save of another vendor's profile: refused
- Vendor, visitor, or other non-admin verification change: refused
- Failed mutations never change another vendor's profile or verification
