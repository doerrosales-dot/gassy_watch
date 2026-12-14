"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import {
  IDLE_TIMEOUT_HOURS,
  LAST_ACTIVITY_KEY,
  REMEMBER_EMAIL_KEY,
  REMEMBER_FLAG_KEY,
} from "@/lib/session-timing";

type Portal = "staff" | "user";
type UserMode = "signin" | "signup";

type LoginFormProps = {
  portal: Portal;
  title: string;
  description: string;
  defaultRedirect: string;
  alternateHref: string;
  alternateLabel: string;
};

function LoginFormFields({
  portal,
  title,
  description,
  defaultRedirect,
  alternateHref,
  alternateLabel,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || defaultRedirect;
  const modeParam = searchParams.get("mode");

  const [mode, setMode] = useState<UserMode>(
    portal === "user" && modeParam === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [devVerificationUrl, setDevVerificationUrl] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [signupDone, setSignupDone] = useState<{
    email: string;
    message: string;
    devVerificationUrl?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (portal !== "user") return;
    setMode(modeParam === "signup" ? "signup" : "signin");
  }, [modeParam, portal]);

  useEffect(() => {
    try {
      const savedFlag = localStorage.getItem(REMEMBER_FLAG_KEY) === "1";
      const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY) ?? "";
      setRememberMe(savedFlag);
      if (savedFlag && savedEmail) setEmail(savedEmail);
    } catch {
      // Ignore storage access errors (private mode, etc.).
    }
  }, []);

  function switchMode(next: UserMode) {
    setError("");
    setInfo("");
    setDevVerificationUrl("");
    setNeedsVerification(false);
    setSignupDone(null);
    setConfirmPassword("");
    setMode(next);
    if (portal === "user") {
      const params = new URLSearchParams(searchParams.toString());
      if (next === "signup") params.set("mode", "signup");
      else params.delete("mode");
      const query = params.toString();
      router.replace(query ? `/login/user?${query}` : "/login/user");
    }
  }

  async function onSignIn(event: FormEvent) {
    event.preventDefault();
    setError("");
    setInfo("");
    setDevVerificationUrl("");
    setNeedsVerification(false);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal, rememberMe }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED") {
          setNeedsVerification(true);
          setError(data.error || "Email not verified");
        } else {
          setError(data.error || "Login failed");
        }
        setLoading(false);
        return;
      }

      if (!data?.user?.id || !data?.user?.role) {
        setError("Login succeeded but session was invalid. Please try again.");
        setLoading(false);
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_FLAG_KEY, "1");
          localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim().toLowerCase());
        } else {
          localStorage.removeItem(REMEMBER_FLAG_KEY);
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
        sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      } catch {
        // Ignore storage access errors.
      }

      const destination = nextPath.startsWith("/") ? nextPath : defaultRedirect;
      window.location.assign(destination);
    } catch {
      setError("Unable to reach the server");
      setLoading(false);
    }
  }

  async function onSignUp(event: FormEvent) {
    event.preventDefault();
    setError("");
    setInfo("");
    setDevVerificationUrl("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, confirmPassword }),
      });

      let data: {
        error?: string;
        email?: string;
        message?: string;
        devVerificationUrl?: string;
      } = {};
      try {
        data = await res.json();
      } catch {
        setLoading(false);
        setError(`Sign up failed (HTTP ${res.status})`);
        return;
      }

      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Sign up failed");
        return;
      }

      setSignupDone({
        email: data.email || email,
        message: data.message || "Account created.",
        devVerificationUrl: data.devVerificationUrl,
      });
    } catch {
      setLoading(false);
      setError("Unable to reach the server");
    }
  }

  async function resendVerification() {
    setError("");
    setInfo("");
    setDevVerificationUrl("");
    const res = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not resend verification");
      return;
    }
    setInfo(data.message);
    if (data.devVerificationUrl) {
      setDevVerificationUrl(data.devVerificationUrl);
    }
  }

  const isSignup = portal === "user" && mode === "signup";
  const heading = isSignup ? "Create customer account" : title;
  const subcopy = isSignup
    ? "Sign up with your email. We’ll send a verification link before you can access the repair portal."
    : description;

  return (
    <div className="relative z-10 mx-auto max-w-md panel p-8">
      {portal === "user" && (
        <div className="mb-6 grid grid-cols-2 gap-2 border border-line p-1">
          <button
            type="button"
            className={`px-3 py-2 text-sm transition ${
              !isSignup
                ? "bg-ink text-[#f7f8fa]"
                : "text-muted hover:text-ink"
            }`}
            onClick={() => switchMode("signin")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`px-3 py-2 text-sm transition ${
              isSignup
                ? "bg-ink text-[#f7f8fa]"
                : "text-muted hover:text-ink"
            }`}
            onClick={() => switchMode("signup")}
          >
            Sign up
          </button>
        </div>
      )}

      <p className="font-display text-3xl tracking-tight text-ink">{heading}</p>
      <p className="mt-2 text-sm text-muted">{subcopy}</p>

      {isSignup && signupDone ? (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-ink">{signupDone.message}</p>
          <p className="text-sm text-muted">
            Sent to <span className="text-ink">{signupDone.email}</span>
          </p>
          {signupDone.devVerificationUrl && (
            <div className="border border-line bg-surface p-4 text-sm">
              <p className="text-muted">
                SMTP is not configured, so the verification link is shown here
                for local testing:
              </p>
              <a
                href={signupDone.devVerificationUrl}
                className="mt-2 block break-all text-ink underline-offset-4 hover:underline"
              >
                {signupDone.devVerificationUrl}
              </a>
            </div>
          )}
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => switchMode("signin")}
          >
            Continue to sign in
          </button>
        </div>
      ) : (
        <form
          onSubmit={isSignup ? onSignUp : onSignIn}
          className="mt-8 space-y-5"
        >
          <label className="block">
            <span className="mb-2 block text-xs uppercase tracking-[0.14em] text-muted">
              Email
            </span>
            <input
              className="input-field"
              type="email"
              autoComplete={isSignup ? "email" : "username"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs uppercase tracking-[0.14em] text-muted">
              Password
            </span>
            <input
              className="input-field"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={isSignup ? 6 : undefined}
              required
            />
          </label>
          {isSignup && (
            <label className="block">
              <span className="mb-2 block text-xs uppercase tracking-[0.14em] text-muted">
                Confirm password
              </span>
              <input
                className="input-field"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                required
              />
            </label>
          )}

          {!isSignup && (
            <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-ink"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>
                <span className="font-medium">Remember me on this device</span>
                <span className="mt-0.5 block text-xs text-muted">
                  Saves your email and keeps you signed in longer. You are
                  logged out after {IDLE_TIMEOUT_HOURS} hours of inactivity.
                </span>
              </span>
            </label>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}
          {info && <p className="text-sm text-ok">{info}</p>}
          {devVerificationUrl && (
            <a
              href={devVerificationUrl}
              className="block break-all text-sm text-ink underline-offset-4 hover:underline"
            >
              {devVerificationUrl}
            </a>
          )}

          {!isSignup && needsVerification && (
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() => void resendVerification()}
            >
              Resend verification email
            </button>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading
              ? isSignup
                ? "Creating account…"
                : "Signing in…"
              : isSignup
                ? "Sign up"
                : "Sign in"}
          </button>
        </form>
      )}

      {!isSignup && (
        <p className="mt-8 text-xs leading-relaxed text-muted">
          {portal === "staff" ? (
            <>
              Demo staff:{" "}
              <span className="text-ink">admin@gassy.local / admin123</span>
            </>
          ) : (
            <>
              Demo customer:{" "}
              <span className="text-ink">user@gassy.local / user123</span>
            </>
          )}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link
          href={alternateHref}
          className="text-ink underline-offset-4 hover:underline"
        >
          {alternateLabel}
        </Link>
        <Link href="/" className="text-muted underline-offset-4 hover:underline">
          ← Back home
        </Link>
      </div>
    </div>
  );
}

export default function LoginForm(props: LoginFormProps) {
  return (
    <section className="relative min-h-screen hero-classic px-5 pb-16 pt-28 md:px-8">
      <Suspense
        fallback={<p className="relative z-10 text-center text-muted">Loading…</p>}
      >
        <LoginFormFields {...props} />
      </Suspense>
    </section>
  );
}
