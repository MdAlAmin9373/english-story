"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Records one visit per page view. Mounted once in the root layout; the pathname
// dependency fires the effect again on every client-side navigation. Counting is
// fire-and-forget, so a slow or failing request never affects the page.
export function VisitTracker() {
  const pathname = usePathname();
  const lastPathname = useRef<string | null>(null);

  useEffect(() => {
    // Skip the duplicate effect run React Strict Mode performs in development.
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;

    fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {
      // Ignore: the counter must never surface an error to the visitor.
    });
  }, [pathname]);

  return null;
}
