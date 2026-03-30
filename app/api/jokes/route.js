import { NextResponse } from "next/server";
import { getBearerToken, verifyToken } from "../../../lib/auth";
import { all, run } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const jokes = await all(
      "SELECT jokes.*, users.username FROM jokes LEFT JOIN users ON jokes.created_by = users.id"
    );

    return NextResponse.json(jokes);
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function POST(request) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ message: "Token missing" }, { status: 401 });
  }

  const user = verifyToken(token);
  if (!user) {
    return NextResponse.json({ message: "Invalid token" }, { status: 403 });
  }

  try {
    const { text } = await request.json();
    if (!text) {
      return NextResponse.json({ message: "Joke text is required" }, { status: 400 });
    }

    const result = await run(
      "INSERT INTO jokes (text, created_by) VALUES ($1, $2) RETURNING id",
      [text, user.id]
    );

    return NextResponse.json(
      { message: "Joke added", jokeId: result.lastID },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
