"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const standalone =
    pathname === "/resume" || pathname.startsWith("/resume/");

  if (standalone) {
    return <>{children}</>;
  }

  return (
    <>
      <Nav />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
