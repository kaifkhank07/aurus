import { create } from "zustand";
import { adminApiClient } from "@/lib/admin-api";
import { publicApiClient } from "@/lib/public-api";
import { ApiResponse, PaginationMeta } from "@/types/general.types";
import { extractErrorMessage } from "@/lib/client-error";
import {
  CareerVacancyQueryParams,
  CreateCareerVacancyInput,
  PaginatedCareerVacanciesResult,
  SafeCareerVacancy,
  UpdateCareerVacancyInput,
} from "@/types/career-vacancy.types";
import {
  CareerLeadQueryParams,
  CreateCareerLeadInput,
  PaginatedCareerLeadsResult,
  SafeCareerLead,
  UpdateCareerLeadInput,
} from "@/types/career-lead.types";

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface CareerState {
  // ── Vacancy Module State (Public + Admin) ──
  publicVacancies: SafeCareerVacancy[];
  isLoadingPublicVacancies: boolean;
  publicVacanciesError: string | null;

  activeVacancyDetail: SafeCareerVacancy | null;
  isLoadingVacancyDetail: boolean;

  vacancies: SafeCareerVacancy[];
  vacanciesPagination: PaginationMeta | null;
  isLoadingVacancies: boolean;
  vacanciesError: string | null;

  // ── Career Lead Module State (Public + Admin) ──
  leads: SafeCareerLead[];
  leadsPagination: PaginationMeta | null;
  isLoadingLeads: boolean;
  leadsError: string | null;

  selectedLead: SafeCareerLead | null;
  isLoadingLeadDetail: boolean;

  isSubmittingApplication: boolean;
  isMutating: boolean;

  // ── Vacancy Actions ──
  fetchPublicVacancies: (params?: {
    team?: string;
    location?: string;
    search?: string;
  }) => Promise<ActionResult<SafeCareerVacancy[]>>;
  fetchPublicVacancyBySlug: (
    slug: string
  ) => Promise<ActionResult<SafeCareerVacancy>>;
  fetchVacancies: (
    params?: Partial<CareerVacancyQueryParams>
  ) => Promise<ActionResult<PaginatedCareerVacanciesResult>>;
  getVacancyById: (id: string) => Promise<ActionResult<SafeCareerVacancy>>;
  createVacancy: (
    input: CreateCareerVacancyInput
  ) => Promise<ActionResult<SafeCareerVacancy>>;
  updateVacancy: (
    id: string,
    input: UpdateCareerVacancyInput
  ) => Promise<ActionResult<SafeCareerVacancy>>;
  deleteVacancy: (id: string) => Promise<ActionResult<null>>;

  // ── Career Lead Actions ──
  submitApplication: (
    formData: FormData
  ) => Promise<ActionResult<SafeCareerLead>>;
  fetchLeads: (
    params?: Partial<CareerLeadQueryParams>
  ) => Promise<ActionResult<PaginatedCareerLeadsResult>>;
  getLeadById: (id: string) => Promise<ActionResult<SafeCareerLead>>;
  createLead: (
    input: CreateCareerLeadInput | FormData
  ) => Promise<ActionResult<SafeCareerLead>>;
  updateLead: (
    id: string,
    input: UpdateCareerLeadInput | FormData
  ) => Promise<ActionResult<SafeCareerLead>>;
  deleteLead: (id: string) => Promise<ActionResult<null>>;
}

export const useCareerStore = create<CareerState>((set) => ({
  // ── Initial Vacancy State ──
  publicVacancies: [],
  isLoadingPublicVacancies: false,
  publicVacanciesError: null,

  activeVacancyDetail: null,
  isLoadingVacancyDetail: false,

  vacancies: [],
  vacanciesPagination: null,
  isLoadingVacancies: false,
  vacanciesError: null,

  // ── Initial Career Lead State ──
  leads: [],
  leadsPagination: null,
  isLoadingLeads: false,
  leadsError: null,

  selectedLead: null,
  isLoadingLeadDetail: false,

  isSubmittingApplication: false,
  isMutating: false,

  // ── Vacancy Actions ──
  fetchPublicVacancies: async (params) => {
    set({ isLoadingPublicVacancies: true, publicVacanciesError: null });
    try {
      const res = await publicApiClient.get<
        ApiResponse<{ items: SafeCareerVacancy[]; total: number }>
      >("/api/careers/vacancies", { params });

      if (res.data.success && res.data.data) {
        set({
          publicVacancies: res.data.data.items,
          isLoadingPublicVacancies: false,
        });
        return { success: true, data: res.data.data.items };
      }
      const message = res.data.message || "Failed to load open roles.";
      set({ isLoadingPublicVacancies: false, publicVacanciesError: message });
      return { success: false, message };
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to load open roles.");
      set({ isLoadingPublicVacancies: false, publicVacanciesError: message });
      return { success: false, message };
    }
  },

  fetchPublicVacancyBySlug: async (slug) => {
    set({ isLoadingVacancyDetail: true });
    try {
      const res = await publicApiClient.get<
        ApiResponse<{ vacancy: SafeCareerVacancy }>
      >(`/api/careers/vacancies/${encodeURIComponent(slug)}`);

      if (res.data.success && res.data.data?.vacancy) {
        set({
          activeVacancyDetail: res.data.data.vacancy,
          isLoadingVacancyDetail: false,
        });
        return { success: true, data: res.data.data.vacancy };
      }
      set({ isLoadingVacancyDetail: false });
      return {
        success: false,
        message: res.data.message || "Vacancy not found.",
      };
    } catch (error) {
      set({ isLoadingVacancyDetail: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to load vacancy."),
      };
    }
  },

  fetchVacancies: async (params) => {
    set({ isLoadingVacancies: true, vacanciesError: null });
    try {
      const res = await adminApiClient.get<
        ApiResponse<PaginatedCareerVacanciesResult>
      >("/career-vacancies", { params });

      if (res.data.success && res.data.data) {
        set({
          vacancies: res.data.data.items,
          vacanciesPagination: res.data.data.pagination,
          isLoadingVacancies: false,
        });
        return { success: true, data: res.data.data };
      }
      const message = res.data.message || "Failed to load career vacancies.";
      set({ isLoadingVacancies: false, vacanciesError: message });
      return { success: false, message };
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "Failed to load career vacancies."
      );
      set({ isLoadingVacancies: false, vacanciesError: message });
      return { success: false, message };
    }
  },

  getVacancyById: async (id) => {
    try {
      const res = await adminApiClient.get<
        ApiResponse<{ vacancy: SafeCareerVacancy }>
      >(`/career-vacancies/${id}`);
      if (res.data.success && res.data.data?.vacancy) {
        return { success: true, data: res.data.data.vacancy };
      }
      return {
        success: false,
        message: res.data.message || "Vacancy not found.",
      };
    } catch (error) {
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to load vacancy."),
      };
    }
  },

  createVacancy: async (input) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.post<
        ApiResponse<{ vacancy: SafeCareerVacancy }>
      >("/career-vacancies", input);

      if (res.data.success && res.data.data?.vacancy) {
        const created = res.data.data.vacancy;
        set((state) => ({
          vacancies: [created, ...state.vacancies],
          isMutating: false,
        }));
        return {
          success: true,
          data: created,
          message: res.data.message,
        };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to create vacancy.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to create vacancy."),
      };
    }
  },

  updateVacancy: async (id, input) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.patch<
        ApiResponse<{ vacancy: SafeCareerVacancy }>
      >(`/career-vacancies/${id}`, input);

      if (res.data.success && res.data.data?.vacancy) {
        const updated = res.data.data.vacancy;
        set((state) => ({
          vacancies: state.vacancies.map((v) => (v.id === id ? updated : v)),
          isMutating: false,
        }));
        return {
          success: true,
          data: updated,
          message: res.data.message,
        };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to update vacancy.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to update vacancy."),
      };
    }
  },

  deleteVacancy: async (id) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.delete<ApiResponse<null>>(
        `/career-vacancies/${id}`
      );
      if (res.data.success) {
        set((state) => ({
          vacancies: state.vacancies.filter((v) => v.id !== id),
          isMutating: false,
        }));
        return { success: true, message: res.data.message };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to delete vacancy.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to delete vacancy."),
      };
    }
  },

  // ── Career Lead Actions ──
  submitApplication: async (formData) => {
    set({ isSubmittingApplication: true });
    try {
      const res = await publicApiClient.post<
        ApiResponse<{ lead?: SafeCareerLead; ignored?: boolean }>
      >("/api/careers/apply", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      set({ isSubmittingApplication: false });
      if (res.data.success) {
        return {
          success: true,
          data: res.data.data?.lead,
          message: res.data.message,
        };
      }
      return {
        success: false,
        message: res.data.message || "Unable to submit application.",
      };
    } catch (error) {
      set({ isSubmittingApplication: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Unable to submit application."),
      };
    }
  },

  fetchLeads: async (params) => {
    set({ isLoadingLeads: true, leadsError: null });
    try {
      const res = await adminApiClient.get<
        ApiResponse<PaginatedCareerLeadsResult>
      >("/career-leads", { params });

      if (res.data.success && res.data.data) {
        set({
          leads: res.data.data.items,
          leadsPagination: res.data.data.pagination,
          isLoadingLeads: false,
        });
        return { success: true, data: res.data.data };
      }
      const message = res.data.message || "Failed to load career leads.";
      set({ isLoadingLeads: false, leadsError: message });
      return { success: false, message };
    } catch (error) {
      const message = extractErrorMessage(
        error,
        "Failed to load career leads."
      );
      set({ isLoadingLeads: false, leadsError: message });
      return { success: false, message };
    }
  },

  getLeadById: async (id) => {
    set({ isLoadingLeadDetail: true });
    try {
      const res = await adminApiClient.get<
        ApiResponse<{ lead: SafeCareerLead }>
      >(`/career-leads/${id}`);

      if (res.data.success && res.data.data?.lead) {
        set({
          selectedLead: res.data.data.lead,
          isLoadingLeadDetail: false,
        });
        return { success: true, data: res.data.data.lead };
      }
      set({ isLoadingLeadDetail: false });
      return {
        success: false,
        message: res.data.message || "Career lead not found.",
      };
    } catch (error) {
      set({ isLoadingLeadDetail: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to load career lead."),
      };
    }
  },

  createLead: async (input) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.post<
        ApiResponse<{ lead: SafeCareerLead }>
      >("/career-leads", input);

      if (res.data.success && res.data.data?.lead) {
        const created = res.data.data.lead;
        set((state) => ({
          leads: [created, ...state.leads],
          isMutating: false,
        }));
        return {
          success: true,
          data: created,
          message: res.data.message,
        };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to create career lead.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to create career lead."),
      };
    }
  },

  updateLead: async (id, input) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.patch<
        ApiResponse<{ lead: SafeCareerLead }>
      >(`/career-leads/${id}`, input);

      if (res.data.success && res.data.data?.lead) {
        const updated = res.data.data.lead;
        set((state) => ({
          leads: state.leads.map((l) => (l.id === id ? updated : l)),
          selectedLead:
            state.selectedLead?.id === id ? updated : state.selectedLead,
          isMutating: false,
        }));
        return {
          success: true,
          data: updated,
          message: res.data.message,
        };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to update career lead.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to update career lead."),
      };
    }
  },

  deleteLead: async (id) => {
    set({ isMutating: true });
    try {
      const res = await adminApiClient.delete<ApiResponse<null>>(
        `/career-leads/${id}`
      );
      if (res.data.success) {
        set((state) => ({
          leads: state.leads.filter((l) => l.id !== id),
          selectedLead: state.selectedLead?.id === id ? null : state.selectedLead,
          isMutating: false,
        }));
        return { success: true, message: res.data.message };
      }
      set({ isMutating: false });
      return {
        success: false,
        message: res.data.message || "Failed to delete career lead.",
      };
    } catch (error) {
      set({ isMutating: false });
      return {
        success: false,
        message: extractErrorMessage(error, "Failed to delete career lead."),
      };
    }
  },
}));
