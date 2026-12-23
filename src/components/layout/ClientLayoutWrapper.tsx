"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import SmoothScroll from "./SmoothScroll";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import FloatingActions from "./FloatingActions";
import ManagedNavbar from "./ManagedNavbar";

/**
 * Resets scroll position on navigation while preserving anchor navigation.
 */
function ScrollResetOnNavigate() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Prevent browser scroll restoration.
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    // Preserve anchor navigation.
    if (window.location.hash) {
      try {
        const hashEl = document.querySelector(window.location.hash);

        if (hashEl) {
          hashEl.scrollIntoView({ behavior: "instant" });
          return;
        }
      } catch {
        // Fall back to scrolling to the top.
      }
    }

    const resetToTop = () => {
      const win = window as typeof window & {
        lenis?: {
          stop: () => void;
          start: () => void;
          scrollTo: (
            target: number,
            options: { immediate: boolean; force: boolean }
          ) => void;
        };
      };

      // Stop Lenis momentum and reset public-page scrolling.
      if (win.lenis) {
        try {
          win.lenis.stop();
          win.lenis.scrollTo(0, {
            immediate: true,
            force: true,
          });
          win.lenis.start();
        } catch {
          // Lenis may be initializing or reinitializing.
        }
      }

      // Reset native document scrolling.
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });

      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetToTop();

    const rafId = requestAnimationFrame(resetToTop);
    const timerId = window.setTimeout(resetToTop, 50);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [pathname, searchParams]);

  return null;
}

/**
 * Shared admin route check.
 */
function useIsAdminRoute() {
  const pathname = usePathname();
  return pathname?.startsWith("/admin") ?? false;
}

function LayoutNav() {
  const pathname = usePathname();
  const isAdmin = useIsAdminRoute();

  if (isAdmin) return null;

  // Managed Hostels routes
  const isManagedHostels = pathname?.startsWith("/managed-hostels");

  if (isManagedHostels) {
    return <ManagedNavbar variant="light" />;
  }

  const isNotHomepage =
    pathname !== "/" &&
    pathname !== "/student-hostels" &&
    pathname !== "/managed-hostels" &&
    pathname !== "/student-residences" &&
    pathname !== "/managed-residences";

  return isNotHomepage ? <Navbar /> : null;
}

function LayoutFooter() {
  const isAdmin = useIsAdminRoute();

  if (isAdmin) return null;

  return <Footer />;
}

function LayoutScroll() {
  const isAdmin = useIsAdminRoute();

  if (isAdmin) return null;

  return <SmoothScroll />;
}

function LayoutFloatingActions() {
  const isAdmin = useIsAdminRoute();

  if (isAdmin) return null;

  return <FloatingActions />;
}

function LayoutChatbot() {
  const isAdmin = useIsAdminRoute();

  useEffect(() => {
    if (typeof document === "undefined") return;
    const host = document.getElementById("aurus-chat");
    const api = (
      window as typeof window & { AurusChat?: { close?: () => void } }
    ).AurusChat;

    if (isAdmin) {
      api?.close?.();
      if (host) {
        host.style.display = "none";
      }
    } else if (host) {
      host.style.display = "";
    }
  }, [isAdmin]);

  if (isAdmin) return null;

  return (
    <Script
      id="aurus-chat-widget"
      src="/aurus-chat.js"
      strategy="afterInteractive"
      data-leads="/api/chatbot-leads"
      data-residences="/api/residences?limit=100"
      data-ai="off"
      data-right="20"
      data-bottom="90"
    />
  );
}

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <ScrollResetOnNavigate />
      </Suspense>

      <Suspense fallback={null}>
        <LayoutNav />
      </Suspense>

      <Suspense fallback={null}>
        <LayoutScroll />
      </Suspense>

      {children}

      <Suspense fallback={null}>
        <LayoutFooter />
      </Suspense>

      <Suspense fallback={null}>
        <LayoutFloatingActions />
      </Suspense>

      <Suspense fallback={null}>
        <LayoutChatbot />
      </Suspense>
    </>
  );
}