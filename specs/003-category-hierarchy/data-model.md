# Data Model: Category Hierarchy

## Category

A catalog group for goods.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| name | Required. Trimmed. Unique among siblings that share the same parent |
| parentId | Optional. References Category. Empty for a top-level category |
| specificationDefinitions | JSON array of specification definitions for listings in this category |
| createdAt | Set at create |
| updatedAt | Set on every successful category change |

Relationships: a category may have one parent and many children. A listing
belongs to at most one category.

### Validation

- `parentId` must reference an existing category when present
- A category cannot be its own parent or descendant
- A category with children or listings cannot be removed

### Seeded Phase 1 tree

- Cosmetics
  - Skincare
  - Makeup
  - Fragrance

### Phase 2 additions

- Fabrics, with at least one child
- Fashion, with at least one child
- Electronics, with at least one child

## Specification Definition

A named product attribute required or optional for a category.

| Field | Rules |
| --- | --- |
| key | Required. Stable machine name unique within the category |
| label | Required. Shown to sellers and visitors |
| required | True or false. Required specifications must be filled to publish |

## Listing

An existing seller offer, extended for catalog placement.

| Field | Rules |
| --- | --- |
| id | Existing listing identifier |
| ownerId | Existing owning seller |
| categoryId | Optional on drafts. Required to publish. Must reference an existing Category |
| specifications | JSON object of specification key to string value. Unknown keys are ignored |
| status | Existing `draft` or `published` |
| updatedAt | Set on every successful listing save |

Existing title, description, price, availability, and photos stay unchanged.

### Validation

- `categoryId` values that do not exist are rejected
- Specification values are trimmed. Whitespace-only is empty
- Publishing requires `categoryId` and every required specification for that
  category
- Changing `categoryId` drops specification keys that the new category does
  not define

## Category Path

Display path from the top-level category to the listing category.

| Field | Rules |
| --- | --- |
| names | Ordered category names from root to the assigned category |

## Admin

Existing signed-in admin from shop verification.

| Field | Rules |
| --- | --- |
| id | Existing admin identifier |

Only an admin may add the Phase 2 departments.

## Seller

Existing signed-in seller.

| Field | Rules |
| --- | --- |
| id | Existing seller identifier. Same identity used as listing owner |

A seller may assign a category and specifications only on listings they own.
