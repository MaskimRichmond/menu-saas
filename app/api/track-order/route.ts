import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { shop_id, branch_id, order_type, items_json, total_price } = body;

    if (!shop_id || !order_type || total_price === undefined) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("order_clicks")
      .insert({
        shop_id,
        branch_id: branch_id || null,
        order_type,
        items_json,
        total_price: Math.round(Number(total_price)),
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to insert order_click:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    console.error("Track order error:", message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
