import corsHeaders from "@/lib/cors";
import { requireAuth, requireRole } from "@/lib/auth";
import { getClientPromise } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

const DB_NAME = "wad-01";
const BOOK_COLLECTION = "book";
const BORROW_COLLECTION = "borrow";

const REQUEST_STATUS = {
  INIT: "INIT",
  CLOSE_NO_AVAILABLE_BOOK: "CLOSE-NO-AVAILABLE-BOOK",
  ACCEPTED: "ACCEPTED",
  CANCEL_ADMIN: "CANCEL-ADMIN",
  CANCEL_USER: "CANCEL-USER",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const filter = {};
    if (auth.user.role !== "ADMIN") {
      filter.userId = auth.user.id;
    }

    const requests = await db
      .collection(BORROW_COLLECTION)
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(requests, {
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
  const auth = requireRole(req, ["USER"]);
  if (!auth.ok) {
    return NextResponse.json(
      { message: auth.message },
      { status: auth.status, headers: corsHeaders }
    );
  }

  try {
    const data = await req.json();
    const bookId = data.bookId;
    const targetDate = data.targetDate;

    if (!bookId || !targetDate) {
      return NextResponse.json(
        { message: "Missing mandatory data" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!ObjectId.isValid(bookId)) {
      return NextResponse.json(
        { message: "Invalid book id" },
        { status: 400, headers: corsHeaders }
      );
    }

    const target = new Date(targetDate);
    if (Number.isNaN(target.getTime())) {
      return NextResponse.json(
        { message: "Invalid target date" },
        { status: 400, headers: corsHeaders }
      );
    }

    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const now = new Date();

    const requestDoc = {
      userId: auth.user.id,
      bookId: new ObjectId(bookId),
      createdAt: now,
      targetDate: target,
      requestStatus: REQUEST_STATUS.INIT,
    };

    const book = await db.collection(BOOK_COLLECTION).findOne({
      _id: new ObjectId(bookId),
      status: { $ne: "DELETED" },
    });

    if (!book || (book.quantity || 0) <= 0) {
      requestDoc.requestStatus = REQUEST_STATUS.CLOSE_NO_AVAILABLE_BOOK;
      const result = await db.collection(BORROW_COLLECTION).insertOne(requestDoc);
      return NextResponse.json(
        {
          id: result.insertedId.toString(),
          requestStatus: requestDoc.requestStatus,
        },
        { status: 200, headers: corsHeaders }
      );
    }

    await db.collection(BOOK_COLLECTION).updateOne(
      { _id: new ObjectId(bookId) },
      { $inc: { quantity: -1 }, $set: { updatedAt: now } }
    );

    requestDoc.requestStatus = REQUEST_STATUS.ACCEPTED;
    const result = await db.collection(BORROW_COLLECTION).insertOne(requestDoc);

    return NextResponse.json(
      {
        id: result.insertedId.toString(),
        requestStatus: requestDoc.requestStatus,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
