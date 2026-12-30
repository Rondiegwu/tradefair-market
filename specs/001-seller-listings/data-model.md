# Data Model: Seller Listings

## Seller

A signed-in marketplace user who can own listings.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| displayName | Required. Shown on published listings |
| email | Required. Unique. Used to sign in |
| passwordHash | Required. Never sent to the browser |

Relationships: one seller owns many listings.

## Listing

A seller's offer of goods.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| ownerId | Required. References Seller. Set at create. Never changed by a buyer |
| title | Optional on draft. Required to publish. Trimmed. Whitespace-only is empty |
| description | Optional on draft. Required to publish. Trimmed. Whitespace-only is empty |
| price | Optional on draft. Required to publish. Must be greater than zero |
| currency | Always the marketplace currency, USD |
| availability | Optional on draft. Required to publish. `available` or `unavailable` |
| status | `draft` or `published` |
| createdAt | Set at create |
| updatedAt | Set on every successful save or publish |

Relationships: belongs to one seller; has many listing photos.

### State transitions

- Create → `draft`
- Save draft → remains `draft`
- Publish complete owned listing → `published`
- Save published listing → remains `published` with updated fields
- Unpublish and delete are out of scope

### Visibility

- `draft`: only the owning seller may read the listing or its photos
- `published`: any visitor may read the listing and its photos
- Only the owning seller may create, edit, or publish

### Publish validation

A listing may be published only when title, description, price greater than
zero, availability, and at least one photo are present.

## Listing Photo

An image of the goods that belongs to one listing.

| Field | Rules |
| --- | --- |
| id | Stable unique identifier |
| listingId | Required. References Listing |
| storageKey | Required. Server-side file location, not a public path |
| contentType | JPEG, PNG, or WebP |
| byteSize | Greater than 0 and at most 5 MB |
| altText | Required for display. Defaults to the listing title when present |
| sortOrder | Display order on the listing |
| createdAt | Set at upload |

Relationships: belongs to one listing.

Rejected uploads do not create a photo row and do not clear previously saved
listing fields.

## Session

Request identity for the current visitor.

| Field | Rules |
| --- | --- |
| sellerId | Present only when signed in |

A missing or invalid session is treated as a visitor. Visitors cannot create
listings or read drafts.
