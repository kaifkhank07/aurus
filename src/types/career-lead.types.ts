import { IFileOption, PaginationMeta } from "./general.types";

export const CAREER_LEAD_STATUSES = [
  "new",
  "reviewed",
  "shortlisted",
  "rejected",
  "hired",
] as const;
export type CareerLeadStatus = (typeof CAREER_LEAD_STATUSES)[number];

export const CAREER_LEAD_STATUS_LABELS: Record<CareerLeadStatus, string> = {
  new: "New",
  reviewed: "Reviewed",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  hired: "Hired",
};

export interface SafeCareerLeadVacancyRef {
  id: string;
  title: string;
  slug: string;
  team: string;
  location: string;
  isActive: boolean;
}

export interface SafeCareerLead {
  id: string;
  name: string;
  mobile: string;
  email: string;
  experience: number;
  vacancy: SafeCareerLeadVacancyRef | string | null;
  role: string;
  cv: IFileOption;
  message?: string | null;
  status: CareerLeadStatus;
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCareerLeadInput {
  name: string;
  mobile: string;
  email: string;
  experience: number;
  vacancyId?: string | null;
  role: string;
  message?: string | null;
  status?: CareerLeadStatus;
  remarks?: string | null;
}

export interface UpdateCareerLeadInput {
  name?: string;
  mobile?: string;
  email?: string;
  experience?: number;
  vacancyId?: string | null;
  role?: string;
  message?: string | null;
  status?: CareerLeadStatus;
  remarks?: string | null;
}

export interface CareerLeadQueryParams {
  page: number;
  limit: number;
  search?: string;
  status?: CareerLeadStatus | "all" | string;
  vacancyId?: string;
  sortBy?: "createdAt" | "updatedAt" | "name" | "status" | "experience";
  sortOrderDir?: "asc" | "desc";
}

export interface PaginatedCareerLeadsResult {
  items: SafeCareerLead[];
  pagination: PaginationMeta;
}
