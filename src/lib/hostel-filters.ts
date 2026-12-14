import { SafeHostel } from "@/types/hostel.types";
import { genderToWingOption, matchesGenderWing } from "@/lib/gender-wing";

export interface RouteHostelFilterParams {
  gender?: string;
  localitySlug?: string;
  instituteSlug?: string;
}

/**
 * Checks whether a hostel belongs to the given locality slug.
 */
export function matchesLocalitySlug(hostel: SafeHostel, localitySlug?: string): boolean {
  if (!localitySlug) return true;
  const normLocSlug = localitySlug.toLowerCase().trim();
  const rawLocList = Array.isArray(hostel.location?.locality)
    ? hostel.location.locality
    : hostel.location?.locality
      ? [hostel.location.locality]
      : [];

  return rawLocList.some((rawLoc) => {
    if (typeof rawLoc === "object" && rawLoc !== null) {
      const locObj = rawLoc as { slug?: string; id?: string; _id?: string };
      return (
        (locObj.slug || "").toLowerCase().trim() === normLocSlug ||
        String(locObj.id || locObj._id || "").toLowerCase() === normLocSlug
      );
    }
    if (typeof rawLoc === "string") {
      return rawLoc.toLowerCase().trim() === normLocSlug;
    }
    return false;
  });
}

/**
 * Checks whether a hostel is associated with the given institute/college slug.
 */
export function matchesInstituteSlug(hostel: SafeHostel, instituteSlug?: string): boolean {
  if (!instituteSlug) return true;
  const normInstSlug = instituteSlug.toLowerCase().trim();
  const rawInstitutes = Array.isArray(hostel.institute) ? hostel.institute : [];

  return rawInstitutes.some((inst) => {
    if (typeof inst === "object" && inst !== null) {
      return (
        (inst.slug || "").toLowerCase().trim() === normInstSlug ||
        String(inst.id || (inst as { _id?: string })._id || "").toLowerCase() === normInstSlug
      );
    }
    if (typeof inst === "string") {
      return inst.toLowerCase().trim() === normInstSlug;
    }
    return false;
  });
}

/**
 * Filters hostels by route-level gender, locality, and institute criteria.
 */
export function filterHostelsByRouteParams(
  hostels: SafeHostel[],
  params: RouteHostelFilterParams
): SafeHostel[] {
  const { gender, localitySlug, instituteSlug } = params;
  const genderWing = gender ? genderToWingOption(gender) : undefined;

  return hostels.filter((hostel) => {
    if (genderWing && !matchesGenderWing(hostel.tenantType, genderWing)) {
      return false;
    }
    if (!matchesLocalitySlug(hostel, localitySlug)) {
      return false;
    }
    if (!matchesInstituteSlug(hostel, instituteSlug)) {
      return false;
    }
    return true;
  });
}
