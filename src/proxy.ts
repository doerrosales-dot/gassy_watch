import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionFromRequest } from "./lib/auth";

const ADMIN_PATHS = ["/accounting", "/inventory", "/admin", "/repairs"];
const USER_PATHS = ["/portal"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const needsAdmin = ADMIN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const needsUser = USER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!needsAdmin && !needsUser) {
    return NextResponse.next();
  }

  const user = await getSessionFromRequest(request);

  if (!user) {
    const loginUrl = new URL(
      needsAdmin ? "/login/staff" : "/login/user",
      request.url,
    );
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (needsAdmin && user.role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (needsUser && user.role !== "user") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/accounting/:path*",
    "/inventory/:path*",
    "/admin/:path*",
    "/repairs/:path*",
    "/portal/:path*",
  ],
};
