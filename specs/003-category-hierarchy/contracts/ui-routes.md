# UI Routes: Category Hierarchy

## `GET /categories`

- Who: anyone
- Purpose: show top-level categories and links into children
- Phase 1: Cosmetics is present
- Phase 2: Fabrics, Fashion, and Electronics also appear after admin expansion

## `GET /categories/[categoryId]`

- Who: anyone
- Purpose: show the category name, path, child categories, and published
  listings in that category
- Missing category: not available

## `GET /seller/listings/new` and `GET /seller/listings/[listingId]/edit`

- Who: signed-in owning seller
- Purpose: choose a category and enter that category's specifications along
  with the existing listing fields
- Refusal: visitors are sent to sign-in; a seller cannot edit another
  seller's listing

## `GET /listings/[listingId]`

- Who: anyone for published listings; owner for drafts
- Purpose: show the existing listing details plus category path and saved
  specifications

## `GET /admin/categories`

- Who: signed-in admin
- Purpose: show the current tree and add the Phase 2 departments
- Refusal: visitors and sellers are refused

## Shared UI rules

- Category browse, assignment, and specification screens work on desktop and
  mobile viewports
- Controls are keyboard reachable and have readable labels
- Errors keep previously saved values and explain what to fix
