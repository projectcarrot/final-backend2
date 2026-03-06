
// REFERENCE: This file is provided as an example for creating indexes.
// Students must add a similar index for the Book collection as required in the exam.
import { getClientPromise } from "@/lib/mongodb";
import bcrypt from "bcrypt";

const DB_NAME = "wad-01";
const USER_COLLECTION = "user";
const BOOK_COLLECTION = "book";

export async function ensureIndexes() {
  const client = await getClientPromise();
  const db = client.db("wad-01");
  const userCollection = db.collection("user");
  const bookCollection = db.collection("book");
  await userCollection.createIndex({ username: 1 }, { unique: true });
  await userCollection.createIndex({ email: 1 }, { unique: true });
  await bookCollection.createIndex({ title: 1 });
  await bookCollection.createIndex({ author: 1 });
  await bookCollection.createIndex({ status : 1});

  const [adminHash, userHash] = await Promise.all([
    bcrypt.hash("admin123", 10),
    bcrypt.hash("user123", 10),
  ]);

  await userCollection.updateOne(
    { email: "admin@test.com" },
    {
      $set: {
        username: "admin",
        firstname: "System",
        lastname: "Admin",
        role: "ADMIN",
        status: "ACTIVE",
        password: adminHash,
      },
    },
    { upsert: true }
  );

  await userCollection.updateOne(
    { email: "user@test.com" },
    {
      $set: {
        username: "user",
        firstname: "Normal",
        lastname: "User",
        role: "USER",
        status: "ACTIVE",
        password: userHash,
      },
    },
    { upsert: true }
  );
}