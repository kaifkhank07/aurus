import { PaginationMeta } from "./general.types";

export const CHATBOT_LEAD_INTENTS = ["chat", "callback", "visit"] as const;
export type ChatbotLeadIntent = (typeof CHATBOT_LEAD_INTENTS)[number];

export const CHATBOT_LEAD_INTENT_LABELS: Record<ChatbotLeadIntent, string> = {
  chat: "Chat only",
  callback: "Callback",
  visit: "Visit",
};

export const CHATBOT_LEAD_STATUSES = [
  "new",
  "contacted",
  "visit_scheduled",
  "converted",
  "closed",
] as const;
export type ChatbotLeadStatus = (typeof CHATBOT_LEAD_STATUSES)[number];

export const CHATBOT_LEAD_STATUS_LABELS: Record<ChatbotLeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  visit_scheduled: "Visit scheduled",
  converted: "Converted",
  closed: "Closed",
};

export const CHATBOT_LEAD_EVENTS = [
  "chat_started",
  "callback",
  "callback_details",
  "visit",
  "chat_log",
  "enquiry",
] as const;
export type ChatbotLeadEvent = (typeof CHATBOT_LEAD_EVENTS)[number];

export const CHATBOT_REQUEST_TYPES = [
  "callback",
  "callback_details",
  "visit",
] as const;
export type ChatbotRequestType = (typeof CHATBOT_REQUEST_TYPES)[number];

export const CHATBOT_MESSAGE_SENDERS = ["visitor", "bot"] as const;
export type ChatbotMessageSender = (typeof CHATBOT_MESSAGE_SENDERS)[number];

export interface ChatbotTranscriptMessage {
  from: ChatbotMessageSender;
  text: string;
  typed: boolean;
  at: string;
}

export interface ChatbotRequestItem {
  type: ChatbotRequestType;
  residence?: string | null;
  collegeName?: string | null;
  moveIn?: string | null;
  at: string;
}

export interface SafeChatbotLead {
  id: string;
  sessionId: string;
  name: string;
  number: string;
  city?: string | null;
  collegeName?: string | null;
  residence?: string | null;
  moveIn?: string | null;
  intent: ChatbotLeadIntent;
  requests: ChatbotRequestItem[];
  transcript?: ChatbotTranscriptMessage[];
  lastMessage?: string | null;
  messageCount: number;
  page?: string | null;
  status: ChatbotLeadStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotLeadQueryParams {
  page: number;
  limit: number;
  search?: string;
  status?: ChatbotLeadStatus | "all" | string;
  intent?: ChatbotLeadIntent | "all" | string;
  sortBy?: "updatedAt" | "createdAt" | "name" | "status" | "intent";
  sortOrderDir?: "asc" | "desc";
}

export type ChatbotLeadIntentCounts = Partial<Record<ChatbotLeadIntent, number>>;

export interface PaginatedChatbotLeadsResult {
  items: SafeChatbotLead[];
  pagination: PaginationMeta;
  counts: ChatbotLeadIntentCounts;
}

export interface UpdateChatbotLeadInput {
  status?: ChatbotLeadStatus;
  notes?: string;
}
