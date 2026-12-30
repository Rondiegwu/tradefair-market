import { getPhotoById, readPhotoBytes } from "@/lib/dal/photos";
import { getListingById } from "@/lib/dal/listings";
import { getSessionSellerId } from "@/lib/auth/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  const { photoId } = await params;
  const photo = getPhotoById(photoId);
  if (!photo) {
    return new Response("Not found", { status: 404 });
  }

  const listing = getListingById(photo.listingId);
  if (!listing) {
    return new Response("Not found", { status: 404 });
  }

  if (listing.status === "draft") {
    const sellerId = await getSessionSellerId();
    if (sellerId !== listing.ownerId) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  const bytes = new Uint8Array(readPhotoBytes(photo));
  return new Response(bytes, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": listing.status === "draft" ? "private, no-store" : "public, max-age=60",
    },
  });
}
