import { getSessionSellerId } from "@/lib/auth/session";
import { listSellerProducts, createProduct } from "@/lib/dal/products";
import { validateProductInput } from "@/lib/validation";
import type { ProductInput } from "@/lib/types";

export async function GET(): Promise<Response> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const products = listSellerProducts(sellerId);
  return new Response(JSON.stringify({ products }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(request: Request): Promise<Response> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let input: ProductInput;
  try {
    input = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const validationError = validateProductInput(input);
  if (validationError) {
    return new Response(JSON.stringify({ error: validationError }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const result = await createProduct(input);
  if (result.error) {
    const status = result.fieldErrors ? 422 : 500;
    return new Response(JSON.stringify({ error: result.error, fieldErrors: result.fieldErrors }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ product: result.product }), {
    status: 201,
    headers: { "Content-Type": "application/json" },
  });
}