# Listing Actions: Seller Listings

Mutations run on the server. Each action authenticates the caller and checks
listing ownership before changing data.

## Sign in

- Input: email, password
- Success: session identifies the seller
- Failure: no session; plain-language error

## Sign out

- Success: session cleared

## Save listing

- Who: signed-in owner; create is allowed for a signed-in seller
- Input: optional title, description, price, availability
- Success: listing stored as draft, or published listing updated in place
- Failure: unsigned caller, non-owner, or invalid price leaves prior data
  unchanged and returns a plain-language error

## Publish listing

- Who: signed-in owner
- Input: listing id
- Success: listing status becomes published only if title, description, price
  greater than zero, availability, and at least one photo are present
- Failure: missing fields, non-owner, or unsigned caller; listing stays in
  its previous status

## Add photo

- Who: signed-in owner
- Input: listing id, image file
- Success: photo attached to the listing
- Failure: unusable file, wrong type, or oversize file; previously saved
  listing details remain

## Authorization failures

- Unsigned create, edit, publish, or photo upload: refused
- Non-owner edit, publish, or photo upload: refused
- Failed mutations never change another seller's listing
