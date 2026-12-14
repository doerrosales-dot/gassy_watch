"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/types";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setUser(data.user ?? null);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    try {
      sessionStorage.removeItem("gassy_last_activity");
    } catch {
      // Ignore storage access errors.
    }
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const isAdmin = user?.role === "admin";
  const isCustomer = user?.role === "user";

  return (
    <header className="absolute inset-x-0 top-0 z-20 border-b border-line/70 bg-surface-elevated/70 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4 sm:px-8">
        <Link
          href="/"
          className="font-display text-2xl tracking-tight text-ink md:text-[1.75rem]"
        >
          Gassy Watch Repair
        </Link>

        <nav className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-sm text-muted">
          <Link
            href="/"
            className="nav-link"
            data-active={pathname === "/" ? "true" : "false"}
          >
            Home
          </Link>

          {isCustomer && (
            <Link
              href="/portal"
              className="nav-link"
              data-active={pathname.startsWith("/portal") ? "true" : "false"}
            >
              My repairs
            </Link>
          )}

          {isAdmin && (
            <>
              <Link
                href="/repairs"
                className="nav-link"
                data-active={pathname.startsWith("/repairs") ? "true" : "false"}
              >
                Repairs
              </Link>
              <Link
                href="/admin"
                className="nav-link"
                data-active={
                  pathname === "/admin" || pathname.startsWith("/admin/")
                    ? pathname.startsWith("/admin/carousel")
                      ? "false"
                      : "true"
                    : "false"
                }
              >
                Admin
              </Link>
              <Link
                href="/admin/carousel"
                className="nav-link"
                data-active={
                  pathname.startsWith("/admin/carousel") ? "true" : "false"
                }
              >
                Carousel
              </Link>
              <Link
                href="/inventory"
                className="nav-link"
                data-active={pathname.startsWith("/inventory") ? "true" : "false"}
              >
                Inventory
              </Link>
              <Link
                href="/accounting"
                className="nav-link"
                data-active={pathname.startsWith("/accounting") ? "true" : "false"}
              >
                Accounting
              </Link>
            </>
          )}

          {loaded && user ? (
            <>
              <span className="hidden text-xs uppercase tracking-[0.14em] text-steel-dim sm:inline">
                {user.email}
              </span>
              <button type="button" onClick={logout} className="nav-link cursor-pointer">
                Log out
              </button>
            </>
          ) : loaded ? (
            <>
              <Link
                href="/login/user"
                className="nav-link"
                data-active={
                  pathname.startsWith("/login/user") ||
                  pathname.startsWith("/signup")
                    ? "true"
                    : "false"
                }
              >
                Customer
              </Link>
              <Link
                href="/login/staff"
                className="nav-link"
                data-active={pathname.startsWith("/login/staff") ? "true" : "false"}
              >
                Staff
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
