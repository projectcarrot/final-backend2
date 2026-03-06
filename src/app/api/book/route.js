// TODO: Students must implement CRUD for Book here, similar to Item.
// Example: GET (list all books), POST (create book)

// import necessary modules and setup as in Item
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server"; 
import { requireAuth, requireRole } from "@/lib/auth";

const DB_NAME = "wad-01";
const BOOK_COLLECTION = "book";

export async function OPTIONS(req) {
  // ...existing code for CORS (see Item)
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET(req) {
  // TODO: Implement list all books
  const auth = requireAuth(req);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const title = searchParams.get("title");
    const author = searchParams.get("author");

    const filter = {};
    if (title) filter.title = { $regex: title, $options: "i" };
    if (author) filter.author = { $regex: author, $options: "i" };

    // USER cannot see soft-deleted books
    if (auth.user.role !== "ADMIN") {
      filter.status = { $ne: "DELETED" };
    }

    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const books = await db
      .collection(BOOK_COLLECTION)
      .find(filter)
      .sort({ _id: -1 })
      .toArray();

    return NextResponse.json(books, {
      status: 200,
      headers: corsHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(req) {
  // TODO: Implement create a new book
  const auth = requireRole(req, ["ADMIN"]);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  try {
    const data = await req.json();
    const title = data.title?.trim();
    const author = data.author?.trim();
    const quantity = Number(data.quantity);
    const location = data.location?.trim();

    if (!title || !author || !location || Number.isNaN(quantity) || quantity < 0) {
      return NextResponse.json(
        { message: "Missing or invalid mandatory data" },
        { status: 400, headers: corsHeaders }
      );
    }

    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const result = await db.collection(BOOK_COLLECTION).insertOne({
      title,
      author,
      quantity,
      location,
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json(
      { id: result.insertedId.toString() },
      { status: 200, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
