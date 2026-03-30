import { NextResponse } from "next/server";
import { getBearerToken, verifyToken } from "../../../../lib/auth";
import { run } from "../../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(request, { params }) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ message: "Token missing" }, { status: 401 });
  }

  const user = verifyToken(token);
  if (!user) {
    return NextResponse.json({ message: "Invalid token" }, { status: 403 });
  }

  try {
    const { id } = params;
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json({ message: "Joke text is required" }, { status: 400 });
    }

    const result = await run(
      "UPDATE jokes SET text = $1 WHERE id = $2 AND created_by = $3",
      [text, id, user.id]
    );

    if (result.changes === 0) {
      return NextResponse.json(
        { message: "Joke not found or not owned by user" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Joke updated" });
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ message: "Token missing" }, { status: 401 });
  }

  const user = verifyToken(token);
  if (!user) {
    return NextResponse.json({ message: "Invalid token" }, { status: 403 });
  }

  try {
    const { id } = params;

    const result = await run(
      "DELETE FROM jokes WHERE id = $1 AND created_by = $2",
      [id, user.id]
    );

    if (result.changes === 0) {
      return NextResponse.json(
        { message: "Joke not found or not owned by user" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Joke deleted" });
  } catch {
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
