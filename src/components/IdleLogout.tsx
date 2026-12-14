"use client";

import { useEffect, useRef } from "react";
import {
  IDLE_TIMEOUT_MS,
  LAST_ACTIVITY_KEY,
} from "@/lib/session-timing";

function readLastActivity() {
  const raw = sessionStorage.getItem(LAST_ACTIVITY_KEY);
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
}

function touchActivity() {
  sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

export default function IdleLogout() {
  const loggingOut = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const cleanups: Array<() => void> = [];

    async function logoutForIdle() {
      if (loggingOut.current || cancelled) return;
      loggingOut.current = true;
      try {
        await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
      } catch {
        // Continue redirect even if logout request fails.
      }
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
      const path = window.location.pathname;
      const staffArea =
        path.startsWith("/admin") ||
        path.startsWith("/repairs") ||
        path.startsWith("/inventory") ||
        path.startsWith("/accounting");
      window.location.assign(
        staffArea
          ? "/login/staff"
          : path.startsWith("/portal")
            ? "/login/user"
            : "/",
      );
    }

    async function start() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (cancelled || !data.user) return;

        const last = readLastActivity();
        if (last && Date.now() - last >= IDLE_TIMEOUT_MS) {
          await logoutForIdle();
          return;
        }

        touchActivity();

        const onActivity = () => touchActivity();
        const events: (keyof WindowEventMap)[] = [
          "mousemove",
          "mousedown",
          "keydown",
          "scroll",
          "touchstart",
          "click",
        ];
        for (const event of events) {
          window.addEventListener(event, onActivity, { passive: true });
        }
        const onVisible = () => {
          if (document.visibilityState === "visible") onActivity();
        };
        document.addEventListener("visibilitychange", onVisible);

        const timer = window.setInterval(() => {
          const stamp = readLastActivity();
          if (stamp && Date.now() - stamp >= IDLE_TIMEOUT_MS) {
            void logoutForIdle();
          }
        }, 30_000);

        cleanups.push(() => {
          for (const event of events) {
            window.removeEventListener(event, onActivity);
          }
          document.removeEventListener("visibilitychange", onVisible);
          window.clearInterval(timer);
        });
      } catch {
        // Ignore bootstrap failures on public pages.
      }
    }

    void start();

    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return null;
}
