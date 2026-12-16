"use client";

import { useEffect } from "react";

// Register the service worker once on the client so the whole site becomes an
// installable PWA. Registration is skipped in browsers without SW support and
// during SSR (window is undefined).
export default function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    // Defer registration until the page is fully loaded to avoid competing
    // with the initial render / network activity.
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* Registration failures are non-fatal; ignore silently. */
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }

    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
