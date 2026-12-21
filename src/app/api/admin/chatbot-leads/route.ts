import { NextRequest } from "next/server";
import { list } from "@/controllers/chatbot-lead.controller";

/**
 * GET /api/admin/chatbot-leads
 * Protected admin endpoint for listing, searching, and filtering chatbot leads.
 */
export async function GET(request: NextRequest) {
  return list(request);
}
