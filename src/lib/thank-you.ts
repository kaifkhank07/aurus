export type ThankYouSubmissionType = "enquiry" | "booked-visit";

export interface ThankYouPayload {
  type: ThankYouSubmissionType;
  name?: string;
  city?: string;
  visitDate?: string;
  returnTo: string;
  createdAt: number;
  expiresAt: number;
}

export const THANK_YOU_STORAGE_KEY = "aurus_thank_you_payload";
export const THANK_YOU_REDIRECT_SECONDS = 10;
const THANK_YOU_ACCESS_TTL_MS = 60_000;

/**
 * Grants temporary one-time access to the /thank-you page after a successful
 * Enquiry or Booked Visit submission, remembering where to return.
 */
export function grantThankYouAccess(
  input: Omit<ThankYouPayload, "returnTo" | "createdAt" | "expiresAt"> & {
    returnTo?: string;
  }
): void {
  if (typeof window === "undefined") return;

  const currentPath =
    window.location.pathname && window.location.pathname !== "/thank-you"
      ? `${window.location.pathname}${window.location.search}`
      : "/";

  const now = Date.now();
  const payload: ThankYouPayload = {
    type: input.type,
    name: input.name?.trim() || undefined,
    city: input.city?.trim() || undefined,
    visitDate: input.visitDate?.trim() || undefined,
    returnTo: input.returnTo || currentPath || "/",
    createdAt: now,
    expiresAt: now + THANK_YOU_ACCESS_TTL_MS,
  };

  try {
    window.sessionStorage.setItem(THANK_YOU_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Reads and validates the temporary /thank-you access payload.
 * Returns null if missing, malformed, or expired.
 */
export function readThankYouAccess(): ThankYouPayload | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(THANK_YOU_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ThankYouPayload>;
    if (
      !parsed ||
      (parsed.type !== "enquiry" && parsed.type !== "booked-visit") ||
      typeof parsed.returnTo !== "string" ||
      typeof parsed.expiresAt !== "number"
    ) {
      window.sessionStorage.removeItem(THANK_YOU_STORAGE_KEY);
      return null;
    }

    if (Date.now() > parsed.expiresAt) {
      window.sessionStorage.removeItem(THANK_YOU_STORAGE_KEY);
      return null;
    }

    const safeReturnTo =
      parsed.returnTo.startsWith("/") &&
      !parsed.returnTo.startsWith("//") &&
      !parsed.returnTo.startsWith("/thank-you")
        ? parsed.returnTo
        : "/";

    return {
      type: parsed.type,
      name: parsed.name,
      city: parsed.city,
      visitDate: parsed.visitDate,
      returnTo: safeReturnTo,
      createdAt: parsed.createdAt || Date.now(),
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

/**
 * Clears the /thank-you access payload so browser history or refreshes cannot revisit it.
 */
export function clearThankYouAccess(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(THANK_YOU_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
