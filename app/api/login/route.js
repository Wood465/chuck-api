import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { signToken } from "../../../lib/auth";
import { get } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { message: "Username and password are required" },
        { status: 400 }
      );
    }

    const user = await get("SELECT * FROM users WHERE username = $1", [username]);
    if (!user) {
      return NextResponse.json({ message: "Invalid username or password" }, { status: 401 });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return NextResponse.json({ message: "Invalid username or password" }, { status: 401 });
    }

    const token = signToken({ id: user.id, username: user.username });

    return NextResponse.json({ message: "Login successful", token });
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
