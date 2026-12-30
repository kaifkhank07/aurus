import { PaginationMeta } from "./general.types";

export const CAREER_TEAM_OPTIONS = [
  "Operations",
  "People",
  "Finance",
  "Projects",
] as const;
export type CareerTeam = (typeof CAREER_TEAM_OPTIONS)[number];

export const CAREER_EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
] as const;
export type CareerEmploymentType = (typeof CAREER_EMPLOYMENT_TYPES)[number];

export const CAREER_PREFERENCES = ["all", "male", "female"] as const;
export type CareerPreference = (typeof CAREER_PREFERENCES)[number];

export const CAREER_PREFERENCE_LABELS: Record<CareerPreference, string> = {
  all: "Male and female candidates welcome",
  male: "Male candidates preferred",
  female: "Female candidates preferred",
};

export const CAREER_SALARY_FREQUENCIES = ["month", "year"] as const;
export type CareerSalaryFrequency = (typeof CAREER_SALARY_FREQUENCIES)[number];

export const CAREER_SALARY_FREQUENCY_LABELS: Record<
  CareerSalaryFrequency,
  string
> = {
  month: "Per Month",
  year: "Per Year",
};

export interface CareerSalary {
  min?: number | null;
  max?: number | null;
  description?: string;
  frequency: CareerSalaryFrequency;
}

export function formatCareerSalary(
  salary?: CareerSalary | string | null
): string {
  if (!salary) return "Competitive";
  if (typeof salary === "string") return salary;

  const min =
    typeof salary.min === "number" && !isNaN(salary.min) ? salary.min : null;
  const max =
    typeof salary.max === "number" && !isNaN(salary.max) ? salary.max : null;
  const desc = salary.description?.trim() || "";
  const freq = salary.frequency === "year" ? "year" : "month";

  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  let rangeText = "";

  if (min !== null && max !== null && min !== max) {
    rangeText = `${fmt(min)} – ${fmt(max)}`;
  } else if (min !== null) {
    rangeText = fmt(min);
  } else if (max !== null) {
    rangeText = `Up to ${fmt(max)}`;
  }

  const parts = [rangeText, desc].filter(Boolean).join(" ");
  if (!parts) return `Competitive / ${freq}`;
  return `${parts} / ${freq}`;
}

export interface SafeCareerVacancy {
  id: string;
  title: string;
  slug: string;
  team: CareerTeam | string;
  location: string;
  type: CareerEmploymentType | string;
  salary: CareerSalary;
  experience: string;
  preference: CareerPreference;
  summary: string;
  remit: string[];
  lookFor: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCareerVacancyInput {
  title: string;
  slug?: string;
  team: CareerTeam | string;
  location: string;
  type: CareerEmploymentType | string;
  salary: CareerSalary;
  experience: string;
  preference?: CareerPreference;
  summary: string;
  remit: string[];
  lookFor: string[];
  isActive?: boolean;
}

export interface UpdateCareerVacancyInput {
  title?: string;
  slug?: string;
  team?: CareerTeam | string;
  location?: string;
  type?: CareerEmploymentType | string;
  salary?: CareerSalary;
  experience?: string;
  preference?: CareerPreference;
  summary?: string;
  remit?: string[];
  lookFor?: string[];
  isActive?: boolean;
}

export interface CareerVacancyQueryParams {
  page: number;
  limit: number;
  search?: string;
  team?: string;
  location?: string;
  isActive?: boolean | "all" | string;
  sortBy?: "createdAt" | "updatedAt" | "title" | "team" | "location";
  sortOrderDir?: "asc" | "desc";
}

export interface PaginatedCareerVacanciesResult {
  items: SafeCareerVacancy[];
  pagination: PaginationMeta;
}
