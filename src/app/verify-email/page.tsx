"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email…");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    let cancelled = false;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setStatus("error");
          setMessage(data.error || "Verification failed");
          return;
        }
        setStatus("ok");
        setMessage(data.message || "Email verified.");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setMessage("Unable to reach the server");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="relative z-10 mx-auto max-w-md panel p-8">
      <p className="font-display text-3xl tracking-tight text-ink">
        Email verification
      </p>
      <p
        className={`mt-4 text-sm ${
          status === "error" ? "text-danger" : "text-muted"
        }`}
      >
        {message}
      </p>

      {status === "ok" && (
        <Link href="/login/user" className="btn-primary mt-8 inline-flex">
          Continue to customer login
        </Link>
      )}

      {status === "error" && (
        <div className="mt-8 flex flex-wrap gap-4 text-sm">
          <Link
            href="/login/user?mode=signup"
            className="text-ink underline-offset-4 hover:underline"
          >
            Sign up again
          </Link>
          <Link
            href="/login/user"
            className="text-muted underline-offset-4 hover:underline"
          >
            Customer login
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <section className="relative min-h-screen hero-classic px-5 pb-16 pt-28 md:px-8">
      <Suspense
        fallback={
          <p className="relative z-10 text-center text-muted">Loading…</p>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </section>
  );
}
