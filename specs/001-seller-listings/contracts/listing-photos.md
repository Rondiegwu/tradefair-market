# Listing Photos: Seller Listings

## `GET /listing-photos/[photoId]`

Returns the image bytes for one listing photo.

### Visibility

- If the parent listing is published, any visitor may fetch the photo
- If the parent listing is a draft, only the owning seller may fetch the
  photo
- Anyone else receives a refusal and no image bytes

### Response rules

- Success: image content with the stored content type
- Missing photo: not found
- Draft photo requested by a non-owner: refused

Photo URLs must not bypass these rules by reading files from a public folder.
