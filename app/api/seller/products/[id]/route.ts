import { getSessionSellerId } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import {
  getOwnedProduct,
  updateProduct,
  deleteProduct,
  assertProductOwner,
} from "@/lib/dal/products";
import { validateProductInput } from "@/lib/validation";
import type { ProductInput } from "@/lib/types";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id } = await params;
  const product = await getOwnedProduct(id);
  if (!product) {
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id } = await params;
  let input: Partial<ProductInput>;
  try {
    input = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const validationError = validateProductInput(input as ProductInput);
  if (validationError) {
    return new Response(JSON.stringify({ error: validationError }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const result = await updateProduct(id, input);
  if (result.error) {
    const status = "status" in result && typeof result.status === "number" ? result.status : (result.fieldErrors ? 422 : 500);
    return new Response(JSON.stringify({ error: result.error, fieldErrors: result.fieldErrors }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ product: result.product }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id } = await params;
  const result = await deleteProduct(id);
  if (result.error) {
    return new Response(JSON.stringify({ error: result.error }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}