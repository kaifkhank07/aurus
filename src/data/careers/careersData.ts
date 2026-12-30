import { useAssets } from "../assets/assets";

export const CAREERS_EMAIL = "career@thehivehostels.com";

export const CAREER_TEAMS = [
  {
    name: "Operations",
    description:
      "Runs the residence every day: vendors, facilities and the on-ground team.",
  },
  {
    name: "People",
    description:
      "Hires, supports and develops everyone who works across Aurus.",
  },
  {
    name: "Finance",
    description:
      "Keeps payments, books and tax compliance accurate and on time.",
  },
  {
    name: "Projects",
    description:
      "Builds and fits out residences, from civil work to final handover.",
  },
];

const assets = useAssets();

export const CAREER_CTA_IMAGES = [
  {
    src: assets.career1,
    alt: "Double-height lounge with a staircase and pendant lighting",
    offset: false,
  },
  {
    src: assets.career2,
    alt: "Reading lounge with green and tan seating",
    offset: true,
  },
  {
    src: assets.career3,
    alt: "Library shelves and armchairs",
    offset: false,
  },
];

export const CAREERS_PILL_BUTTON_CLASS =
  "font-mono uppercase text-[11px] lg:text-[12px] leading-none tracking-[2px] inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3.5 lg:px-7 lg:py-4 transition-colors duration-200 cursor-pointer";

export const CAREERS_SELECT_ROLE_EVENT = "aurus:select-career-role";

export interface SelectedCareerRolePayload {
  id?: string;
  title: string;
}

export function scrollToApplyWithRole(payload: SelectedCareerRolePayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<SelectedCareerRolePayload>(CAREERS_SELECT_ROLE_EVENT, {
      detail: payload,
    })
  );
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  document.getElementById("apply")?.scrollIntoView({
    behavior: reducedMotion ? "auto" : "smooth",
  });
}
