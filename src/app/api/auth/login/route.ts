import { NextResponse } from "next/server";
import {
  authenticateCredentials,
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
  sessionMaxAgeSeconds,
} from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { SessionUser } from "@/lib/types";

export async function POST(request: Request) {
  getDb();

  let body: {
    email?: string;
    password?: string;
    portal?: string;
    rememberMe?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";
  const portal =
    body.portal === "staff" || body.portal === "user" ? body.portal : null;
  const rememberMe = Boolean(body.rememberMe);

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 },
    );
  }

  if (!portal) {
    return NextResponse.json(
      { error: "Login portal is required (staff or user)" },
      { status: 400 },
    );
  }

  const auth = authenticateCredentials(email, password);
  if (auth.ok !== true) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 },
    );
  }

  const sessionUser: SessionUser = {
    id: auth.user.id,
    email: auth.user.email,
    role: auth.user.role,
  };

  if (portal === "staff" && sessionUser.role !== "admin") {
    return NextResponse.json(
      { error: "This account is not authorized for staff login" },
      { status: 403 },
    );
  }

  if (portal === "user" && sessionUser.role !== "user") {
    return NextResponse.json(
      { error: "Staff accounts must use staff login" },
      { status: 403 },
    );
  }

  if (portal === "user" && !auth.emailVerified) {
    return NextResponse.json(
      {
        error: "Please verify your email before signing in",
        code: "EMAIL_NOT_VERIFIED",
        email: sessionUser.email,
      },
      { status: 403 },
    );
  }

  const token = await createSessionToken(sessionUser, { rememberMe });
  const response = NextResponse.json({
    user: sessionUser,
    portal,
    rememberMe,
  });
  response.cookies.set(
    SESSION_COOKIE,
    token,
    sessionCookieOptions(sessionMaxAgeSeconds(rememberMe)),
  );
  return response;
}
