import { listActiveProducts, listProductsByStatus } from "@/lib/dal/products";
import { getSessionSellerId, getSessionAdminId } from "@/lib/auth/session";
import type { ProductStatus } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  const status = url.searchParams.get("status") as ProductStatus | null;

  // If status is specified and user is admin/seller, allow filtering by status
  if (status) {
    const sellerId = await getSessionSellerId();
    const adminId = await getSessionAdminId();
    if (!sellerId && !adminId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const products = listProductsByStatus(status, category ?? undefined);
    return new Response(JSON.stringify({ products }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Public endpoint - only active products
  const products = listActiveProducts(category ?? undefined);
  return new Response(JSON.stringify({ products }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}