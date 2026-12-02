import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 }
    );
  }

  const { shop_id, branch_id, order_type, items_json, total_price } =
    body as Record<string, unknown>;

  if (
    !isValidUuid(shop_id) ||
    !isValidUuid(branch_id) ||
    (order_type !== "delivery" && order_type !== "pickup") ||
    !Array.isArray(items_json) ||
    items_json.length === 0 ||
    items_json.length > 50 ||
    typeof total_price !== "number" ||
    !Number.isFinite(total_price) ||
    total_price <= 0
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid order parameters" },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await supabase
      .from("order_clicks")
      .insert({
        shop_id,
        branch_id,
        order_type,
        items_json,
        total_price: Math.round(total_price),
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to insert order_click:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal Server Error";
    console.error("Track order error:", message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
