// TODO: Students must implement CRUD for Book here, similar to Item.
// Example: GET (get book by id), PATCH (update), DELETE (remove)

// import necessary modules and setup as in Item
import corsHeaders from "@/lib/cors";
import { requireAuth, requireRole } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "wad-01";
const BOOK_COLLECTION = "book";

export async function OPTIONS() {
  // ...existing code for CORS (see Item)
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET(req, { params }) {
  // TODO: Implement get book by id
  const auth = requireAuth(req);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "Invalid book id" },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const filter = { _id: new ObjectId(id) };
    if (auth.user.role !== "ADMIN") {
      filter.status = { $ne: "DELETED" };
    }

    const book = await db.collection(BOOK_COLLECTION).findOne(filter);

    if (!book) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(book, {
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

export async function PATCH(req, { params }) {
  // TODO: Implement update book by id
  const auth = requireRole(req, ["ADMIN"]);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "Invalid book id" },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const data = await req.json();
    const updateDoc = {};

    if (data.title !== undefined) {
      const title = String(data.title).trim();
      if (!title) {
        return NextResponse.json(
          { message: "Invalid title" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateDoc.title = title;
    }
    if (data.author !== undefined) {
      const author = String(data.author).trim();
      if (!author) {
        return NextResponse.json(
          { message: "Invalid author" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateDoc.author = author;
    }
    if (data.location !== undefined) {
      const location = String(data.location).trim();
      if (!location) {
        return NextResponse.json(
          { message: "Invalid location" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateDoc.location = location;
    }
    if (data.quantity !== undefined) {
      const quantity = Number(data.quantity);
      if (Number.isNaN(quantity) || quantity < 0) {
        return NextResponse.json(
          { message: "Invalid quantity" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateDoc.quantity = quantity;
    }

    if (Object.keys(updateDoc).length === 0) {
      return NextResponse.json(
        { message: "No valid fields to update" },
        { status: 400, headers: corsHeaders }
      );
    }

    updateDoc.updatedAt = new Date();

    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const result = await db.collection(BOOK_COLLECTION).updateOne(
      { _id: new ObjectId(id), status: { $ne: "DELETED" } },
      { $set: updateDoc }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { message: "Book updated" },
      { status: 200, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(req, { params }) {
  // TODO: Implement delete book by id
  const auth = requireRole(req, ["ADMIN"]);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "Invalid book id" },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const result = await db.collection(BOOK_COLLECTION).updateOne(
      { _id: new ObjectId(id), status: { $ne: "DELETED" } },
      { $set: { status: "DELETED", updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { message: "Book deleted" },
      { status: 200, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
