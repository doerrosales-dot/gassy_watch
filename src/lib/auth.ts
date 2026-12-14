import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { getDb } from "./db";
import {
  SESSION_DAYS_DEFAULT,
  SESSION_DAYS_REMEMBER,
} from "./session-timing";
import type { Role, SessionUser } from "./types";

export const SESSION_COOKIE = "gassy_session";

function getSecret() {
  const secret = process.env.AUTH_SECRET ?? "gassy-dev-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  user: SessionUser,
  options?: { rememberMe?: boolean },
): Promise<string> {
  if (
    typeof user?.id !== "number" ||
    typeof user?.email !== "string" ||
    (user.role !== "admin" && user.role !== "user")
  ) {
    throw new Error("Invalid session user");
  }

  const days = options?.rememberMe
    ? SESSION_DAYS_REMEMBER
    : SESSION_DAYS_DEFAULT;

  return new SignJWT({
    id: user.id,
    email: user.email,
    role: user.role,
    rememberMe: Boolean(options?.rememberMe),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (
      typeof payload.id !== "number" ||
      typeof payload.email !== "string" ||
      (payload.role !== "admin" && payload.role !== "user")
    ) {
      return null;
    }
    return {
      id: payload.id,
      email: payload.email,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getSessionFromRequest(
  request: NextRequest,
): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}

export type AuthLookup =
  | { ok: true; user: SessionUser; emailVerified: boolean }
  | { ok: false; reason: "invalid" };

export function authenticateCredentials(email: string, password: string): AuthLookup {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, password_hash, role, email_verified
       FROM users WHERE email = ?`,
    )
    .get(email.trim().toLowerCase()) as
    | {
        id: number;
        email: string;
        password_hash: string;
        role: Role;
        email_verified: number;
      }
    | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return { ok: false, reason: "invalid" };
  }

  return {
    ok: true,
    user: { id: row.id, email: row.email, role: row.role },
    emailVerified: Boolean(row.email_verified),
  };
}

export function sessionCookieOptions(
  maxAgeSeconds = SESSION_DAYS_DEFAULT * 24 * 60 * 60,
) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function sessionMaxAgeSeconds(rememberMe: boolean) {
  const days = rememberMe ? SESSION_DAYS_REMEMBER : SESSION_DAYS_DEFAULT;
  return days * 24 * 60 * 60;
}
