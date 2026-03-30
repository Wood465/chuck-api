import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { run } from "../../../lib/db";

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

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await run(
      "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id",
      [username, hashedPassword]
    );

    return NextResponse.json(
      { message: "Registration successful", userId: result.lastID },
      { status: 201 }
    );
  } catch (error) {
    if (error?.code === "23505") {
      return NextResponse.json({ message: "User already exists" }, { status: 400 });
    }

    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
