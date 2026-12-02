import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET() {
  try {
    const { error } = await supabase.from("shops").select("id").limit(1);

    if (error) {
      console.error("Supabase ping error:", error);
      return NextResponse.json(
        { ok: false },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    console.error("Ping handler error:", err);
    return NextResponse.json(
      { ok: false },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
