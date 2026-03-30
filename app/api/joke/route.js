import { NextResponse } from "next/server";
import { get } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const joke = await get("SELECT * FROM jokes ORDER BY RANDOM() LIMIT 1");
    return NextResponse.json(joke);
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
