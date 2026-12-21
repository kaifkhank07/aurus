import { NextRequest } from "next/server";
import { createPublic } from "@/controllers/chatbot-lead.controller";

/**
 * POST /api/chatbot-leads
 * Public endpoint for the Aurus Concierge chatbot widget to log sessions, requests, and transcripts.
 */
export async function POST(request: NextRequest) {
  return createPublic(request);
}
