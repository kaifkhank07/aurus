"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Container, Eyebrow } from "@/components/ui/Primitives";
import { Heading } from "@/components/utils/Heading";
import {
  clearThankYouAccess,
  readThankYouAccess,
  THANK_YOU_REDIRECT_SECONDS,
  ThankYouPayload,
} from "@/lib/thank-you";

function formatVisitDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function ThankYouContent() {
  const router = useRouter();
  const [payload, setPayload] = useState<ThankYouPayload | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(THANK_YOU_REDIRECT_SECONDS);

  useEffect(() => {
    const access = readThankYouAccess();
    if (!access) {
      router.replace("/");
      return;
    }
    setPayload(access);
  }, [router]);

  const navigateAway = useCallback(
    (targetPath: string) => {
      clearThankYouAccess();
      router.replace(targetPath || "/");
    },
    [router]
  );

  useEffect(() => {
    if (!payload) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [payload]);

  useEffect(() => {
    if (payload && secondsLeft === 0) {
      navigateAway(payload.returnTo);
    }
  }, [payload, secondsLeft, navigateAway]);

  if (!payload) {
    return <section className="min-h-[60vh]" aria-hidden="true" />;
  }

  const isBookedVisit = payload.type === "booked-visit";
  const formattedDate = formatVisitDate(payload.visitDate);
  const progressPercent = (secondsLeft / THANK_YOU_REDIRECT_SECONDS) * 100;

  return (
    <section className="py-12 sm:py-16 lg:py-24">
      <Container>
        <Eyebrow>
          {isBookedVisit ? "01 // Visit Request Confirmed" : "01 // Enquiry Confirmed"}
        </Eyebrow>

        <div className="mt-10 sm:mt-14 lg:mt-16 max-w-3xl mx-auto text-center">
          {/* Check Badge */}
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-sm">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-6 w-6 stroke-current"
              aria-hidden="true"
            >
              <path
                d="M5 10.5l3.2 3.2L15 7"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <Heading
            as="h1"
            title1={isBookedVisit ? "Visit Request" : "Thank You For"}
            title2={isBookedVisit ? "Confirmed." : "Reaching Out."}
            className="uppercase mx-auto text-center"
          />

          <p className="mt-4 sm:mt-5 max-w-[56ch] mx-auto font-sans font-normal text-[15px] sm:text-[17px] lg:text-[18px] leading-[1.55] tracking-[-0.02em] text-muted">
            {isBookedVisit ? (
              <>
                Thank you{payload.name ? `, ${payload.name}` : ""}. Our residence manager will
                reach out within 2 hours to confirm your visit
                {payload.city ? ` in ${payload.city}` : ""}
                {formattedDate ? ` for ${formattedDate}` : ""}.
              </>
            ) : (
              <>
                Thank you{payload.name ? `, ${payload.name}` : ""}. Our concierge team has received
                your enquiry{payload.city ? ` for ${payload.city}` : ""} and will reach out to you
                shortly.
              </>
            )}
          </p>

          {/* Auto-redirect Countdown */}
          <div className="mt-8 flex flex-col items-center">
            <p className="font-mono uppercase text-[11px] sm:text-[12px] tracking-[2px] text-ink/70">
              Returning back in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}...
            </p>

            <div className="mt-3 h-[2px] w-48 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full bg-ink transition-all duration-1000 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Simple Action Pills */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateAway(payload.returnTo)}
              className="inline-flex items-center justify-center h-[42px] sm:h-[44px] px-6 sm:px-7 rounded-full bg-ink text-white hover:bg-neutral-800 font-mono text-[11px] sm:text-[12px] tracking-[2px] uppercase transition-all duration-300 cursor-pointer shadow-sm"
            >
              <span>Return Back Now</span>
            </button>

            <button
              type="button"
              onClick={() => navigateAway("/hostels")}
              className="inline-flex items-center justify-center h-[42px] sm:h-[44px] px-6 sm:px-7 rounded-full border border-ink/30 text-ink hover:bg-ink hover:text-white font-mono text-[11px] sm:text-[12px] tracking-[2px] uppercase transition-all duration-300 cursor-pointer"
            >
              <span>Explore Residences</span>
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}
