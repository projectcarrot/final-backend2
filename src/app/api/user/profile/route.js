// REFERENCE: This file is provided as a user registration example.
// Students must implement authentication and role-based logic as required in the exam.
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

const DB_NAME = "wad-01";
const USER_COLLECTION = "user";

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

    const profile = await db.collection(USER_COLLECTION).findOne(
      { email: auth.user.email },
      { projection: { password: 0 } }
    );

    if (!profile) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(profile, {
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