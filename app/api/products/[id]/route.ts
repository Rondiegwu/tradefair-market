import { getProductById, getProductBySlug } from "@/lib/dal/products";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;

  // Try by ID first, then by slug
  let product = getProductById(id);
  if (!product) {
    product = getProductBySlug(id);
  }

  // Only return active products publicly
  if (!product || product.status !== "active") {
    return new Response(JSON.stringify({ error: "Product not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ product }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}