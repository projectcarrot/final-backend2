// REFERENCE: This file is provided as a user registration example.
// Students must implement authentication and role-based logic as required in the exam.
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";

const DB_NAME = "wad-01";
const USER_COLLECTION = "user";

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function POST(req) {
  const data = await req.json();
  const username = data.username;
  const email = data.email;
  const password = data.password;
  const firstname = data.firstname;
  const lastname = data.lastname;

  if (!username || !email || !password) {
    return NextResponse.json({
      message: "Missing mandatory data"
    }, {
      status: 400,
      headers: corsHeaders
    })
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection(USER_COLLECTION).insertOne({
      username: username,
      email: email,
      password: await bcrypt.hash(password, 10),
      firstname: firstname,
      lastname: lastname,
      role: "USER",
      status: "ACTIVE",
    });
    return NextResponse.json({
      id: result.insertedId.toString(),
    }, {
      status: 200,
      headers: corsHeaders
    });
  }
  catch (exception) {
    if (exception?.code === 11000) {
      const duplicateField = Object.keys(exception.keyPattern || {})[0];
      let message = "Duplicate data";
      if (duplicateField === "username") {
        message = "Duplicate Username!!";
      } else if (duplicateField === "email") {
        message = "Duplicate Email!!";
      }
      return NextResponse.json({
        message
      }, {
        status: 400,
        headers: corsHeaders
      });
    }

    return NextResponse.json({
      message: "Internal server error"
    }, {
      status: 500,
      headers: corsHeaders
    })
  }

}
