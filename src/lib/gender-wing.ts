import { TenantType } from "@/types/hostel.types";

export const GENDER_WING_OPTIONS = [
  "All Wings (Girls / Boys / Co-ed)",
  "Girls",
  "Boys",
  "Co-ed Living",
] as const;

export type GenderWingOption = (typeof GENDER_WING_OPTIONS)[number];

/**
 * Resolves a Gender Wing label or tenantType query value into the matching
 * hostel tenantType values. Returns null when all wings are included.
 */
export function resolveTenantTypesForWing(
  wingOrTenantType?: string | null
): TenantType[] | null {
  const normalized = (wingOrTenantType || "").toLowerCase().trim();
  if (!normalized || normalized.startsWith("all")) {
    return null;
  }
  if (normalized === "girls" || normalized === "girls only") {
    return ["girls", "co-ed"];
  }
  if (normalized === "boys" || normalized === "boys only") {
    return ["boys", "co-ed"];
  }
  if (normalized === "co-ed" || normalized === "co-ed living") {
    return ["co-ed"];
  }
  return null;
}

/**
 * Maps a route or prop gender value ("girls" | "boys" | "co-ed") to its UI label.
 */
export function genderToWingOption(gender?: string | null): GenderWingOption {
  const normalized = (gender || "").toLowerCase().trim();
  if (normalized === "girls" || normalized === "girls only") return "Girls";
  if (normalized === "boys" || normalized === "boys only") return "Boys";
  if (normalized === "co-ed" || normalized === "co-ed living") return "Co-ed Living";
  return "All Wings (Girls / Boys / Co-ed)";
}

/**
 * Checks whether a hostel's tenantType satisfies the selected Gender Wing filter.
 */
export function matchesGenderWing(
  hostelTenantType?: string | null,
  selectedWing?: string | null
): boolean {
  const allowed = resolveTenantTypesForWing(selectedWing);
  if (!allowed) return true;
  const tenant = (hostelTenantType || "").toLowerCase().trim() as TenantType;
  return allowed.includes(tenant);
}
