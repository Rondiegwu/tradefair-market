# Catalog Actions: Category Hierarchy

Mutations run on the server. Each action authenticates the caller and checks
role and ownership before changing data.

## Save listing category and specifications

- Who: signed-in owning seller
- Input: listing id, category id, specification values
- Success: listing stores the category and the current category's
  specification values
- Ignored input: specification names the category does not define
- Failure: unsigned caller, non-owner, missing listing, or unknown category;
  prior saved details remain

## Publish listing

- Who: signed-in owning seller
- Additional checks: listing has a category and every required specification
  for that category
- Failure: missing category or required specification; listing stays
  unpublished

## Add Phase 2 departments

- Who: signed-in admin
- Input: request to add Fabrics, Fashion, and Electronics
- Success: those top-level categories and their seeded children exist;
  Cosmetics remains
- Failure: non-admin; catalog unchanged
- Repeat: adding departments that already exist leaves the existing tree in
  place

## Authorization failures

- Seller or visitor category-tree change: refused
- Seller save of another seller's category or specifications: refused
- Failed mutations never change another seller's listing or the category tree
