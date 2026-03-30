import { NextResponse } from "next/server";
import { getBearerToken, verifyToken } from "../../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ message: "Token missing" }, { status: 401 });
  }

  const user = verifyToken(token);
  if (!user) {
    return NextResponse.json({ message: "Invalid token" }, { status: 403 });
  }

  return NextResponse.json({ message: "Logout successful" });
}
