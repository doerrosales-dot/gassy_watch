import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  getDb();
  const user = await getSessionUser();
  const response = NextResponse.json({ user });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}
