import { adminApiClient } from "@/lib/admin-api";
import { extractErrorMessage } from "@/lib/client-error";
import { ApiResponse } from "@/types/general.types";
import {
  ChatbotLeadQueryParams,
  PaginatedChatbotLeadsResult,
  SafeChatbotLead,
  UpdateChatbotLeadInput,
} from "@/types/chatbot-lead.types";

function extractApiError<T>(error: unknown, fallback: string): ApiResponse<T> {
  return {
    success: false,
    message: extractErrorMessage(error, fallback),
  };
}

export async function fetchChatbotLeads(
  params: Partial<ChatbotLeadQueryParams>
): Promise<ApiResponse<PaginatedChatbotLeadsResult>> {
  try {
    const res = await adminApiClient.get<
      ApiResponse<PaginatedChatbotLeadsResult>
    >("/chatbot-leads", { params });
    return res.data;
  } catch (error) {
    return extractApiError<PaginatedChatbotLeadsResult>(
      error,
      "Failed to load chatbot leads."
    );
  }
}

export async function fetchChatbotLeadById(
  id: string
): Promise<ApiResponse<{ lead: SafeChatbotLead }>> {
  try {
    const res = await adminApiClient.get<
      ApiResponse<{ lead: SafeChatbotLead }>
    >(`/chatbot-leads/${id}`);
    return res.data;
  } catch (error) {
    return extractApiError<{ lead: SafeChatbotLead }>(
      error,
      "Failed to load chatbot lead details."
    );
  }
}

export async function updateChatbotLead(
  id: string,
  data: UpdateChatbotLeadInput
): Promise<ApiResponse<{ lead: SafeChatbotLead }>> {
  try {
    const res = await adminApiClient.patch<
      ApiResponse<{ lead: SafeChatbotLead }>
    >(`/chatbot-leads/${id}`, data);
    return res.data;
  } catch (error) {
    return extractApiError<{ lead: SafeChatbotLead }>(
      error,
      "Failed to update chatbot lead."
    );
  }
}

export async function deleteChatbotLead(
  id: string
): Promise<ApiResponse<null>> {
  try {
    const res = await adminApiClient.delete<ApiResponse<null>>(
      `/chatbot-leads/${id}`
    );
    return res.data;
  } catch (error) {
    return extractApiError<null>(error, "Failed to delete chatbot lead.");
  }
}
